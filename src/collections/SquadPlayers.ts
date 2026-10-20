/**
 * SquadPlayers.ts
 * Players in a team's squad: name, shirt number, position (goalkeeper, defender, midfielder,
 * forward), and the optional API-Football player ID. Match events link here (playerRef) so goals
 * are credited to the right person even when names repeat. Public can read; staff add and edit;
 * editors can delete. Lineups and formations are added in a later step.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'

export const SquadPlayers: CollectionConfig = {
  slug: 'squad-players',
  labels: { singular: 'Squad player', plural: 'Squad players' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'team', 'shirtNumber', 'position'],
    group: 'Scores',
    description: 'Each player belongs to one team. Goals are linked to these records.',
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
        if (data?.name) data.name = String(data.name).trim()
        return data
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', required: true, index: true },
    { name: 'team', type: 'relationship', relationTo: 'teams', required: true, index: true },
    { name: 'shirtNumber', type: 'number', min: 1, max: 99, label: 'Shirt number' },
    {
      name: 'position',
      type: 'select',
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
      name: 'apiPlayerId',
      type: 'number',
      index: true,
      label: 'API-Football player ID (optional)',
    },
  ],
}
