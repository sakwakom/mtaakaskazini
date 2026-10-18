/**
 * JerseyBrands.ts
 * Kit makers (AZ Sports, Mafro Sports...), used to filter the Jerseys page. Editors manage them.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'
import { safeHttp } from '../lib/events'

export const JerseyBrands: CollectionConfig = {
  slug: 'jersey-brands',
  labels: { singular: 'Jersey brand', plural: 'Jersey brands' },
  admin: { useAsTitle: 'name', group: 'Sports' },
  access: {
    read: () => true,
    create: ({ req }) => isEditorOrAdmin(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  fields: [
    { name: 'name', type: 'text', required: true, unique: true },
    {
      name: 'website',
      type: 'text',
      validate: (v: unknown) =>
        !String(v ?? '').trim() || safeHttp(v) ? true : 'Use a full link starting with https://',
    },
  ],
}
