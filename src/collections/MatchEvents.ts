/**
 * MatchEvents.ts
 * Things that happen in a match, one row each: goals, penalties and own goals (type), the side the
 * player plays for (team), the player's name (player) and the minute. Optionally links to a squad
 * player (playerRef) so the goal is credited to the right person even when names repeat. The
 * competition is copied from the match by a hook so tables can be queried quickly. Rows come from
 * the API job (finished API matches) or staff entry (manual competitions). Cards, substitutions and
 * on-pitch stats can be added later as new rows or fields without changing this structure. Public
 * can read; staff add and edit.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'

export const MatchEvents: CollectionConfig = {
  slug: 'match-events',
  labels: { singular: 'Match event', plural: 'Match events' },
  admin: {
    useAsTitle: 'player',
    defaultColumns: ['player', 'type', 'minute', 'match', 'competition'],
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
      async ({ data, req }) => {
        if (data?.match) {
          const m: any = await req.payload
            .findByID({ collection: 'matches', id: data.match, depth: 0, overrideAccess: true })
            .catch(() => null)
          data.competition = m
            ? typeof m.competition === 'object'
              ? m.competition.id
              : m.competition
            : undefined
        }
        if (data?.player) data.player = String(data.player).trim()
        return data
      },
    ],
  },
  fields: [
    { name: 'match', type: 'relationship', relationTo: 'matches', required: true, index: true },
    {
      name: 'type',
      type: 'select',
      required: true,
      defaultValue: 'goal',
      options: [
        { label: 'Goal', value: 'goal' },
        { label: 'Penalty goal', value: 'penalty' },
        { label: 'Own goal', value: 'own-goal' },
      ],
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
      name: 'player',
      type: 'text',
      required: true,
      admin: { description: 'Spell the name the same way every time.' },
    },
    {
      name: 'playerRef',
      type: 'relationship',
      relationTo: 'squad-players',
      index: true,
      label: 'Squad player (optional)',
      admin: {
        position: 'sidebar',
        description:
          'Link to the squad player who scored, so the goal is credited to the right person.',
      },
    },
    { name: 'minute', type: 'number', min: 0, max: 150 },
    {
      name: 'competition',
      type: 'relationship',
      relationTo: 'competitions',
      index: true,
      admin: { readOnly: true, position: 'sidebar', description: 'Filled in from the match.' },
    },
  ],
}
