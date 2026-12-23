/**
 * Teams.ts
 * Clubs and national sides: name, short name, sport, gender (men's or women's team), country,
 * county, logo and the optional API-Football team ID. The SPORT is required (checked on save, so
 * older teams without one still load) and decides which competitions a team can enter: a
 * Basketball team is never offered in a Rugby competition, and a match is refused if the teams
 * and the competition are of different sports. A team's sport cannot be changed once it has
 * matches in another sport. Teams that come from API-Football are football teams, so they are set
 * to Football automatically. Team names are unique across all sports, so a club that has teams in
 * several sports needs a distinct name for each, e.g. "KCB Rugby" and "KCB Basketball", the same
 * way a women's side is "Gor Mahia Women". A team is either a men's or a women's team, and its
 * squad players must match: a male player cannot be added to a women's team or a female player to
 * a men's team (enforced in Squad players). The county is picked from the 47 counties and only
 * shows when the country is Kenya; it is used to count teams per county (see /sports/teams).
 * Changing the country to a non-Kenyan one clears the county. Scripts that must create teams
 * before a sport is known can set req.context.skipSportCheck. The owner field allows users to
 * register teams later. Public can read; staff add and edit; editors can delete. The honours list is the club page trophy history.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { COUNTY_OPTIONS, isKenya } from '../lib/counties'
import { COUNTRY_OPTIONS, matchCountry } from '../lib/countries'
import { AGE_GROUP_OPTIONS, isYouthAgeGroup } from '../lib/dataEngine/minorSafeguarding'

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)

/** Required on save; a partial update that leaves the sport alone passes. */
async function sportRule(
  v: unknown,
  { siblingData, req, id, operation }: any,
): Promise<string | true> {
  if (req?.context?.skipSportCheck) return true
  const next = idOf(v)
  if (!next) {
    if (operation === 'update' && v === undefined) return true
    if (siblingData?.apiTeamId) return true // API-Football teams are football: the hook fills it in
    return 'Choose the sport this team plays.'
  }
  // a sport cannot be changed once the team has matches in a competition of another sport
  if (operation === 'update' && id) {
    const cur: any = await req.payload
      .findByID({ collection: 'teams', id, depth: 0, overrideAccess: true })
      .catch(() => null)
    const was = idOf(cur?.sport)
    if (was && String(was) !== String(next)) {
      const res: any = await req.payload.find({
        collection: 'matches',
        where: { or: [{ homeTeam: { equals: id } }, { awayTeam: { equals: id } }] },
        select: { competition: true },
        limit: 5000,
        pagination: false,
        depth: 1,
        overrideAccess: true,
      })
      const clash = (res.docs ?? []).find((m: any) => {
        const s = idOf(m.competition?.sport)
        return s && String(s) !== String(next)
      })
      if (clash)
        return 'This team already has matches in a competition of its current sport, so its sport cannot be changed.'
    }
  }
  return true
}

export const Teams: CollectionConfig = {
  slug: 'teams',
  labels: { singular: 'Team', plural: 'Teams' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'sport', 'gender', 'county', 'country', 'logo', 'apiTeamId'],
    listSearchableFields: ['name', 'shortName', 'county', 'country'],
    group: 'Scores',
  },
  access: {
    read: () => true,
    create: ({ req }) => isStaff(req.user),
    update: ({ req }) => isStaff(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      async ({ data, originalDoc, req }) => {
        if (!data) return data
        if (data.name) data.name = String(data.name).trim()
        if (typeof data.country === 'string')
          data.country = data.country.trim().replace(/\s+/g, ' ')
        // a county only applies to Kenyan teams
        const country = data.country !== undefined ? data.country : originalDoc?.country
        if (
          (data.county || originalDoc?.county) &&
          String(country ?? '').trim() &&
          !isKenya(country)
        )
          data.county = null
        // teams that come from API-Football are football teams
        const sport = data.sport !== undefined ? data.sport : originalDoc?.sport
        const apiId = data.apiTeamId ?? originalDoc?.apiTeamId
        if (!idOf(sport) && apiId && !req?.context?.skipSportCheck) {
          const fb: any = await req.payload
            .find({
              collection: 'sports',
              where: { slug: { equals: 'football' } },
              limit: 1,
              depth: 0,
              overrideAccess: true,
            })
            .catch(() => null)
          const fid = fb?.docs?.[0]?.id
          if (fid) data.sport = fid
        }
        // Youth / under-18 safeguarding: inherit from ageGroup or parent organization
        const ageGroup = data.ageGroup !== undefined ? data.ageGroup : originalDoc?.ageGroup
        if (isYouthAgeGroup(ageGroup)) {
          data.isYouth = true
        } else {
          const orgId = idOf(data.organization !== undefined ? data.organization : originalDoc?.organization)
          if (orgId) {
            const org: any = await req.payload
              .findByID({ collection: 'organizations' as any, id: orgId, depth: 0, overrideAccess: true })
              .catch(() => null)
            if (org?.isYouthDefault) data.isYouth = true
          }
        }
        return data
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, req, operation }) => {
        // Replace N+1 per-match update loop with a single parameterized SQL update when Postgres pool exists.
        if (operation === 'update' && previousDoc?.name && doc.name !== previousDoc.name) {
          const oldName = String(previousDoc.name)
          const newName = String(doc.name)

          try {
            const db: any = (req.payload as any)?.db
            const pool = db?.pool
            if (pool && typeof pool.query === 'function') {
              const res = await pool.query(
                `UPDATE "matches"
                 SET "home" = CASE WHEN "home" = $1 THEN $2 ELSE "home" END,
                     "away" = CASE WHEN "away" = $1 THEN $2 ELSE "away" END
                 WHERE "home" = $1 OR "away" = $1;`,
                [oldName, newName],
              )
              req.payload.logger.info(
                `Team renamed from "${oldName}" to "${newName}". Atomically updated ${res?.rowCount ?? 0} historical matches.`,
              )
            } else {
              const matches = await req.payload.find({
                collection: 'matches',
                where: {
                  or: [{ home: { equals: oldName } }, { away: { equals: oldName } }],
                },
                limit: 500,
                depth: 0,
                overrideAccess: true,
              })
              for (const m of matches.docs) {
                const updateData: any = {}
                if (m.home === oldName) updateData.home = newName
                if (m.away === oldName) updateData.away = newName
                if (Object.keys(updateData).length > 0) {
                  await req.payload.update({
                    collection: 'matches',
                    id: m.id,
                    data: updateData,
                    overrideAccess: true,
                    context: { skipHooks: true, skipDraftLineups: true },
                  })
                }
              }
              req.payload.logger.info(
                `Team renamed from "${oldName}" to "${newName}". Updated ${matches.docs.length} historical matches.`,
              )
            }
          } catch (err) {
            req.payload.logger.error(
              `Failed to update historical match names from "${oldName}" to "${newName}": ${String(err)}`,
            )
          }
        }
        return doc
      },
    ],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      unique: true,
      admin: {
        description:
          'The name as it appears in fixtures, e.g. "Gor Mahia". Names are unique across all sports: a women\'s side, or the same club in another sport, needs its own name, e.g. "Gor Mahia Women" or "KCB Rugby".',
      },
    },
    { name: 'shortName', type: 'text', maxLength: 6, admin: { description: 'Optional, e.g. GOR' } },
    {
      name: 'sport',
      type: 'relationship',
      relationTo: 'sports',
      label: 'Sport (required)',
      index: true,
      validate: sportRule as any,
      admin: {
        description:
          'The sport the team plays, e.g. Football, Rugby, Basketball. It decides which competitions the team can enter: a Basketball team can never be picked in a Rugby competition.',
      },
    },
    {
      name: 'gender',
      type: 'select',
      label: "Men's or women's team",
      defaultValue: 'men',
      index: true,
      options: [
        { label: 'Men', value: 'men' },
        { label: 'Women', value: 'women' },
      ],
      validate: (v: unknown, { operation }: { operation?: string }) => {
        if (!v) return operation === 'create' ? 'Choose men or women.' : true
        return v === 'men' || v === 'women' ? true : 'Choose men or women.'
      },
      admin: {
        description:
          "Only male players can join a men's team and only female players a women's team. Filter the Teams list by this field.",
      },
    },
    {
      name: 'country',
      type: 'select',
      options: COUNTRY_OPTIONS,
      hooks: {
        beforeValidate: [
          ({ value }: { value?: unknown }) => (value ? (matchCountry(value) ?? value) : value),
        ],
      },
      admin: {
        description: 'Pick the country. Choose Kenya to pick the team\u2019s county from the list.',
      },
    },
    {
      name: 'county',
      type: 'select',
      index: true,
      options: COUNTY_OPTIONS,
      admin: {
        condition: (data) => isKenya(data?.country),
        description:
          'The county the team is based in. Used to count teams per county in each league and tournament.',
      },
    },
    {
      name: 'logo',
      type: 'upload',
      relationTo: 'media',
      label: 'Team logo',
      admin: { description: 'Square image, transparent background works best.' },
    },
    {
      name: 'isNational',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      label: 'National team',
      admin: {
        description:
          'Tick for a national team (e.g. Harambee Stars). Its fixtures appear above the leagues on Livescores.',
      },
    },
    { name: 'apiTeamId', type: 'number', index: true, label: 'API-Football team ID (optional)' },
    {
      name: 'honours',
      type: 'array',
      label: 'Trophy history',
      labels: { singular: 'Trophy', plural: 'Trophies' },
      admin: {
        description:
          'Trophies the club has won, shown on its club page. One row per trophy, e.g. Premier League, times won 13, seasons 1968, 1970. Leave empty if none.',
      },
      fields: [
        { name: 'trophy', type: 'text', required: true, label: 'Trophy' },
        { name: 'titles', type: 'number', min: 1, label: 'Times won' },
        { name: 'years', type: 'text', label: 'Seasons won (optional)', admin: { description: 'e.g. 2018, 2019, 2023' } },
      ],
    },
    {
      name: 'organization',
      type: 'relationship',
      relationTo: 'organizations' as any,
      index: true,
      label: 'Parent organization / club / school (optional)',
      admin: {
        description:
          'Groups senior, women, reserve, and youth squads under one parent club, school, or academy.',
      },
    },
    {
      name: 'ageGroup',
      type: 'select',
      defaultValue: 'senior',
      index: true,
      label: 'Age group',
      options: [...AGE_GROUP_OPTIONS],
      admin: {
        description: 'Selecting U18, school, or younger automatically enables private under-18 safeguarding.',
      },
    },
    {
      name: 'isYouth',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      label: 'Youth / Under-18 team (players are private — internal only)',
      admin: {
        description: 'Players on youth teams are never exposed on public endpoints or public pages.',
      },
    },
    {
      name: 'owner',
      type: 'relationship',
      relationTo: 'users',
      admin: { position: 'sidebar', description: 'Who registered the team, if a user did.' },
    },
  ],
}
