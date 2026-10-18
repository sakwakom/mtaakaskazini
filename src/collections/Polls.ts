/**
 * Polls.ts
 * Polls with one or more questions. A question is either CHOICE (fixed options, pick one or up
 * to N) or OPEN (a blank box). Each poll can require login or be open to anyone, choose when
 * results show (after the voter votes, always, or after it closes), have opening and closing
 * dates, and belong to an organisation. Editors can pin a poll to the top of /polls for a paid
 * period. Open-answer moderation: hide answers, and merge variants ("Kagere = Meddie Kagere").
 * Stable keys are given to every question and option so edits never break old votes. The
 * public sees live and closed polls; people submit polls from /polls/create.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { newKey, pollSlug } from '../lib/polls'

const editorOnly = {
  create: ({ req }: any) => isEditorOrAdmin(req.user),
  update: ({ req }: any) => isEditorOrAdmin(req.user),
}

export const Polls: CollectionConfig = {
  slug: 'polls',
  labels: { singular: 'Poll', plural: 'Polls' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'status', 'ballots', 'closesAt', 'pinnedUntil'],
    group: 'Polls',
  },
  access: {
    read: ({ req }) => (isEditorOrAdmin(req.user) ? true : { status: { in: ['live', 'closed'] } }),
    create: ({ req }) => isEditorOrAdmin(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeChange: [
      ({ data }) => {
        if (data && !data.slug && data.title) data.slug = pollSlug(String(data.title))
        for (const q of data?.questions ?? []) {
          if (!q.key) q.key = newKey()
          if (q.type === 'open') q.options = []
          for (const o of q.options ?? []) if (!o.key) o.key = newKey()
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', required: true, maxLength: 140 },
    { name: 'slug', type: 'text', unique: true, index: true, admin: { position: 'sidebar' } },
    { name: 'description', type: 'textarea', maxLength: 600 },
    { name: 'topic', type: 'text', admin: { description: 'e.g. Football, Phones, Community' } },
    {
      name: 'heroImage',
      type: 'upload',
      relationTo: 'media',
      label: 'Hero image (link preview)',
      admin: { position: 'sidebar' },
    },
    {
      name: 'questions',
      type: 'array',
      required: true,
      minRows: 1,
      maxRows: 8,
      labels: { singular: 'Question', plural: 'Questions' },
      validate: (value: unknown) => {
        const qs = Array.isArray(value) ? (value as Record<string, any>[]) : []
        if (qs.length === 0) return 'Add at least one question.'
        for (let i = 0; i < qs.length; i++) {
          const q = qs[i]
          if (q.type !== 'open') {
            const n = Array.isArray(q.options) ? q.options.length : 0
            if (n < 2 || n > 10) return `Question ${i + 1}: give 2 to 10 options.`
          }
        }
        return true
      },
      fields: [
        { name: 'key', type: 'text', admin: { hidden: true } },
        { name: 'prompt', type: 'text', required: true, maxLength: 200 },
        {
          name: 'type',
          type: 'select',
          required: true,
          defaultValue: 'choice',
          options: [
            { label: 'Choose from options', value: 'choice' },
            { label: 'Open answer (blank box)', value: 'open' },
          ],
        },
        {
          name: 'multi',
          type: 'checkbox',
          defaultValue: false,
          label: 'Voters may pick more than one',
          admin: { condition: (_d, s) => s?.type !== 'open' },
        },
        {
          name: 'maxChoices',
          type: 'number',
          min: 2,
          max: 10,
          label: 'Most options a voter may pick',
          admin: { condition: (_d, s) => s?.type !== 'open' && !!s?.multi },
        },
        {
          name: 'options',
          type: 'array',
          maxRows: 10,
          admin: { condition: (_d, s) => s?.type !== 'open' },
          fields: [
            { name: 'key', type: 'text', admin: { hidden: true } },
            { name: 'text', type: 'text', required: true, maxLength: 100 },
          ],
        },
        {
          name: 'hiddenAnswers',
          type: 'textarea',
          label: 'Hide these answers (one per line)',
          admin: {
            condition: (_d, s) => s?.type === 'open',
            description: 'Spam, rude or off-topic answers. Capitals and punctuation are ignored.',
          },
        },
        {
          name: 'merges',
          type: 'textarea',
          label: 'Merge answers (one per line: variant = Name)',
          admin: {
            condition: (_d, s) => s?.type === 'open',
            description: 'e.g. "Kagere = Meddie Kagere" counts both as Meddie Kagere.',
          },
        },
      ],
    },

    {
      name: 'loginRequired',
      type: 'checkbox',
      defaultValue: true,
      label: 'Voters must log in with a verified email',
      admin: {
        description: 'Untick to let anyone vote (easier to game: it relies on a browser cookie).',
      },
    },
    {
      name: 'resultsVisibility',
      type: 'select',
      defaultValue: 'after-vote',
      options: [
        { label: 'Show results after the voter has voted', value: 'after-vote' },
        { label: 'Show results to everyone, always', value: 'always' },
        { label: 'Show results only after the poll closes', value: 'after-close' },
      ],
    },
    {
      name: 'opensAt',
      type: 'date',
      admin: {
        date: { pickerAppearance: 'dayAndTime' },
        description: 'Optional. Leave empty to open at once.',
      },
    },
    {
      name: 'closesAt',
      type: 'date',
      admin: {
        date: { pickerAppearance: 'dayAndTime' },
        description: 'Optional. The poll closes by itself at this time.',
      },
    },
    {
      name: 'organisation',
      type: 'relationship',
      relationTo: 'quiz-orgs',
      admin: { position: 'sidebar' },
    },
    { name: 'owner', type: 'relationship', relationTo: 'users', admin: { position: 'sidebar' } },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'draft',
      index: true,
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Pending review', value: 'pending' },
        { label: 'Live', value: 'live' },
        { label: 'Closed', value: 'closed' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'ballots',
      type: 'number',
      defaultValue: 0,
      admin: { position: 'sidebar', readOnly: true, description: 'Number of voters.' },
    },

    {
      type: 'collapsible',
      label: 'Paid promotion (editors only)',
      admin: {
        initCollapsed: false,
        description: 'Set after payment is received. It ends on its own at the date.',
      },
      fields: [
        {
          name: 'pinnedUntil',
          type: 'date',
          label: 'Pinned to the top of /polls until',
          access: editorOnly,
          admin: { date: { pickerAppearance: 'dayAndTime' } },
        },
        {
          name: 'paymentNote',
          type: 'text',
          label: 'Payment note (private)',
          access: {
            read: ({ req }: any) => isStaff(req.user),
            create: ({ req }: any) => isEditorOrAdmin(req.user),
            update: ({ req }: any) => isEditorOrAdmin(req.user),
          },
          admin: { description: 'e.g. M-Pesa code and amount. Never shown publicly.' },
        },
      ],
    },
  ],
}
