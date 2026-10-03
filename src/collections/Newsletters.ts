import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'
import { isEditorOrAdmin } from '../access/roles'
import { sendTest } from '../lib/newsletter'

export const Newsletters: CollectionConfig = {
  slug: 'newsletters',
  admin: {
    useAsTitle: 'subject',
    defaultColumns: ['subject', 'audience', 'status', 'scheduledFor', 'sentCount'],
  },
  access: {
    read: ({ req }) => isEditorOrAdmin(req.user),
    create: ({ req }) => isEditorOrAdmin(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeChange: [
      ({ data, req, originalDoc }) => {
        // a sent newsletter can't be re-queued by accident
        if (['sending', 'sent'].includes(originalDoc?.status) && data.status === 'scheduled') {
          throw new APIError('This newsletter was already sent. Create a new one instead.', 400)
        }
        if (data.sendTest) {
          if (!data.testEmail) throw new APIError('Enter a test email address first.', 400)
          req.context.sendTest = true
          data.sendTest = false // untick it so it never re-sends
        }
        return data
      },
    ],
    afterChange: [
      async ({ doc, req }) => {
        if (req.context.sendTest) {
          req.context.sendTest = false
          try {
            await sendTest(req.payload, doc.id, doc.testEmail)
            req.payload.logger.info(`Test newsletter sent to ${doc.testEmail}`)
          } catch (err) {
            req.payload.logger.error(`Test send failed: ${String(err)}`)
          }
        }
        return doc
      },
    ],
  },
  fields: [
    { name: 'subject', type: 'text', required: true },
    {
      name: 'preheader',
      type: 'text',
      admin: { description: 'The grey preview text next to the subject in inboxes.' },
    },
    {
      name: 'intro',
      type: 'textarea',
      admin: { description: 'A short note from the editor above the stories.' },
    },
    {
      name: 'articles',
      type: 'relationship',
      relationTo: 'articles',
      hasMany: true,
      label: 'More stories (links)',
      admin: { description: 'Other stories, shown as links under the big story. Drag to reorder.' },
    },
    {
      name: 'headerImage',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'Wide banner (about 1120x400). Leave empty to use the text wordmark.' },
    },
    {
      type: 'collapsible',
      label: 'Header sponsor (optional)',
      admin: { initCollapsed: true },
      fields: [
        { name: 'sponsorName', type: 'text' },
        { name: 'sponsorLogo', type: 'upload', relationTo: 'media' },
        { name: 'sponsorUrl', type: 'text' },
      ],
    },
    {
      name: 'bigStory',
      type: 'relationship',
      relationTo: 'articles',
      admin: { description: 'The lead story.' },
    },
    {
      type: 'collapsible',
      label: 'Image under the big story (optional, e.g. sponsor)',
      admin: { initCollapsed: true },
      fields: [
        { name: 'midBannerImage', type: 'upload', relationTo: 'media' },
        { name: 'midBannerUrl', type: 'text' },
      ],
    },
    {
      name: 'sponsoredStory',
      type: 'relationship',
      relationTo: 'articles',
      label: 'Sponsored story (our partner)',
      filterOptions: { type: { equals: 'sponsored' } },
    },
    {
      name: 'dataStory',
      type: 'relationship',
      relationTo: 'articles',
      label: 'Data story',
      filterOptions: { type: { equals: 'data-story' } },
    },
    {
      name: 'dataChartImage',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description: 'Image of the chart for the email. Falls back to the story hero image.',
      },
    },
    {
      type: 'collapsible',
      label: 'Events and jobs',
      admin: { initCollapsed: true },
      fields: [
        {
          name: 'events',
          type: 'array',
          fields: [
            { name: 'title', type: 'text', required: true },
            { name: 'date', type: 'text', admin: { description: 'e.g. "12 Oct, Nairobi"' } },
            { name: 'url', type: 'text' },
          ],
        },
        {
          name: 'jobs',
          type: 'array',
          label: 'Job openings',
          fields: [
            { name: 'title', type: 'text', required: true },
            { name: 'company', type: 'text' },
            { name: 'url', type: 'text' },
          ],
        },
      ],
    },
    {
      name: 'bottomBanners',
      type: 'array',
      label: 'Banners at the bottom',
      fields: [
        { name: 'image', type: 'upload', relationTo: 'media', required: true },
        { name: 'url', type: 'text', required: true },
        { name: 'alt', type: 'text' },
      ],
    },
    {
      name: 'audience',
      type: 'select',
      required: true,
      defaultValue: 'weekly',
      options: [
        { label: 'Everyone (active subscribers)', value: 'all' },
        { label: 'Daily subscribers only', value: 'daily' },
        { label: 'Weekly subscribers only', value: 'weekly' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'draft',
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Scheduled', value: 'scheduled' },
        { label: 'Sending', value: 'sending' },
        { label: 'Sent', value: 'sent' },
        { label: 'Failed', value: 'failed' },
      ],
      admin: { position: 'sidebar', description: 'Set to Scheduled and pick a time to queue it.' },
    },
    {
      name: 'scheduledFor',
      type: 'date',
      admin: { position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } },
      validate: (value: unknown, { siblingData }: { siblingData: Record<string, unknown> }) => {
        if (siblingData?.status === 'scheduled' && !value)
          return 'Pick a send time for a scheduled newsletter.'
        return true
      },
    },
    {
      type: 'collapsible',
      label: 'Send a test',
      admin: { initCollapsed: false },
      fields: [
        { name: 'testEmail', type: 'email' },
        {
          name: 'sendTest',
          type: 'checkbox',
          label: 'Send a test to this address when I save',
          defaultValue: false,
        },
      ],
    },
    { name: 'sentAt', type: 'date', admin: { position: 'sidebar', readOnly: true } },
    { name: 'sentCount', type: 'number', admin: { position: 'sidebar', readOnly: true } },
    { name: 'failedCount', type: 'number', admin: { position: 'sidebar', readOnly: true } },
  ],
}
