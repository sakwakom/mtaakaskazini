/**
 * QuizQuests.ts
 * Curated multi-quiz Quests / Playlists linking Kaskazini Intel quizzes to articles/data packs.
 * Players earn KI Points (and an optional persistent badge) once they finish every quiz in the quest.
 */
import type { CollectionConfig } from 'payload'
import { isAdmin, isEditorOrAdmin } from '../access/roles'

export const QuizQuests: CollectionConfig = {
  slug: 'quiz-quests',
  labels: { singular: 'Quiz quest', plural: 'Quiz quests' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'status', 'featured', 'rewardPoints'],
    group: 'Quiz',
  },
  access: {
    read: ({ req }) => (isEditorOrAdmin(req.user) ? true : { status: { equals: 'live' } }),
    create: ({ req }) => isEditorOrAdmin(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isAdmin(req.user),
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'slug', type: 'text', required: true, unique: true, index: true },
    { name: 'description', type: 'textarea' },
    { name: 'category', type: 'relationship', relationTo: 'categories' },
    {
      name: 'quizzes',
      type: 'relationship',
      relationTo: 'quizzes',
      hasMany: true,
      required: true,
    },
    {
      name: 'relatedArticles',
      type: 'relationship',
      relationTo: 'articles',
      hasMany: true,
      admin: { description: 'Optional Kaskazini Intel stories paired with this quest.' },
    },
    { name: 'rewardPoints', type: 'number', defaultValue: 50, min: 0, max: 1000 },
    {
      name: 'rewardBadgeCode',
      type: 'text',
      admin: { description: 'Optional persistent badge code awarded on completion.' },
    },
    { name: 'featured', type: 'checkbox', defaultValue: false },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'draft',
      index: true,
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Live', value: 'live' },
      ],
    },
  ],
}
