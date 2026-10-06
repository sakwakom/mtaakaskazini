/**
 * QuizSeries.ts
 * A continuous quiz: many rounds (quizzes) that share one ranking, with daily, weekly,
 * monthly and overall tables and optional prizes. Mark it "ended" to allow the overall
 * prizes to be created. Created by staff here, or from the quiz builder.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { prizesField } from '../lib/quizFields'
import { randomCode, slugify } from '../lib/quizCore'

export const QuizSeries: CollectionConfig = {
  slug: 'quiz-series',
  labels: { singular: 'Quiz series', plural: 'Quiz series' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'organisation', 'ended'], group: 'Quiz' },
  access: {
    read: () => true,
    create: ({ req }) => isStaff(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data && !data.slug && data.title)
          data.slug = `${slugify(String(data.title))}-${randomCode(4).toLowerCase()}`
        return data
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'slug', type: 'text', unique: true, index: true },
    { name: 'description', type: 'textarea' },
    { name: 'organisation', type: 'relationship', relationTo: 'quiz-orgs' },
    { name: 'owner', type: 'relationship', relationTo: 'users' },
    {
      name: 'ended',
      type: 'checkbox',
      defaultValue: false,
      label: 'Series has ended',
      admin: { description: 'Tick when the series is over so the overall prizes can be created.' },
    },
    prizesField,
  ],
}
