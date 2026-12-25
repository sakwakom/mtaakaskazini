/**
 * QuizGroups.ts
 * A group of friends or colleagues. Members join with the invite code. A group's owner can
 * start group challenges. Read and written only by the server for players; editors and admins
 * can see groups in the admin.
 */
import type { CollectionConfig } from 'payload'
import { isAdmin, isEditorOrAdmin } from '../access/roles'
import { COUNTY_OPTIONS } from '../lib/counties'

export const QuizGroups: CollectionConfig = {
  slug: 'quiz-groups',
  labels: { singular: 'Quiz group', plural: 'Quiz groups' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'county', 'showOnCountyBoard', 'owner', 'inviteCode'],
    group: 'Quiz',
  },
  access: {
    read: ({ req }) => isEditorOrAdmin(req.user),
    create: () => false,
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isAdmin(req.user),
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'owner', type: 'relationship', relationTo: 'quiz-players', required: true },
    { name: 'members', type: 'relationship', relationTo: 'quiz-players', hasMany: true },
    { name: 'inviteCode', type: 'text', required: true, unique: true, index: true },
    {
      name: 'county',
      type: 'select',
      options: COUNTY_OPTIONS,
      index: true,
      admin: { description: 'Optional Kenya county represented by this group.' },
    },
    {
      name: 'showOnCountyBoard',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      label: 'Opt in to public county group leaderboard',
      admin: {
        description:
          'When enabled (and county is set), the group name appears on the public county groups leaderboard. Individual member profiles are never shown.',
      },
    },
  ],
}
