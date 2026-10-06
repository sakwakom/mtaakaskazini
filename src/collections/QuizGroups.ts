/**
 * QuizGroups.ts
 * A group of friends or colleagues. Members join with the invite code. A group's owner can
 * start group challenges. Read and written only by the server for players; editors and admins
 * can see groups in the admin.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'

export const QuizGroups: CollectionConfig = {
  slug: 'quiz-groups',
  labels: { singular: 'Quiz group', plural: 'Quiz groups' },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'owner', 'inviteCode'], group: 'Quiz' },
  access: {
    read: ({ req }) => isEditorOrAdmin(req.user),
    create: () => false,
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => req.user?.role === 'admin',
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'owner', type: 'relationship', relationTo: 'quiz-players', required: true },
    { name: 'members', type: 'relationship', relationTo: 'quiz-players', hasMany: true },
    { name: 'inviteCode', type: 'text', required: true, unique: true, index: true },
  ],
}
