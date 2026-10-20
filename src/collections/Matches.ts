/**
 * Matches.ts
 * Fixtures and results, and the one place everything about a match is entered. DETAILS: competition,
 * group, round or gameweek, teams, kickoff, note, venue. GATE AND TICKETS: free entry, stadium, the
 * three ticket tiers, totals, how tickets were sold, platform, and the collection (typed with
 * commas; staff-only). EVENTS: goals, penalties and cards with the side, player (squad player or
 * typed name) and minute. OFFICIALS: referee and assistants from the Referees list. A FINISHED match
 * with a collection gets a linked Gate report automatically. "Lock score" stops the API
 * overwriting manual edits; "Goals saved" is set by the API job.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { gateDetailFields } from '../lib/gateFields'
import { syncGateReport } from '../lib/gateSync'
import { EVENT_TYPES, OFFICIAL_ROLES } from '../lib/matchLists'
import { formatMoney, parseMoney } from '../lib/money'

const staffOnly = {
  read: ({ req }: any) => isStaff(req.user),
  create: ({ req }: any) => isStaff(req.user),
  update: ({ req }: any) => isStaff(req.user),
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
      ({ data }) => {
        if (!data) return data
        if (data.home && data.away) data.label = `${data.home} v ${data.away}`
        if (data.freeEntry) data.tickets = [] // a free game has no price list
        if (data.gateCollectionInput !== undefined) {
          const typed = String(data.gateCollectionInput ?? '').trim()
          data.gateCollection = typed ? parseMoney(typed) : null
        }
        return data
      },
    ],
    beforeChange: [
      async ({ data, req }) => {
        // events picked from the squad get the player's name filled in
        const rows: any[] = data?.events ?? []
        const ids = rows
          .filter((r) => r.playerRef && !r.player)
          .map((r) => (typeof r.playerRef === 'object' ? r.playerRef.id : r.playerRef))
        if (ids.length) {
          const found = await req.payload.find({
            collection: 'squad-players',
            where: { id: { in: ids } },
            limit: ids.length,
            depth: 0,
            overrideAccess: true,
          })
          const names = new Map((found.docs as any[]).map((p) => [p.id, p.name]))
          for (const r of rows)
            if (r.playerRef && !r.player)
              r.player =
                names.get(typeof r.playerRef === 'object' ? r.playerRef.id : r.playerRef) ?? ''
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
              label: 'Round or gameweek',
              admin: { description: 'e.g. "Gameweek 7", "Round of 16", "Quarter-final".' },
            },
            { name: 'home', type: 'text', required: true, label: 'Home team / player' },
            { name: 'away', type: 'text', required: true, label: 'Away team / player' },
            {
              name: 'kickoff',
              type: 'date',
              required: true,
              admin: { date: { pickerAppearance: 'dayAndTime' } },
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
                description:
                  'Free text. The Stadium on the next tab is the one used for usage analysis.',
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
            ...gateDetailFields,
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
                description: 'Add a row per event. Pick the player from the squad, or type a name.',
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
                  name: 'team',
                  type: 'select',
                  required: true,
                  label: "Player's team",
                  options: [
                    { label: 'Home', value: 'home' },
                    { label: 'Away', value: 'away' },
                  ],
                  admin: {
                    description:
                      'The side the player plays for. For an own goal the point goes to the other side.',
                  },
                },
                {
                  name: 'playerRef',
                  type: 'relationship',
                  relationTo: 'squad-players',
                  label: 'Player (from squad)',
                },
                {
                  name: 'player',
                  type: 'text',
                  label: 'Player name (if not in the squad)',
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
