/**
 * QuizThemes.ts
 * Curated quiz themes (Nairobi Quiz, Kenya History...). Editors manage them; quiz creators
 * pick one; /quiz can be filtered by theme.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'
import { slugify } from '../lib/quizCore'

export const QuizThemes: CollectionConfig = {
  slug: 'quiz-themes',
  labels: { singular: 'Quiz theme', plural: 'Quiz themes' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'order', 'active'], group: 'Quiz' },
  access: {
    read: () => true,
    create: ({ req }) => isEditorOrAdmin(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data && !data.slug && data.title) data.slug = slugify(String(data.title))
        return data
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', required: true, unique: true },
    { name: 'slug', type: 'text', unique: true, index: true },
    { name: 'description', type: 'textarea' },
    { name: 'order', type: 'number', defaultValue: 0 },
    { name: 'active', type: 'checkbox', defaultValue: true },
  ],
}
