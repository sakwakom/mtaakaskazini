/**
 * Jerseys.ts
 * Kit designs for the Jerseys page under Sports: club, kit, season, photo, brand, prices (replica,
 * fan jersey, kids; leave a price empty if that version is not sold) and an optional "where to buy"
 * link. A jersey is listed as a replica, fan or kids jersey according to which prices are filled in.
 * The public sees active jerseys; editors manage them.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'
import { safeHttp } from '../lib/events'

const PRICES = ['replicaPrice', 'fanPrice', 'kidsPrice']

export const Jerseys: CollectionConfig = {
  slug: 'jerseys',
  labels: { singular: 'Jersey', plural: 'Jerseys' },
  admin: {
    useAsTitle: 'club',
    defaultColumns: ['club', 'kit', 'season', 'brand', 'active'],
    group: 'Sports',
  },
  access: {
    read: ({ req }) => (isEditorOrAdmin(req.user) ? true : { active: { not_equals: false } }),
    create: ({ req }) => isEditorOrAdmin(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  fields: [
    { name: 'club', type: 'text', required: true, index: true },
    {
      name: 'kit',
      type: 'select',
      options: [
        { label: 'Home', value: 'Home' },
        { label: 'Away', value: 'Away' },
        { label: 'Third', value: 'Third' },
        { label: 'Goalkeeper', value: 'Goalkeeper' },
      ],
    },
    { name: 'season', type: 'text', admin: { description: 'e.g. 2026/27' } },
    { name: 'image', type: 'upload', relationTo: 'media', required: true, label: 'Jersey photo' },
    {
      name: 'brand',
      type: 'relationship',
      relationTo: 'jersey-brands',
      required: true,
      index: true,
    },
    {
      name: 'replicaPrice',
      type: 'number',
      min: 0,
      label: 'Replica price (KES)',
      validate: (_v: unknown, { siblingData }: { siblingData: Record<string, any> }) =>
        PRICES.some((k) => siblingData?.[k] != null) ? true : 'Add at least one price.',
    },
    { name: 'fanPrice', type: 'number', min: 0, label: 'Fan jersey price (KES)' },
    { name: 'kidsPrice', type: 'number', min: 0, label: 'Kids price (KES)' },
    {
      name: 'buyUrl',
      type: 'text',
      label: 'Where to buy (optional link)',
      validate: (v: unknown) =>
        !String(v ?? '').trim() || safeHttp(v) ? true : 'Use a full link starting with https://',
    },
    { name: 'active', type: 'checkbox', defaultValue: true },
  ],
}
