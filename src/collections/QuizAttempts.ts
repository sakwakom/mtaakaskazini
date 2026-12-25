/**
 * QuizAttempts.ts
 * One play of a quiz by a player: progress, every answer with its time and points, the score
 * and total time, and the day/week/month keys (Nairobi time) used by the rankings. A play
 * inside a group challenge carries the challenge. Written only by the server.
 */
import type { CollectionConfig } from 'payload'
import { isAdmin, isEditorOrAdmin } from '../access/roles'

export const QuizAttempts: CollectionConfig = {
  slug: 'quiz-attempts',
  labels: { singular: 'Quiz attempt', plural: 'Quiz attempts' },
  admin: { defaultColumns: ['quiz', 'player', 'status', 'score', 'startedAt'], group: 'Quiz' },
  access: {
    read: ({ req }) => isEditorOrAdmin(req.user),
    create: () => false,
    update: () => false,
    delete: ({ req }) => isAdmin(req.user),
  },
  fields: [
    { name: 'quiz', type: 'relationship', relationTo: 'quizzes', required: true, index: true },
    { name: 'series', type: 'relationship', relationTo: 'quiz-series', index: true },
    {
      name: 'player',
      type: 'relationship',
      relationTo: 'quiz-players',
      required: true,
      index: true,
    },
    { name: 'challenge', type: 'relationship', relationTo: 'quiz-challenges', index: true },
    { name: 'tournament', type: 'relationship', relationTo: 'quiz-tournaments', index: true },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'in_progress',
      index: true,
      options: [
        { label: 'In progress', value: 'in_progress' },
        { label: 'Finished', value: 'finished' },
      ],
    },
    { name: 'currentIndex', type: 'number', defaultValue: 0 },
    { name: 'questionSentAt', type: 'date' },
    {
      name: 'answers',
      type: 'array',
      fields: [
        { name: 'index', type: 'number' },
        { name: 'answer', type: 'text' },
        { name: 'correct', type: 'checkbox' },
        { name: 'ms', type: 'number' },
        { name: 'points', type: 'number' },
        { name: 'timedOut', type: 'checkbox' },
        { name: 'revealed', type: 'checkbox' },
      ],
    },
    { name: 'helpersUsed', type: 'json' },
    { name: 'minefieldEnded', type: 'checkbox', defaultValue: false },
    { name: 'score', type: 'number', defaultValue: 0 },
    { name: 'totalMs', type: 'number', defaultValue: 0 },
    { name: 'startedAt', type: 'date' },
    { name: 'finishedAt', type: 'date' },
    { name: 'day', type: 'text', index: true },
    { name: 'week', type: 'text', index: true },
    { name: 'month', type: 'text', index: true },
  ],
}
