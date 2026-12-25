/**
 * QuizPointsLedger.ts
 * Append-only ledger for KI Points (earned via play, streaks, perfect scores, initial grant;
 * spent on Quiz Helpers and Streak/Minefield Savers). Written only by the server.
 */
import type { CollectionConfig } from 'payload'
import { isAdmin, isEditorOrAdmin } from '../access/roles'

export const QuizPointsLedger: CollectionConfig = {
  slug: 'quiz-points-ledger',
  labels: { singular: 'Quiz points entry', plural: 'Quiz points ledger' },
  timestamps: true,
  admin: {
    defaultColumns: ['player', 'delta', 'reason', 'balanceAfter', 'createdAt'],
    group: 'Quiz',
    description: 'Append-only ledger of KI Points earned and spent on quiz helpers and savers.',
  },
  access: {
    read: ({ req }) => isEditorOrAdmin(req.user),
    create: () => false,
    update: () => false,
    delete: ({ req }) => isAdmin(req.user),
  },
  fields: [
    {
      name: 'player',
      type: 'relationship',
      relationTo: 'quiz-players',
      required: true,
      index: true,
    },
    { name: 'delta', type: 'number', required: true },
    {
      name: 'reason',
      type: 'select',
      required: true,
      index: true,
      options: [
        { label: 'Initial grant', value: 'initial-grant' },
        { label: 'Daily play reward', value: 'daily-play' },
        { label: 'Perfect quiz bonus', value: 'perfect-quiz' },
        { label: 'Streak milestone bonus', value: 'streak-bonus' },
        { label: 'Helper: First letter', value: 'helper-peek' },
        { label: 'Helper: Answer length', value: 'helper-length' },
        { label: 'Helper: 50/50 eliminate', value: 'helper-eliminate' },
        { label: 'Helper: Reveal answer', value: 'helper-reveal' },
        { label: 'Streak saver', value: 'streak-saver' },
        { label: 'Minefield saver', value: 'minefield-saver' },
        { label: 'Quest reward', value: 'quest-reward' },
        { label: 'Admin adjustment', value: 'admin-adjust' },
      ],
    },
    { name: 'balanceAfter', type: 'number', required: true },
    { name: 'quiz', type: 'relationship', relationTo: 'quizzes' },
    { name: 'attempt', type: 'relationship', relationTo: 'quiz-attempts' },
    { name: 'idempotencyKey', type: 'text', unique: true, index: true },
  ],
}
