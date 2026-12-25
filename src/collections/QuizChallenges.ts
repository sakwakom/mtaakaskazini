/**
 * QuizChallenges.ts
 * A group challenge: one quiz played by 1 to 4 groups. Every member plays once. Each group is
 * scored by the average of the members who played, and members rank against each other
 * inside their group. An optional friendly stake (KES per person) is only RECORDED; the
 * platform never holds or moves the money, and the creator marks it settled.
 */
import type { CollectionConfig } from 'payload'
import { isAdmin, isEditorOrAdmin } from '../access/roles'

export const QuizChallenges: CollectionConfig = {
  slug: 'quiz-challenges',
  labels: { singular: 'Quiz challenge', plural: 'Quiz challenges' },
  admin: { defaultColumns: ['quiz', 'status', 'stakeKes', 'settled'], group: 'Quiz' },
  access: {
    read: ({ req }) => isEditorOrAdmin(req.user),
    create: () => false,
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isAdmin(req.user),
  },
  fields: [
    { name: 'quiz', type: 'relationship', relationTo: 'quizzes', required: true },
    {
      name: 'mode',
      type: 'select',
      defaultValue: 'group',
      required: true,
      index: true,
      options: [
        { label: 'Group vs group', value: 'group' },
        { label: 'Individual head-to-head', value: 'individual' },
        { label: 'Live random match (1v1)', value: 'random' },
      ],
    },
    {
      name: 'visibility',
      type: 'select',
      defaultValue: 'invite-only',
      options: [
        { label: 'Invite-only (code)', value: 'invite-only' },
        { label: 'Public', value: 'public' },
      ],
    },
    { name: 'groups', type: 'relationship', relationTo: 'quiz-groups', hasMany: true, maxRows: 4 },
    { name: 'players', type: 'relationship', relationTo: 'quiz-players', hasMany: true },
    { name: 'createdBy', type: 'relationship', relationTo: 'quiz-players', required: true },
    { name: 'joinCode', type: 'text', required: true, unique: true, index: true },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'open',
      index: true,
      options: [
        { label: 'Waiting for opponent', value: 'waiting' },
        { label: 'Open', value: 'open' },
        { label: 'Closed', value: 'closed' },
      ],
    },
    { name: 'matchedAt', type: 'date' },
    { name: 'stakeKes', type: 'number', min: 0, label: 'Friendly stake per person (KES)' },
    { name: 'stakeNote', type: 'text' },
    { name: 'winnerGroup', type: 'relationship', relationTo: 'quiz-groups' },
    { name: 'winnerPlayer', type: 'relationship', relationTo: 'quiz-players' },
    { name: 'settled', type: 'checkbox', defaultValue: false },
    { name: 'settledNote', type: 'text' },
    { name: 'eloApplied', type: 'checkbox', defaultValue: false, admin: { hidden: true } },
  ],
}
