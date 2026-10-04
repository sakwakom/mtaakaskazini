/**
 * PageViews.ts
 * One record per page view, written by the /hit endpoint. Holds the path, article
 * details, traffic source, device class, how far the reader scrolled and how long they
 * stayed. No IP address and no cookie ID is stored. Records can only be created by the
 * server; editors can read them and admins can delete them.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'

export const PageViews: CollectionConfig = {
  slug: 'page-views',
  labels: { singular: 'Page view', plural: 'Page views' },
  admin: {
    useAsTitle: 'path',
    defaultColumns: ['path', 'title', 'source', 'device', 'maxScroll', 'seconds', 'createdAt'],
    group: 'Data',
    description: 'Written automatically. Use the dashboard at /stats to read it.',
  },
  access: {
    read: ({ req }) => isEditorOrAdmin(req.user),
    create: () => false,
    update: () => false,
    delete: ({ req }) => req.user?.role === 'admin',
  },
  fields: [
    { name: 'pvid', type: 'text', required: true, unique: true, index: true },
    { name: 'session', type: 'text', required: true, index: true },
    { name: 'path', type: 'text', required: true, index: true },
    { name: 'title', type: 'text' },
    { name: 'articleId', type: 'number', index: true },
    { name: 'category', type: 'text' },
    { name: 'type', type: 'text' },
    {
      name: 'source',
      type: 'text',
      admin: { description: 'utm_source or referring site. Empty means direct.' },
    },
    {
      name: 'device',
      type: 'select',
      options: [
        { label: 'Mobile', value: 'mobile' },
        { label: 'Tablet', value: 'tablet' },
        { label: 'Desktop', value: 'desktop' },
      ],
    },
    { name: 'maxScroll', type: 'number', defaultValue: 0, label: 'Deepest scroll (%)' },
    { name: 'seconds', type: 'number', defaultValue: 0, label: 'Time on page (seconds)' },
  ],
}
