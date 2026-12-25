/**
 * Quizzes.ts
 * The quiz pool. Each quiz has questions (multiple choice, written answer or both), an
 * optional timer (seconds per question), a play limit (once, daily, weekly or monthly for the
 * rankings), a source (hand-written, quiz database, from stories, from data), visibility
 * (public pool or private for group challenges), an optional organisation and series, and
 * prizes. Read access is staff-only so correct answers never leave the server; the website
 * pages strip answers before showing questions.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { prizesField } from '../lib/quizFields'
import { randomCode, slugify } from '../lib/quizCore'
import { syncBank } from '../lib/quizBank'

export const Quizzes: CollectionConfig = {
  slug: 'quizzes',
  labels: { singular: 'Quiz', plural: 'Quizzes' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'source', 'status', 'visibility', 'createdAt'],
    group: 'Quiz',
  },
  access: {
    read: ({ req }) => isStaff(req.user),
    create: ({ req }) => isStaff(req.user),
    update: ({ req: { user } }) => {
      if (!isStaff(user)) return false
      return isEditorOrAdmin(user) ? true : { owner: { equals: user?.id } }
    },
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
    afterChange: [
      async ({ doc, req }) => {
        try {
          await syncBank(req.payload, doc)
        } catch (e) {
          req.payload.logger.error(`Question bank sync failed: ${String(e)}`)
        }
        return doc
      },
    ],
    beforeChange: [
      ({ data, req, operation }) => {
        if (operation === 'create' && req.user && !data.owner) data.owner = req.user.id
        if (!isEditorOrAdmin(req.user) && data.status === 'live' && req.user)
          data.status = 'pending' // authors need approval
        return data
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'slug', type: 'text', unique: true, index: true },
    { name: 'description', type: 'textarea' },
    {
      name: 'heroImage',
      type: 'upload',
      relationTo: 'media',
      label: 'Hero image (link preview)',
      admin: { position: 'sidebar' },
    },
    {
      name: 'topic',
      type: 'text',
      index: true,
      admin: { description: 'e.g. Football, Fintech, Geopolitics, History, Music,General' },
    },
    {
      name: 'category',
      type: 'relationship',
      relationTo: 'categories',
      admin: {
        position: 'sidebar',
        description: 'Main category. Used for section filters and the question bank.',
      },
    },
    {
      name: 'subCategories',
      type: 'relationship',
      relationTo: 'categories',
      hasMany: true,
      admin: {
        position: 'sidebar',
        description: 'At least one sub category, e.g. Kenyan football.',
      },
    },
    {
      name: 'theme',
      type: 'relationship',
      relationTo: 'quiz-themes',
      admin: { position: 'sidebar' },
    },

    {
      name: 'source',
      type: 'select',
      defaultValue: 'manual',
      required: true,
      options: [
        { label: 'Hand-written', value: 'manual' },
        { label: 'Quiz database (Open Trivia DB)', value: 'api' },
        { label: 'From web topic search', value: 'web-topic' },
        { label: 'From our stories (AI)', value: 'ai-articles' },
        { label: 'From our site data', value: 'ai-data' },
        { label: 'From the question bank', value: 'bank' },
      ],
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'draft',
      required: true,
      index: true,
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Pending review', value: 'pending' },
        { label: 'Live (open to players)', value: 'live' },
        { label: 'Closed', value: 'closed' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'visibility',
      type: 'select',
      defaultValue: 'public',
      required: true,
      options: [
        { label: 'Public (in the pool)', value: 'public' },
        { label: 'Private (group challenges only)', value: 'private' },
      ],
      admin: { position: 'sidebar' },
    },
    { name: 'owner', type: 'relationship', relationTo: 'users', admin: { position: 'sidebar' } },
    {
      name: 'organisation',
      type: 'relationship',
      relationTo: 'quiz-orgs',
      admin: { position: 'sidebar' },
    },
    {
      name: 'series',
      type: 'relationship',
      relationTo: 'quiz-series',
      admin: { position: 'sidebar' },
    },
    {
      name: 'playLimit',
      type: 'select',
      defaultValue: 'once',
      options: [
        { label: 'Once per player', value: 'once' },
        { label: 'Once a day', value: 'daily' },
        { label: 'Once a week', value: 'weekly' },
        { label: 'Once a month', value: 'monthly' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'timerEnabled',
      type: 'checkbox',
      defaultValue: false,
      label: 'Set a time limit to answer each question (secs)',
    },
    {
      name: 'secondsPerQuestion',
      type: 'number',
      defaultValue: 40,
      min: 20,
      max: 120,
      admin: {
        condition: (d) => !!d?.timerEnabled,
        description: 'Seconds allowed for every question.',
      },
    },
    {
      name: 'formatMode',
      type: 'select',
      defaultValue: 'classic',
      options: [
        { label: 'Classic', value: 'classic' },
        { label: 'Practice (Untimed)', value: 'practice' },
        { label: 'Minefield (1 miss ends run)', value: 'minefield' },
        { label: 'Forced Order', value: 'forced-order' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'ignoreDefaultWords',
      type: 'checkbox',
      defaultValue: true,
      label: 'Ignore default words (the, a, an, ya, wa, na, kwa...)',
      admin: { position: 'sidebar' },
    },
    {
      name: 'editorsPick',
      type: 'checkbox',
      defaultValue: false,
      label: "Editor's Pick",
      access: {
        update: ({ req }) => isEditorOrAdmin(req.user),
      },
      admin: { position: 'sidebar' },
    },
    {
      name: 'playCount',
      type: 'number',
      defaultValue: 0,
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'kudosCount',
      type: 'number',
      defaultValue: 0,
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'difficultyAvgPct',
      type: 'number',
      defaultValue: 60,
      admin: { position: 'sidebar', readOnly: true, description: 'Rolling average player score % used for solo skill rating difficulty.' },
    },
    {
      name: 'difficultyAttempts',
      type: 'number',
      defaultValue: 0,
      admin: { position: 'sidebar', readOnly: true, description: 'Number of completed attempts counted toward difficulty average.' },
    },
    {
      name: 'kudosPlayers',
      type: 'relationship',
      relationTo: 'quiz-players',
      hasMany: true,
      admin: { hidden: true },
    },
    {
      name: 'generatedFrom',
      type: 'text',
      admin: { description: 'For auto quizzes: what they were built from.' },
    },
    { name: 'attribution', type: 'text' },
    {
      name: 'questions',
      type: 'array',
      labels: { singular: 'Question', plural: 'Questions' },
      validate: (value: unknown) => {
        const qs = Array.isArray(value) ? (value as Record<string, any>[]) : []
        if (qs.length === 0) return 'Add at least one question.'
        for (let i = 0; i < qs.length; i++) {
          const q = qs[i]
          if (q.type === 'text') {
            if (!String(q.acceptedAnswers ?? '').trim())
              return `Question ${i + 1}: add at least one accepted answer.`
          } else {
            const n = Array.isArray(q.options) ? q.options.length : 0
            if (n < 2) return `Question ${i + 1}: add at least two options.`
            const c = Number(q.correctOption)
            if (!Number.isInteger(c) || c < 1 || c > n)
              return `Question ${i + 1}: "Correct option number" must be between 1 and ${n}.`
          }
        }
        return true
      },
      fields: [
        { name: 'prompt', type: 'textarea', required: true },
        {
          name: 'type',
          type: 'select',
          defaultValue: 'choice',
          options: [
            { label: 'Multiple choice', value: 'choice' },
            { label: 'Written answer', value: 'text' },
          ],
        },
        {
          name: 'options',
          type: 'array',
          admin: { condition: (_d, s) => s?.type !== 'text' },
          fields: [{ name: 'text', type: 'text', required: true }],
        },
        {
          name: 'correctOption',
          type: 'number',
          min: 1,
          max: 8,
          label: 'Correct option number (1 = first)',
          admin: { condition: (_d, s) => s?.type !== 'text' },
        },
        {
          name: 'acceptedAnswers',
          type: 'textarea',
          label: 'Accepted answers (one per line)',
          admin: {
            condition: (_d, s) => s?.type === 'text',
            description: 'Capitals, accents and "the" are ignored. One small typo is forgiven.',
          },
        },
        {
          name: 'category',
          type: 'relationship',
          relationTo: 'categories',
          admin: {
            position: 'sidebar',
            description:
              'Used for section filters, e.g. the Sports and Tech quiz lists. Quizzes without one can still match by Topic.',
          },
        },
        { name: 'explanation', type: 'text' },
        { name: 'sourceLabel', type: 'text' },
        { name: 'sourceUrl', type: 'text' },
      ],
    },
    prizesField,
  ],
}
