/**
 * CallUps.ts
 * A national team call-up: one record per call-up event (team, title, date, optional competition and
 * match) listing the called players and each one's status (called, withdrew injured, withdrew other).
 * A new call-up with no players is pre-filled with the players called last time for the same team, so
 * editing it is quick. A player can appear once per call-up. The call-ups page shows who was dropped
 * and added since the last event.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'

const idOf = (v: any): any => (v && typeof v === 'object' ? v.id : v)

export const CallUps: CollectionConfig = {
  slug: 'call-ups',
  labels: { singular: 'Call-up', plural: 'Call-ups' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'team', 'date'],
    group: 'Scores',
    description:
      'A national team squad announcement. A new one starts with the previous squad; remove the players who were dropped and add the new ones.',
  },
  access: {
    read: () => true,
    create: ({ req }) => isStaff(req.user),
    update: ({ req }) => isStaff(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      async ({ data, req, operation }) => {
        if (
          !data ||
          operation !== 'create' ||
          (Array.isArray(data.players) && data.players.length) ||
          !data.team
        )
          return data
        const last: any = (
          await req.payload.find({
            collection: 'call-ups',
            where: { team: { equals: idOf(data.team) } },
            sort: '-date',
            limit: 1,
            depth: 0,
            overrideAccess: true,
          })
        ).docs[0]
        if (last)
          data.players = (last.players ?? [])
            .filter((r: any) => (r.status ?? 'called') === 'called')
            .map((r: any) => ({ player: idOf(r.player), status: 'called' }))
        return data
      },
    ],
  },
  fields: [
    {
      name: 'team',
      type: 'relationship',
      relationTo: 'teams',
      required: true,
      index: true,
      filterOptions: { isNational: { equals: true } },
      admin: { description: 'A national team (tick National team on the team first).' },
    },
    {
      name: 'title',
      type: 'text',
      required: true,
      admin: { description: 'e.g. "AFCON qualifier v Ghana, November squad".' },
    },
    {
      name: 'date',
      type: 'date',
      required: true,
      index: true,
      admin: {
        date: { pickerAppearance: 'dayOnly' },
        description: 'The date the squad was announced.',
      },
    },
    { name: 'competition', type: 'relationship', relationTo: 'competitions' },
    { name: 'match', type: 'relationship', relationTo: 'matches' },
    {
      name: 'players',
      type: 'array',
      label: 'Called players',
      maxRows: 60,
      validate: ((rows: any) => {
        const ids = (Array.isArray(rows) ? rows : [])
          .map((r: any) => String(idOf(r?.player)))
          .filter(Boolean)
        return new Set(ids).size === ids.length
          ? true
          : 'A player can appear only once in a call-up.'
      }) as any,
      fields: [
        {
          name: 'player',
          type: 'relationship',
          relationTo: 'squad-players',
          required: true,
          admin: { description: 'The player\u2019s squad record (their club or national record).' },
        },
        {
          name: 'status',
          type: 'select',
          defaultValue: 'called',
          options: [
            { label: 'Called', value: 'called' },
            { label: 'Withdrew (injured)', value: 'withdrew-injury' },
            { label: 'Withdrew (other)', value: 'withdrew-other' },
          ],
        },
        { name: 'note', type: 'text' },
      ],
    },
  ],
}
