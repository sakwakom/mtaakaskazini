
import type { CollectionConfig } from 'payload'
import { randomUUID } from 'crypto'
import { isEditorOrAdmin } from '../access/roles'

export const Subscribers: CollectionConfig = {
  slug: 'subscribers',
  admin: { useAsTitle: 'email', defaultColumns: ['email', 'frequency', 'status', 'source'] },
  access: {
    read: ({ req }) => isEditorOrAdmin(req.user),
    create: ({ req }) => isEditorOrAdmin(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data && !data.token) data.token = randomUUID() // used in unsubscribe links
        return data
      },
    ],
  },
  fields: [
    { name: 'email', type: 'email', required: true, unique: true, index: true },
    {
      name: 'frequency',
      type: 'select',
      defaultValue: 'weekly',
      options: [
        { label: 'Daily digest', value: 'daily' },
        { label: 'Weekly digest', value: 'weekly' },
      ],
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'active',
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Unsubscribed', value: 'unsubscribed' },
      ],
    },
    {
      name: 'source',
      type: 'select',
      defaultValue: 'form',
      options: [
        { label: 'Newsletter form', value: 'form' },
        { label: 'Account sign-up', value: 'signup' },
        { label: 'Manual', value: 'manual' },
      ],
    },
    { name: 'token', type: 'text', unique: true, admin: { readOnly: true } },
    { name: 'unsubscribedAt', type: 'date' },
  ],
}