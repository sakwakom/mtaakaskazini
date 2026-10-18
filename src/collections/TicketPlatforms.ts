/**
 * TicketPlatforms.ts
 * Online platforms tickets are sold on (name and website). Gate reports point to one so platform
 * usage can be counted, even when clubs switch platforms. Staff can add one on the spot from the
 * gate report form; editors manage and delete them.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { safeHttp } from '../lib/events'

export const TicketPlatforms: CollectionConfig = {
  slug: 'ticket-platforms',
  labels: { singular: 'Ticket platform', plural: 'Ticket platforms' },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'website', 'active'], group: 'Scores' },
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
      validate: (v: unknown) =>
        !String(v ?? '').trim() || safeHttp(v) ? true : 'Use a full link starting with https://',
    },
    { name: 'active', type: 'checkbox', defaultValue: true },
  ],
}
