/**
 * QuizOrganisations.ts
 * Organisations and brands that run quizzes (for example a brand quizzing on its products).
 * Editors and admins create them and add manager accounts. Managers can then create quizzes
 * and series under the organisation's name and record prize payments.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { slugify } from '../lib/quizCore'

export const QuizOrganisations: CollectionConfig = {
  slug: 'quiz-orgs',
  labels: { singular: 'Quiz organisation', plural: 'Quiz organisations' },
  admin: {
    useAsTitle: 'name',
    group: 'Quiz',
    description: 'Add the people who may run quizzes for this organisation under Managers.',
  },
  access: {
    read: () => true,
    create: ({ req }) => isEditorOrAdmin(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data?.name) data.name = String(data.name).trim()
        if (data && !data.slug && data.name) data.slug = slugify(data.name)
        return data
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', required: true, unique: true },
    { name: 'slug', type: 'text', unique: true, index: true },
    { name: 'logo', type: 'upload', relationTo: 'media' },
    { name: 'about', type: 'textarea' },
    { name: 'website', type: 'text' },
    {
      name: 'managers',
      type: 'relationship',
      relationTo: 'users',
      hasMany: true,
      access: { read: ({ req }) => isStaff(req.user) },
      admin: {
        description:
          'Accounts that can create quizzes for this organisation and mark prizes as paid.',
      },
    },
  ],
}
