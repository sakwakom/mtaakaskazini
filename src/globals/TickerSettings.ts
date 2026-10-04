/**
 * TickerSettings.ts
 * Admin settings for the scrolling ticker bar under the header (Admin > Data > Ticker).
 * Editors and admins can switch it on or off, choose its colour (brand green #002D04 by
 * default) and speed, allow readers to close it, and list the items (breaking news,
 * offers, stories, notices) with links and optional start and end times. An item can point
 * to an article or to any web address.
 */
import type { GlobalConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'

export const TickerSettings: GlobalConfig = {
  slug: 'ticker-settings',
  label: 'Ticker',
  admin: {
    group: 'Data',
    description:
      'The scrolling bar under the header. It is hidden automatically when it is off or has no live items.',
  },
  access: {
    read: () => true,
    update: ({ req }) => isEditorOrAdmin(req.user),
  },
  fields: [
    { name: 'enabled', type: 'checkbox', defaultValue: false, label: 'Show the ticker' },
    {
      name: 'style',
      type: 'select',
      defaultValue: 'brand',
      options: [
        { label: 'Brand green (#002D04)', value: 'brand' },
        { label: 'Red (breaking news)', value: 'red' },
        { label: 'Orange', value: 'orange' },
        { label: 'Black', value: 'black' },
        { label: 'Blue', value: 'blue' },
      ],
    },
    {
      name: 'speed',
      type: 'select',
      defaultValue: 'normal',
      options: [
        { label: 'Slow', value: 'slow' },
        { label: 'Normal', value: 'normal' },
        { label: 'Fast', value: 'fast' },
      ],
    },
    {
      name: 'dismissible',
      type: 'checkbox',
      defaultValue: true,
      label: 'Let readers close it (X button)',
    },
    {
      name: 'items',
      type: 'array',
      label: 'Items',
      maxRows: 12,
      admin: { description: 'Shown in this order, scrolling right to left. Drag to reorder.' },
      fields: [
        { name: 'active', type: 'checkbox', defaultValue: true, label: 'On' },
        {
          name: 'kind',
          type: 'select',
          required: true,
          defaultValue: 'breaking',
          options: [
            { label: 'Breaking news', value: 'breaking' },
            { label: 'Offer', value: 'offer' },
            { label: 'Story', value: 'story' },
            { label: 'Notice', value: 'notice' },
          ],
        },
        {
          name: 'article',
          type: 'relationship',
          relationTo: 'articles',
          label: 'Link to an article (optional)',
          admin: {
            description:
              'Fills in the headline and link for you. Only published articles are shown.',
          },
        },
        {
          name: 'text',
          type: 'text',
          maxLength: 160,
          label: 'Text',
          admin: { description: 'Leave empty to use the article headline.' },
          validate: (v: unknown, { siblingData }: { siblingData: Record<string, unknown> }) =>
            String(v ?? '').trim() || siblingData?.article
              ? true
              : 'Enter text, or pick an article.',
        },
        {
          name: 'url',
          type: 'text',
          label: 'Link address (optional)',
          admin: {
            description:
              'A full https:// address, or a page on this site such as /data. Ignored if an article is picked.',
          },
          validate: (v: unknown) => {
            const s = String(v ?? '').trim()
            return !s || /^https?:\/\//i.test(s) || (s.startsWith('/') && !s.startsWith('//'))
              ? true
              : 'Use a full https:// address, or a path starting with a single /.'
          },
        },
        {
          name: 'startsAt',
          type: 'date',
          label: 'Show from (optional)',
          admin: { date: { pickerAppearance: 'dayAndTime' } },
        },
        {
          name: 'endsAt',
          type: 'date',
          label: 'Hide after (optional)',
          admin: { date: { pickerAppearance: 'dayAndTime' } },
        },
      ],
    },
  ],
}
