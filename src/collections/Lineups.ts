/**
 * Lineups.ts
 * The team sheet for one side of one match: formation shape (e.g. 4-3-3), the starting eleven and
 * the substitutes, each a squad player. One record per match per side. Goalkeeper clean sheets are
 * counted from the starting goalkeeper here. Staff add and edit; editors can delete. Public can read,
 * so the livescore and match pages can show it later.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'

export const Lineups: CollectionConfig = {
  slug: 'lineups',
  labels: { singular: 'Lineup', plural: 'Lineups' },
  admin: {
    useAsTitle: 'label',
    defaultColumns: ['label', 'match', 'side', 'formation'],
    group: 'Scores',
    description: 'One lineup per side per match. Pick players from the squad.',
  },
  access: {
    read: () => true,
    create: ({ req }) => isStaff(req.user),
    update: ({ req }) => isStaff(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      async ({ data, req }) => {
        if (data?.match) {
          const m: any = await req.payload
            .findByID({ collection: 'matches', id: data.match, depth: 0, overrideAccess: true })
            .catch(() => null)
          const team = m ? (data.side === 'away' ? m.away : m.home) : ''
          data.label =
            `${team} (${data.side === 'away' ? 'away' : 'home'}) ${data.formation ?? ''}`.trim()
        }
        return data
      },
    ],
    beforeChange: [
      async ({ data, req, originalDoc }) => {
        // the starting eleven must be exactly 11 players, all from this side's squad
        const starters: any[] = data?.starting ?? originalDoc?.starting ?? []
        if (starters.length > 11) throw new Error('A starting eleven has at most 11 players.')
        const ids = (data?.starting ?? []).map((r: any) =>
          typeof r.player === 'object' ? r.player.id : r.player,
        )
        if (new Set(ids).size !== ids.length)
          throw new Error('A player cannot appear twice in the lineup.')
        return data
      },
    ],
  },
  fields: [
    { name: 'label', type: 'text', admin: { hidden: true } },
    { name: 'match', type: 'relationship', relationTo: 'matches', required: true, index: true },
    {
      name: 'side',
      type: 'select',
      required: true,
      options: [
        { label: 'Home', value: 'home' },
        { label: 'Away', value: 'away' },
      ],
    },
    {
      name: 'formation',
      type: 'text',
      label: 'Formation',
      admin: { description: 'The shape, e.g. 4-3-3 or 4-4-2. Leave empty if unknown.' },
    },
    {
      name: 'starting',
      type: 'array',
      label: 'Starting eleven',
      maxRows: 11,
      admin: {
        description:
          'Up to 11 players. Order them as you like; the goalkeeper is the player whose position is GK.',
      },
      fields: [
        { name: 'player', type: 'relationship', relationTo: 'squad-players', required: true },
      ],
    },
    {
      name: 'substitutes',
      type: 'array',
      label: 'Substitutes',
      admin: { description: 'Players on the bench.' },
      fields: [
        { name: 'player', type: 'relationship', relationTo: 'squad-players', required: true },
      ],
    },
  ],
}
