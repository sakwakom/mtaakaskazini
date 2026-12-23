/**
 * SquadPlayers.ts
 * Players in a team's squad: name, shirt number, position (goalkeeper, defender, midfielder,
 * forward), gender, and the optional API-Football player ID. Match events link here (playerRef) so
 * goals are credited to the right person even when names repeat. A player's gender must match the
 * team: male players only join men's teams and female players only women's teams. When no gender
 * is entered it is filled in from the team; a mismatch is rejected with a clear message. A team
 * with no gender set yet allows either. A shirt number can be used by only one player in a team:
 * it is checked on the form (clear message) and again on save, so imports and scripts cannot
 * create a duplicate either. Public can read; staff add and edit; editors can delete. Lineups and
 * formations are added in a later step.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { APIError, type CollectionConfig, type Payload, type Where } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { NATIONALITY_OPTIONS, matchNationality } from '../lib/countries'
import { invalidateTeamImporterCache } from '../lib/importer/resilience'
import { MAX_SHIRT_NUMBER, MIN_SHIRT_NUMBER } from '../lib/importer/constants'
import {
  isMinorByDob,
  isYouthTeam,
  squadPlayerReadAccess,
} from '../lib/dataEngine/minorSafeguarding'

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const playerGenderOf = (teamGender: unknown) =>
  teamGender === 'women' ? 'female' : teamGender === 'men' ? 'male' : undefined

/** The name of another player in this team who already wears this shirt number, or null. */
async function shirtTakenBy(
  payload: Payload,
  team: unknown,
  shirt: unknown,
  selfId?: unknown,
): Promise<string | null> {
  const teamId = idOf(team)
  const n = Number(shirt)
  if (!teamId || shirt == null || shirt === '' || !Number.isInteger(n)) return null
  const and: any[] = [{ team: { equals: teamId } }, { shirtNumber: { equals: n } }]
  if (selfId) and.push({ id: { not_equals: selfId } })
  const res = await payload.find({
    collection: 'squad-players',
    where: { and },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const hit: any = res.docs[0]
  return hit ? String(hit.name) : null
}

export const SquadPlayers: CollectionConfig = {
  slug: 'squad-players',
  labels: { singular: 'Squad player', plural: 'Squad players' },
  admin: {
    useAsTitle: 'displayLabel',
    defaultColumns: ['name', 'team', 'shirtNumber', 'position', 'gender'],
    listSearchableFields: ['name'],
    group: 'Scores',
    description:
      "Each player belongs to one team. Male players join men's teams and female players join women's teams. A shirt number can be used once per team. Goals are linked to these records.",
  },
  access: {
    // Under-18 player data is NEVER publicly accessible: internal staff or email-invite authorized users only.
    read: ({ req }): boolean | Where => squadPlayerReadAccess(req.user) as boolean | Where,
    create: ({ req }) => isStaff(req.user),
    update: ({ req }) => isStaff(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      async ({ data, originalDoc, req }) => {
        if (!data) return data
        if (data.name) data.name = String(data.name).trim()

        // Build the displayLabel for the admin UI title
        const nm = String(data.name ?? originalDoc?.name ?? '')
        // Use !== undefined so that clearing the shirt number updates the label
        const sh = data.shirtNumber !== undefined ? data.shirtNumber : originalDoc?.shirtNumber
        data.displayLabel = nm ? (sh ? `${nm} (#${sh})` : nm) : 'Unnamed Player'

        if (data.nationality)
          data.nationality = matchNationality(data.nationality) ?? data.nationality

        // no gender typed: take it from the team; also enforce strict under-18 minor flag
        const teamId = idOf(data.team ?? originalDoc?.team)
        let teamDoc: any = null
        if (teamId) {
          teamDoc = await req.payload
            .findByID({ collection: 'teams', id: teamId, depth: 0, overrideAccess: true })
            .catch(() => null)
          const g = playerGenderOf(teamDoc?.gender)
          if (g) data.gender = g
        }
        const effectiveDob = data.dateOfBirth !== undefined ? data.dateOfBirth : originalDoc?.dateOfBirth
        if (isMinorByDob(effectiveDob) || isYouthTeam(teamDoc)) {
          data.isMinor = true
        }
        return data
      },
    ],
    // PERMANENT SOLUTION: If the database has old records without a displayLabel,
    // dynamically generate it on read so the admin dropdowns never show "Untitled"
    afterRead: [
      ({ doc }) => {
        if (!doc.displayLabel) {
          const nm = String(doc.name ?? '')
          const sh = doc.shirtNumber
          doc.displayLabel = nm ? (sh ? `${nm} (#${sh})` : nm) : 'Unnamed Player'
        }
        return doc
      },
    ],
    beforeChange: [
      async ({ data, originalDoc, req }) => {
        const teamId = idOf(data?.team ?? originalDoc?.team)
        const name = String(data?.name ?? originalDoc?.name ?? 'This player')

        // one player per shirt number in a team
        const shirt = data?.shirtNumber ?? originalDoc?.shirtNumber
        const who = await shirtTakenBy(req.payload, teamId, shirt, originalDoc?.id)
        if (who) {
          throw new APIError(
            `Shirt number ${shirt} is already worn by ${who} in this team, so ${name} cannot have it.`,
            400,
          )
        }

        // the player's gender must match the team's
        const gender = data?.gender ?? originalDoc?.gender
        if (!gender || !teamId) return data
        const t: any = await req.payload
          .findByID({ collection: 'teams', id: teamId, depth: 0, overrideAccess: true })
          .catch(() => null)
        const need = playerGenderOf(t?.gender)
        if (need && need !== gender) {
          throw new APIError(
            `${name} is a ${gender} player and cannot be in ${t.name}, a ${t.gender === 'women' ? "women's" : "men's"} team.`,
            400,
          )
        }
        return data
      },
    ],
    afterChange: [
      ({ doc, previousDoc }) => {
        invalidateTeamImporterCache(idOf(doc?.team))
        if (previousDoc?.team && String(idOf(previousDoc.team)) !== String(idOf(doc?.team))) {
          invalidateTeamImporterCache(idOf(previousDoc.team))
        }
      },
    ],
    afterDelete: [
      ({ doc }) => {
        invalidateTeamImporterCache(idOf(doc?.team))
      },
    ],
  },
  fields: [
    { name: 'displayLabel', type: 'text', admin: { hidden: true } },
    { name: 'name', type: 'text', required: true, index: true },
    {
      name: 'aliases',
      type: 'array',
      label: 'Known aliases / alternate spellings',
      admin: {
        description:
          'Nicknames, mononyms, or alternate spellings seen on team sheets (e.g. "Ikaara", "Ting").',
      },
      fields: [{ name: 'alias', type: 'text', required: true }],
    },
    {
      name: 'team',
      type: 'relationship',
      relationTo: 'teams',
      required: true,
      index: true,
      admin: { description: "The player's gender must match the team (men's or women's)." },
    },
    {
      name: 'shirtNumber',
      hooks: { beforeDuplicate: [() => undefined] },
      type: 'number',
      min: MIN_SHIRT_NUMBER,
      max: MAX_SHIRT_NUMBER,
      label: 'Shirt number',
      admin: { description: 'Each shirt number can be used by only one player in a team.' },
      validate: async (v: unknown, { siblingData, id, req }: any) => {
        if (v == null || v === '') return true
        const n = Number(v)
        if (!Number.isInteger(n) || n < MIN_SHIRT_NUMBER || n > MAX_SHIRT_NUMBER)
          return `Use a whole number from ${MIN_SHIRT_NUMBER} to ${MAX_SHIRT_NUMBER}.`
        let team = siblingData?.team
        if (!idOf(team) && id) {
          const cur: any = await req.payload
            .findByID({ collection: 'squad-players', id, depth: 0, overrideAccess: true })
            .catch(() => null)
          team = cur?.team
        }
        const who = await shirtTakenBy(req.payload, team, n, id)
        return who ? `Shirt number ${n} is already worn by ${who} in this team.` : true
      },
    },
    {
      name: 'position',
      type: 'select',
      index: true,
      options: [
        { label: 'Goalkeeper', value: 'GK' },
        { label: 'Right Back', value: 'RB' },
        { label: 'Center Back', value: 'CB' },
        { label: 'Left Back', value: 'LB' },
        { label: 'Midfielder', value: 'MID' },
        { label: 'Left Winger', value: 'LW' },
        { label: 'Right Winger', value: 'RW' },
        { label: 'Striker', value: 'S' },
      ],
    },
    {
      name: 'gender',
      type: 'select',
      index: true,
      options: [
        { label: 'Male', value: 'male' },
        { label: 'Female', value: 'female' },
      ],
      admin: {
        description:
          "Filled in from the team if left blank. Must match the team: male for men's teams, female for women's teams.",
      },
    },
    {
      name: 'nationality',
      type: 'select',
      options: NATIONALITY_OPTIONS,
      admin: { description: 'e.g. Kenyan. The first thing to record for national team squads.' },
    },
    {
      name: 'clubHistory',
      type: 'array',
      label: 'Club history (past, loan and youth spells)',
      admin: {
        description:
          'The player\u2019s current club is the Team above. List earlier and loan spells here, oldest first. Link a Team record when the club is on the site, or just type the club name.',
      },
      fields: [
        { name: 'clubName', type: 'text', required: true, label: 'Club' },
        {
          name: 'team',
          type: 'relationship',
          relationTo: 'teams',
          label: 'Team record (optional)',
        },
        {
          name: 'moveType',
          type: 'select',
          label: 'How they joined',
          options: [
            { label: 'Permanent', value: 'permanent' },
            { label: 'Loan', value: 'loan' },
            { label: 'Free agent', value: 'free' },
            { label: 'Youth or academy', value: 'youth' },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'fromDate',
              type: 'date',
              label: 'From',
              admin: { date: { pickerAppearance: 'dayOnly' } },
            },
            {
              name: 'toDate',
              type: 'date',
              label: 'To (empty if still there)',
              admin: { date: { pickerAppearance: 'dayOnly' } },
              validate: ((v: unknown, { siblingData }: any) =>
                !v ||
                !siblingData?.fromDate ||
                new Date(String(v)) >= new Date(String(siblingData.fromDate))
                  ? true
                  : 'The end date cannot be before the start date.') as any,
            },
          ],
        },
      ],
    },
    {
      name: 'samePerson',
      type: 'relationship',
      relationTo: 'squad-players',
      label: 'Same person as (another squad record)',
      filterOptions: ({ id }: any) => (id ? { id: { not_equals: id } } : true),
      admin: {
        description:
          'For a player in two squads, e.g. a rugby player in both the 15s and the 7s national sides. Link the second record to the first so their careers can be combined.',
      },
    },
    {
      name: 'dateOfBirth',
      type: 'date',
      label: 'Date of birth (optional)',
      admin: {
        date: { pickerAppearance: 'dayOnly' },
        description:
          'If entered, the player\u2019s age shows on the public Players page. If left empty, no age is shown.',
      },
      validate: ((v: unknown) => {
        if (!v) return true
        const t = Date.parse(String(v))
        if (Number.isNaN(t)) return 'Enter a valid date.'
        if (t > Date.now()) return 'The date of birth cannot be in the future.'
        if (new Date(t).getUTCFullYear() < 1950) return 'Check the year: it is before 1950.'
        return true
      }) as any,
    },
    {
      name: 'isMinor',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      label: 'Under 18 (private — internal authorized access only)',
      admin: {
        description:
          'Automatically ticked when Date of birth is under 18 or the team is a youth/school team. Protected records are never exposed publicly.',
      },
    },
    {
      name: 'injuries',
      type: 'array',
      label: 'Injuries (as reported by the club)',
      labels: { singular: 'Injury', plural: 'Injuries' },
      admin: {
        description:
          'Injuries the club has reported for this player. Only one can be open (no return date) at a time. This is club-reported data, so it is not complete.',
      },
      validate: ((rows: any) =>
        Array.isArray(rows) && rows.filter((r: any) => !r?.returnedOn).length > 1
          ? 'Only one injury can be open (no return date) at a time. Add the return date to the earlier one.'
          : true) as any,
      fields: [
        {
          name: 'type',
          type: 'relationship',
          relationTo: 'injury-types',
          required: true,
          label: 'Type of injury',
          admin: {
            description:
              'Pick from the list, or use the + button to add a new type. It joins the list for everyone.',
          },
        },
        {
          type: 'row',
          fields: [
            {
              name: 'reportedOn',
              type: 'date',
              required: true,
              label: 'Date reported',
              admin: { date: { pickerAppearance: 'dayOnly' } },
              validate: ((v: unknown) =>
                !v || Date.parse(String(v)) <= Date.now() + 86400000
                  ? true
                  : 'The report date cannot be in the future.') as any,
            },
            {
              name: 'returnedOn',
              type: 'date',
              label: 'Date of return (empty while out)',
              admin: { date: { pickerAppearance: 'dayOnly' } },
              validate: ((v: unknown, { siblingData }: any) =>
                !v ||
                !siblingData?.reportedOn ||
                String(v).slice(0, 10) >= String(siblingData.reportedOn).slice(0, 10)
                  ? true
                  : 'The return date cannot be before the date reported.') as any,
            },
          ],
        },
        { name: 'note', type: 'text', label: 'Note (optional)' },
      ],
    },
    {
      name: 'apiPlayerId',
      type: 'number',
      index: true,
      label: 'API-Football player ID (optional)',
    },
  ],
}
