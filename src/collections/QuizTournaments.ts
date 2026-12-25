/**
 * QuizTournaments.ts
 * Multi-round leagues and short-term tournaments for either groups (club/friends vs friends)
 * or individuals (player vs player). Supports public discovery or invite-only join codes,
 * optional time windows (startsAt/endsAt), participant caps, and optional prize notes.
 */
import type { CollectionConfig } from 'payload'
import { isAdmin, isEditorOrAdmin } from '../access/roles'
import { prizesField } from '../lib/quizFields'
import { randomCode, slugify } from '../lib/quizCore'

export const QuizTournaments: CollectionConfig = {
  slug: 'quiz-tournaments',
  labels: { singular: 'Quiz league / tournament', plural: 'Quiz leagues & tournaments' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'format', 'participantMode', 'visibility', 'status', 'endsAt'],
    group: 'Quiz',
  },
  access: {
    read: ({ req }) => isEditorOrAdmin(req.user),
    create: () => false,
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data && !data.slug && data.title) {
          data.slug = `${slugify(String(data.title))}-${randomCode(4).toLowerCase()}`
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'slug', type: 'text', unique: true, index: true },
    { name: 'description', type: 'textarea' },
    {
      name: 'format',
      type: 'select',
      required: true,
      defaultValue: 'league',
      options: [
        { label: 'League (multi-round table)', value: 'league' },
        { label: 'Short tournament (time-boxed)', value: 'short-tournament' },
      ],
    },
    {
      name: 'participantMode',
      type: 'select',
      required: true,
      defaultValue: 'group',
      options: [
        { label: 'Groups vs groups', value: 'group' },
        { label: 'Individuals vs individuals', value: 'individual' },
      ],
    },
    {
      name: 'visibility',
      type: 'select',
      required: true,
      defaultValue: 'public',
      options: [
        { label: 'Public (discoverable & shareable)', value: 'public' },
        { label: 'Invite-only (join code required)', value: 'invite-only' },
      ],
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'open',
      index: true,
      options: [
        { label: 'Open for entries', value: 'open' },
        { label: 'Active', value: 'active' },
        { label: 'Closed', value: 'closed' },
      ],
    },
    { name: 'joinCode', type: 'text', required: true, unique: true, index: true },
    { name: 'createdBy', type: 'relationship', relationTo: 'quiz-players', required: true },
    { name: 'hostGroup', type: 'relationship', relationTo: 'quiz-groups' },
    { name: 'quizzes', type: 'relationship', relationTo: 'quizzes', hasMany: true },
    { name: 'groups', type: 'relationship', relationTo: 'quiz-groups', hasMany: true },
    { name: 'players', type: 'relationship', relationTo: 'quiz-players', hasMany: true },
    { name: 'startsAt', type: 'date' },
    { name: 'endsAt', type: 'date' },
    { name: 'maxParticipants', type: 'number', defaultValue: 16, min: 2, max: 100 },
    { name: 'winnerGroup', type: 'relationship', relationTo: 'quiz-groups' },
    { name: 'winnerPlayer', type: 'relationship', relationTo: 'quiz-players' },
    prizesField,
  ],
}
