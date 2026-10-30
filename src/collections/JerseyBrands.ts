/**
 * JerseyBrands.ts
 * Kit makers (AZ Sports, Mafro Sports...), used to filter the Jerseys page. Two tabs. DETAILS: the
 * name and website. JERSEYS: a read-only list of the jerseys that brand makes (each jersey points
 * at its brand in the Jerseys collection, which stays as it is), with an add button that fills in
 * the brand. Save a new brand first, then add its jerseys. Editors manage them.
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
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Details',
          fields: [
            { name: 'name', type: 'text', required: true, unique: true },
            {
              name: 'website',
              type: 'text',
              validate: (v: unknown) =>
                !String(v ?? '').trim() || safeHttp(v)
                  ? true
                  : 'Use a full link starting with https://',
            },
          ],
        },
        {
          label: 'Jerseys',
          fields: [
            {
              name: 'jerseysList',
              type: 'join',
              collection: 'jerseys',
              on: 'brand',
              label: 'Jerseys by this brand',
              defaultLimit: 25,
              defaultSort: 'club',
              admin: {
                defaultColumns: ['club', 'kit', 'season', 'active'],
                description: 'Every jersey this brand makes. Use the add button to create one.',
              },
            },
          ],
        },
      ],
    },
  ],
}
