/**
 * Matches.ts
 * Fixtures and results, and the one place everything about a match is entered. DETAILS: competition,
 * group, round or gameweek (required for league, cup and tournament matches), home and away teams
 * (picked from Teams, only teams of the competition's sport are offered), kickoff, note. GATE AND
 * TICKETS: free entry, stadium (mandatory, picked from Stadiums), the three ticket tiers, totals,
 * how tickets were sold, platform, and the collection (typed with commas; staff-only). EVENTS:
 * goals, penalties and cards. The team is picked from the match's two teams, the player from that
 * team's squad, or a new name is typed and added to that squad (the new player takes the team's
 * gender, men's team = male, women's team = female; the competition's gender is the fallback for
 * a team with no gender yet). OFFICIALS: referee and assistants from the Referees list. A FINISHED
 * match with a collection gets a linked Gate report automatically. "Lock score" stops the API
 * overwriting manual edits; "Goals saved" is set by the API job. The home and away text fields are
 * filled from the teams and are what the rest of the site reads. API matches carry the text only.
 * Rules: a stadium cannot host two matches at the same kickoff time (postponed matches do not
 * count); a team can only play in competitions of its own sport (teams with no sport set yet are
 * allowed until they are backfilled); API matches are exempt from the stadium and round rules.
 * Scripts that fix old data can set req.context.skipStadiumCheck (skips the stadium and round
 * rules), req.context.skipClashCheck (skips the same-kickoff rule) and req.context.skipSportCheck
 * (skips the sport rule).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { APIError, type CollectionConfig, type Payload } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { gateDetailFieldsFor } from '../lib/gateFields'
import { syncGateReport } from '../lib/gateSync'
import { EVENT_TYPES, OFFICIAL_ROLES } from '../lib/matchLists'
import { formatMoney, parseMoney } from '../lib/money'

const staffOnly = {
  read: ({ req }: any) => isStaff(req.user),
  create: ({ req }: any) => isStaff(req.user),
  update: ({ req }: any) => isStaff(req.user),
}

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const same = (a: any, b: any) => a != null && b != null && String(idOf(a)) === String(idOf(b))
const sportName = (s: any) => (s && typeof s === 'object' ? String(s.name ?? '') : '')

// Events: offer only the two teams of this match.
const matchTeams = ({ data }: any) => {
  const ids = [idOf(data?.homeTeam), idOf(data?.awayTeam)].filter(Boolean)
  return { id: { in: ids.length ? ids : [0] } }
}
// Events: offer only the players of the team chosen on the same row.
const teamSquad = ({ siblingData }: any) => ({ team: { equals: idOf(siblingData?.teamRef) || 0 } })

/**
 * Home and away: offer only teams of the competition's sport. A team with no sport set yet stays
 * available until it is backfilled. Nothing is offered until the competition is picked.
 */
const sportTeams = async ({ data, req }: any): Promise<any> => {
  const compId = idOf(data?.competition)
  if (!compId) return { id: { in: [0] } }
  const comp: any = await (req.payload as Payload)
    .findByID({ collection: 'competitions', id: compId, depth: 0, overrideAccess: true })
    .catch(() => null)
  const sport = idOf(comp?.sport)
  if (!sport) return true
  return { or: [{ sport: { equals: sport } }, { sport: { exists: false } }] }
}

const clock = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Nairobi',
  })

/** The saved version of a match (for partial updates), or null. */
async function savedMatch(req: any, id: unknown): Promise<any> {
  if (!id) return null
  return (req.payload as Payload)
    .findByID({ collection: 'matches', id: id as any, depth: 0, overrideAccess: true })
    .catch(() => null)
}

/** Round or gameweek: required for league, cup and tournament matches (friendlies and API matches excepted). */
async function roundRule(
  v: unknown,
  { siblingData, req, id, operation }: any,
): Promise<string | true> {
  if (String(v ?? '').trim()) return true
  if (siblingData?.apiFixtureId || req?.context?.skipStadiumCheck) return true
  let competition = idOf(siblingData?.competition)
  if (operation === 'update' && id) {
    const cur = await savedMatch(req, id)
    if (cur?.apiFixtureId) return true
    // a partial update that does not touch the round keeps the saved one
    if (v === undefined && String(cur?.round ?? '').trim()) return true
    if (competition === undefined) competition = idOf(cur?.competition)
  }
  if (!competition) return true // the competition field reports its own error
  const comp: any = await (req.payload as Payload)
    .findByID({ collection: 'competitions', id: competition, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!comp || comp.format === 'friendly') return true
  return 'Enter the round or gameweek. It is required for league, cup and tournament matches.'
}

/** A stadium cannot host two matches at the same kickoff time (same minute). */
async function kickoffRule(
  v: unknown,
  { siblingData, req, id, operation }: any,
): Promise<string | true> {
  if (!v) return operation === 'update' ? true : 'Pick the kickoff date and time.'
  if (req?.context?.skipClashCheck) return true
  let stadium = idOf(siblingData?.stadium)
  let status = siblingData?.status
  if (operation === 'update' && id && (stadium === undefined || status === undefined)) {
    const cur = await savedMatch(req, id)
    if (stadium === undefined) stadium = idOf(cur?.stadium)
    if (status === undefined) status = cur?.status
  }
  if (!stadium || status === 'postponed') return true
  const t = new Date(String(v)).getTime()
  if (Number.isNaN(t)) return true
  const start = Math.floor(t / 60000) * 60000
  const and: any[] = [
    { stadium: { equals: stadium } },
    { kickoff: { greater_than_equal: new Date(start).toISOString() } },
    { kickoff: { less_than: new Date(start + 60000).toISOString() } },
    { status: { not_equals: 'postponed' } },
  ]
  if (id) and.push({ id: { not_equals: id } })
  const res: any = await (req.payload as Payload).find({
    collection: 'matches',
    where: { and } as any,
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const hit = res.docs?.[0]
  if (!hit) return true
  const st: any = await (req.payload as Payload)
    .findByID({ collection: 'stadiums', id: stadium, depth: 0, overrideAccess: true })
    .catch(() => null)
  const other = hit.label || `${hit.home ?? ''} v ${hit.away ?? ''}`.trim()
  return `${st?.name ?? 'This stadium'} already has a match at ${clock(String(v))} (${other}). A stadium cannot host two matches at the same kickoff time.`
}

export const Matches: CollectionConfig = {
  slug: 'matches',
  labels: { singular: 'Match', plural: 'Matches' },
  admin: {
    useAsTitle: 'label',
    defaultColumns: ['label', 'competition', 'status', 'homeScore', 'awayScore', 'kickoff'],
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
        // picked teams fill the home/away text that the rest of the site reads
        for (const [rel, text] of [
          ['homeTeam', 'home'],
          ['awayTeam', 'away'],
        ] as const) {
          const id = idOf(data[rel])
          if (!id) continue
          const t: any = await req.payload
            .findByID({ collection: 'teams', id, depth: 0, overrideAccess: true })
            .catch(() => null)
          if (t) data[text] = t.name
        }
        const home = data.home ?? originalDoc?.home
        const away = data.away ?? originalDoc?.away
        if (home && away) data.label = `${home} v ${away}`
        if (data.freeEntry) data.tickets = [] // a free game has no price list
        if (data.gateCollectionInput !== undefined) {
          const typed = String(data.gateCollectionInput ?? '').trim()
          data.gateCollection = typed ? parseMoney(typed) : null
        }
        return data
      },
    ],
    beforeChange: [
      // a team can only play in competitions of its own sport
      async ({ data, originalDoc, req }) => {
        if (req.context?.skipSportCheck) return data
        const payload = req.payload as Payload
        const compId = idOf(data.competition ?? originalDoc?.competition)
        if (!compId) return data
        const teamIds = [
          idOf(data.homeTeam ?? originalDoc?.homeTeam),
          idOf(data.awayTeam ?? originalDoc?.awayTeam),
        ].filter(Boolean)
        if (!teamIds.length) return data
        const comp: any = await payload
          .findByID({ collection: 'competitions', id: compId, depth: 1, overrideAccess: true })
          .catch(() => null)
        const compSport = idOf(comp?.sport)
        if (!compSport) return data
        for (const id of teamIds) {
          const t: any = await payload
            .findByID({ collection: 'teams', id, depth: 1, overrideAccess: true })
            .catch(() => null)
          const teamSport = idOf(t?.sport)
          if (t && teamSport && String(teamSport) !== String(compSport))
            throw new APIError(
              `${t.name} is a ${sportName(t.sport) || 'different-sport'} team, but ${comp.name} is a ${sportName(comp.sport) || 'different-sport'} competition. A team can only play in competitions of its own sport.`,
              400,
            )
        }
        return data
      },
      async ({ data, originalDoc, req }) => {
        const rows: any[] = data?.events ?? []
        if (!rows.length) return data
        const payload = req.payload as Payload

        const homeTeam = data.homeTeam ?? originalDoc?.homeTeam
        const awayTeam = data.awayTeam ?? originalDoc?.awayTeam

        // fallback gender for a team that has none yet: the competition's gender
        const compId = idOf(data.competition ?? originalDoc?.competition)
        const comp: any = compId
          ? await payload
              .findByID({ collection: 'competitions', id: compId, depth: 0, overrideAccess: true })
              .catch(() => null)
          : null
        const compGender =
          comp?.gender === 'women' ? 'female' : comp?.gender === 'men' ? 'male' : undefined

        // 1) the team picked on each row sets the hidden home/away side
        for (const r of rows) {
          const team = idOf(r.teamRef)
          if (!team) continue
          if (same(team, homeTeam)) r.team = 'home'
          else if (same(team, awayTeam)) r.team = 'away'
          else throw new APIError('An event team must be one of the two teams of this match.', 400)
        }

        // 2) a squad player picked on a row must belong to that row's team; fill in the name
        const refIds = rows.map((r) => idOf(r.playerRef)).filter(Boolean)
        const picked = new Map<string, any>()
        if (refIds.length) {
          const found = await payload.find({
            collection: 'squad-players',
            where: { id: { in: refIds } },
            limit: refIds.length,
            depth: 0,
            overrideAccess: true,
          })
          for (const p of found.docs as any[]) picked.set(String(p.id), p)
        }
        for (const r of rows) {
          const p = picked.get(String(idOf(r.playerRef)))
          if (!p) continue
          const team = idOf(r.teamRef)
          if (team && !same(p.team, team))
            throw new APIError(
              `${p.name} is not in the squad of the team chosen on that event.`,
              400,
            )
          if (!String(r.player ?? '').trim()) r.player = p.name
        }

        // 3) a typed name with no squad player: find it in the team squad, or add it there.
        //    A new player takes the team's gender (men's team = male, women's team = female).
        const squads = new Map<string, any[]>()
        const teamGender = new Map<string, string | undefined>()
        for (const r of rows) {
          const team = idOf(r.teamRef)
          const typed = String(r.player ?? '').trim()
          if (r.playerRef || !typed || !team) continue
          const key = String(team)
          if (!squads.has(key)) {
            const s = await payload.find({
              collection: 'squad-players',
              where: { team: { equals: team } },
              limit: 1000,
              depth: 0,
              overrideAccess: true,
            })
            squads.set(key, s.docs as any[])
          }
          const squad = squads.get(key)!
          const hit = squad.find((p) => String(p.name).trim().toLowerCase() === typed.toLowerCase())
          if (hit) r.playerRef = hit.id
          else {
            if (!teamGender.has(key)) {
              const t: any = await payload
                .findByID({ collection: 'teams', id: team, depth: 0, overrideAccess: true })
                .catch(() => null)
              teamGender.set(
                key,
                t?.gender === 'women' ? 'female' : t?.gender === 'men' ? 'male' : compGender,
              )
            }
            const gender = teamGender.get(key)
            const made: any = await payload.create({
              collection: 'squad-players',
              data: { name: typed, team, ...(gender ? { gender } : {}) } as any,
              overrideAccess: true,
            })
            squad.push(made)
            r.playerRef = made.id
          }
        }
        return data
      },
    ],
    afterChange: [
      async ({ doc, req }) => {
        try {
          await syncGateReport(req.payload, doc)
        } catch (e) {
          req.payload.logger.error(`Gate report sync failed: ${String(e)}`)
        }
        return doc
      },
    ],
  },
  fields: [
    { name: 'label', type: 'text', admin: { hidden: true } },

    // sidebar: the live state of the match
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'scheduled',
      options: [
        { label: 'Scheduled', value: 'scheduled' },
        { label: 'Live', value: 'live' },
        { label: 'Half time / break', value: 'halftime' },
        { label: 'Finished', value: 'finished' },
        { label: 'Postponed / cancelled', value: 'postponed' },
      ],
      admin: { position: 'sidebar' },
    },
    { name: 'homeScore', type: 'number', admin: { position: 'sidebar' } },
    { name: 'awayScore', type: 'number', admin: { position: 'sidebar' } },
    {
      name: 'minute',
      type: 'text',
      admin: { position: 'sidebar', description: "Shown while live, e.g. 67' or Q3 or Set 2" },
    },
    {
      name: 'lockScore',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        position: 'sidebar',
        description: 'Tick to stop the API overwriting your manual edits to this match.',
      },
    },
    {
      name: 'eventsSynced',
      type: 'checkbox',
      defaultValue: false,
      label: 'Goals saved',
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'Set by the API job once the events were fetched.',
      },
    },
    {
      name: 'hidden',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar', description: 'Hide from the public livescore.' },
    },
    {
      name: 'apiFixtureId',
      type: 'number',
      unique: true,
      index: true,
      admin: { position: 'sidebar', readOnly: true },
    },

    {
      type: 'tabs',
      tabs: [
        {
          label: 'Details',
          fields: [
            {
              name: 'competition',
              type: 'relationship',
              relationTo: 'competitions',
              required: true,
            },
            {
              name: 'group',
              type: 'text',
              admin: {
                description:
                  'Optional, for tournaments with groups, e.g. "Group A". Each group gets its own table.',
              },
            },
            {
              name: 'round',
              type: 'text',
              label: 'Round or gameweek (required for leagues, cups and tournaments)',
              admin: {
                description:
                  'e.g. "Gameweek 7", "Round of 16", "Quarter-final". Optional only for friendlies.',
              },
              validate: roundRule as any,
            },
            {
              name: 'homeTeam',
              type: 'relationship',
              relationTo: 'teams',
              label: 'Home team',
              index: true,
              filterOptions: sportTeams as any,
              admin: {
                description:
                  "Pick the competition first. Only teams of the competition's sport are offered. Use Create new to add a team.",
              },
              validate: (v: unknown, { siblingData }: { siblingData: Record<string, any> }) =>
                v || siblingData?.home ? true : 'Pick the home team.',
            },
            {
              name: 'awayTeam',
              type: 'relationship',
              relationTo: 'teams',
              label: 'Away team',
              index: true,
              filterOptions: sportTeams as any,
              validate: (v: unknown, { siblingData }: { siblingData: Record<string, any> }) => {
                if (!v && !siblingData?.away) return 'Pick the away team.'
                if (v && same(v, siblingData?.homeTeam))
                  return 'Home and away cannot be the same team.'
                return true
              },
            },
            // filled from the teams above; the rest of the site reads these (API matches have only these)
            { name: 'home', type: 'text', index: true, admin: { hidden: true } },
            { name: 'away', type: 'text', index: true, admin: { hidden: true } },
            {
              name: 'kickoff',
              type: 'date',
              required: true,
              admin: {
                date: { pickerAppearance: 'dayAndTime' },
                description: 'A stadium cannot host two matches at the same kickoff time.',
              },
              validate: kickoffRule as any,
            },
            {
              name: 'note',
              type: 'text',
              admin: { description: 'Optional, e.g. "Pens 4-3" or "Sets 6-4, 3-6, 7-5"' },
            },
            {
              name: 'venue',
              type: 'text',
              admin: {
                readOnly: true,
                condition: (d) => Boolean(d?.venue),
                description:
                  'The venue name as given by the API or an older entry. Pick the Stadium on the Gate and tickets tab.',
              },
            },
          ],
        },
        {
          label: 'Gate and tickets',
          fields: [
            {
              name: 'freeEntry',
              type: 'checkbox',
              defaultValue: false,
              label: 'Free entry',
              admin: { description: 'Tick if there is no gate charge.' },
            },
            {
              name: 'tickets',
              type: 'array',
              admin: { hidden: true },
              fields: [
                { name: 'tier', type: 'text' },
                { name: 'customName', type: 'text' },
                { name: 'price', type: 'number' },
              ],
            }, // earlier price list, kept so old matches still show prices
            ...gateDetailFieldsFor(true), // stadium is mandatory here (API matches exempt)
            {
              name: 'gateCollectionInput',
              type: 'text',
              label: 'Total gate collection (KES), staff only',
              virtual: true,
              access: staffOnly,
              admin: {
                description:
                  'Type it with or without commas, e.g. 1,250,000. Never shown publicly. Saving a finished match with a collection creates its Gate report.',
              },
              hooks: {
                afterRead: [
                  ({ siblingData }) =>
                    siblingData?.gateCollection != null
                      ? formatMoney(siblingData.gateCollection)
                      : '',
                ],
              },
              validate: (v: unknown) =>
                !String(v ?? '').trim() || parseMoney(String(v)) != null
                  ? true
                  : 'Use digits only, with or without commas, e.g. 1,250,000.',
            },
            {
              name: 'gateCollection',
              type: 'number',
              min: 0,
              access: staffOnly,
              admin: { hidden: true },
            },
            {
              name: 'gateNote',
              type: 'text',
              label: 'Gate report note, staff only',
              access: staffOnly,
              admin: { description: 'e.g. "Reported by club treasurer, 25 Oct".' },
            },
          ],
        },
        {
          label: 'Events',
          fields: [
            {
              name: 'events',
              type: 'array',
              label: 'Goals, penalties and cards',
              admin: {
                description:
                  'Add a row per event. Pick the team, then the player from that squad, or type a new name to add the player to that squad.',
              },
              fields: [
                {
                  name: 'type',
                  type: 'select',
                  required: true,
                  defaultValue: 'goal',
                  options: EVENT_TYPES,
                },
                {
                  name: 'teamRef',
                  type: 'relationship',
                  relationTo: 'teams',
                  label: "Player's team",
                  filterOptions: matchTeams as any,
                  admin: {
                    description:
                      'Only the two teams of this match are offered. The team the player plays for. For an own goal, the team of the player who scored it (the point goes to the other side).',
                  },
                  validate: (v: unknown, { siblingData }: { siblingData: Record<string, any> }) =>
                    v || siblingData?.team ? true : 'Pick the team.',
                },
                // set from the team above (API events carry this only)
                {
                  name: 'team',
                  type: 'select',
                  options: [
                    { label: 'Home', value: 'home' },
                    { label: 'Away', value: 'away' },
                  ],
                  admin: { hidden: true },
                },
                {
                  name: 'playerRef',
                  type: 'relationship',
                  relationTo: 'squad-players',
                  label: 'Player (from squad)',
                  filterOptions: teamSquad as any,
                  admin: {
                    description:
                      'Lists the squad of the team chosen above. For an own goal, the player who scored it.',
                  },
                },
                {
                  name: 'player',
                  type: 'text',
                  label: 'New player name (if not in the squad)',
                  admin: {
                    description: 'A new name is added to the chosen team squad automatically.',
                  },
                  validate: (v: unknown, { siblingData }: { siblingData: Record<string, any> }) =>
                    String(v ?? '').trim() || siblingData?.playerRef
                      ? true
                      : 'Pick a squad player or type a name.',
                },
                { name: 'minute', type: 'number', min: 0, max: 150 },
              ],
            },
          ],
        },
        {
          label: 'Match officials',
          fields: [
            {
              name: 'officials',
              type: 'array',
              label: 'Match officials',
              admin: {
                description:
                  'As on the match roster: commissioner, referee, assistants, reserve. Use Create new in the picker to add a referee.',
              },
              fields: [
                { name: 'role', type: 'select', required: true, options: OFFICIAL_ROLES },
                { name: 'person', type: 'relationship', relationTo: 'referees', required: true },
              ],
            },
          ],
        },
      ],
    },
  ],
}
