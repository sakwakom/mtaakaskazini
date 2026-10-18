/**
 * Stadiums.ts
 * Grounds and pitches (name, location, county, optional Google Maps link). Gate reports point to
 * a stadium so usage can be tracked across competitions and months. Staff can add one on the spot
 * from the gate report form ("Create new"); editors manage and delete them.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { isMapUrl } from '../lib/events'

export const Stadiums: CollectionConfig = {
  slug: 'stadiums',
  labels: { singular: 'Stadium', plural: 'Stadiums' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'location', 'county', 'active'],
    group: 'Scores',
  },
  access: {
    read: () => true,
    create: ({ req }) => isStaff(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      unique: true,
      admin: { description: 'e.g. Dandora Stadium' },
    },
    { name: 'location', type: 'text', required: true, admin: { description: 'Area or town' } },
    { name: 'county', type: 'text', required: true },
    {
      name: 'mapUrl',
      type: 'text',
      label: 'Google Maps link (optional)',
      validate: (v: unknown) =>
        !String(v ?? '').trim() || isMapUrl(v)
          ? true
          : 'Use a Google Maps link (https://maps.app.goo.gl/... or https://www.google.com/maps/...).',
    },
    { name: 'active', type: 'checkbox', defaultValue: true },
  ],
}
