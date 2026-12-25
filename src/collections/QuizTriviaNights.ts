/**
 * QuizTriviaNights.ts
 * Live Trivia Night sessions tied to Kaskazini Intel Events.
 * Team-based pub trivia scoreboard polled via Payload DB (no extra WebSocket server needed).
 * Guests can join by 6-char code or QR link with just a team name — no answer keys exposed to teams.
 */
import type { CollectionConfig } from 'payload'
import { isAdmin, isEditorOrAdmin } from '../access/roles'

export const QuizTriviaNights: CollectionConfig = {
  slug: 'quiz-trivia-nights',
  labels: { singular: 'Live trivia night', plural: 'Live trivia nights' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'joinCode', 'status', 'event', 'quiz'],
    group: 'Quiz',
  },
  access: {
    read: ({ req }) => isEditorOrAdmin(req.user),
    create: () => false,
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isAdmin(req.user),
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'joinCode', type: 'text', required: true, unique: true, index: true },
    { name: 'host', type: 'relationship', relationTo: 'quiz-players', required: true },
    { name: 'event', type: 'relationship', relationTo: 'events' },
    { name: 'quiz', type: 'relationship', relationTo: 'quizzes', required: true },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'lobby',
      index: true,
      options: [
        { label: 'Lobby', value: 'lobby' },
        { label: 'Live', value: 'live' },
        { label: 'Ended', value: 'ended' },
      ],
    },
    { name: 'currentQuestionIndex', type: 'number', defaultValue: 0, min: 0 },
    { name: 'showAnswer', type: 'checkbox', defaultValue: false },
    {
      name: 'entries',
      type: 'json',
      defaultValue: [],
      admin: {
        description:
          'Team scoreboard entries: [{ teamName, score, lastAnswerIndex, lastCorrect, updatedAt }].',
      },
    },
  ],
}
