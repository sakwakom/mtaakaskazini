/**
 * StreamPlatforms.ts
 * Platforms a match is streamed on (name and website), e.g. YouTube, Showmax, SuperSport. A match
 * points to one so platform use can be counted. Staff can add a new one on the spot from the match
 * form with Create new; editors manage and delete them.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { safeHttp } from '../lib/events'

export const StreamPlatforms: CollectionConfig = {
  slug: 'stream-platforms',
  labels: { singular: 'Stream platform', plural: 'Stream platforms' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'website', 'active'],
    group: 'Scores',
    description: 'Where matches are streamed live. Add one here, or from a match with Create new.',
  },
  access: {
    read: () => true,
    create: ({ req }) => isStaff(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  fields: [
    { name: 'name', type: 'text', required: true, unique: true },
    {
      name: 'website',
      type: 'text',
      label: 'Website or channel link',
      validate: (v: unknown) =>
        !String(v ?? '').trim() || safeHttp(v) ? true : 'Use a full link starting with https://',
    },
    { name: 'active', type: 'checkbox', defaultValue: true },
  ],
}
