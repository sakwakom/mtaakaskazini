/**
 * PollVotes.ts
 * One row per answer given: the poll, the question and option keys (or the typed answer and its
 * normalised form), and who voted ("u:ID" for an account, "a:TOKEN" for an anonymous browser).
 * voteKey is unique, so a voter can never be counted twice for the same answer, even if two
 * requests arrive together. Written only by the server; editors can read, admins can delete.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'

export const PollVotes: CollectionConfig = {
  slug: 'poll-votes',
  labels: { singular: 'Poll vote', plural: 'Poll votes' },
  admin: {
    defaultColumns: ['poll', 'questionKey', 'optionKey', 'answer', 'createdAt'],
    group: 'Polls',
  },
  access: {
    read: ({ req }) => isEditorOrAdmin(req.user),
    create: () => false,
    update: () => false,
    delete: ({ req }) => req.user?.role === 'admin',
  },
  fields: [
    { name: 'poll', type: 'relationship', relationTo: 'polls', required: true, index: true },
    { name: 'questionKey', type: 'text', required: true, index: true },
    { name: 'optionKey', type: 'text' },
    { name: 'answer', type: 'text' },
    { name: 'answerNorm', type: 'text' },
    { name: 'voter', type: 'text', required: true, index: true },
    { name: 'voteKey', type: 'text', required: true, unique: true, index: true },
  ],
}
