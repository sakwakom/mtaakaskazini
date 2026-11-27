import type { CollectionConfig } from 'payload'
import { isAdmin, isEditorOrAdmin } from '../access/roles'

export const OutboxEvents: CollectionConfig = {
  slug: 'outbox-events',
  labels: { singular: 'Outbox Event', plural: 'Outbox Events' },
  admin: {
    useAsTitle: 'eventType',
    defaultColumns: ['eventType', 'topic', 'aggregateId', 'status', 'attempts'],
    group: 'Data Engine',
  },
  access: {
    read: ({ req }) => isEditorOrAdmin(req.user),
    create: ({ req }) => isEditorOrAdmin(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isAdmin(req.user),
  },
  fields: [
    { name: 'idempotencyKey', type: 'text', required: true, unique: true, index: true },
    { name: 'eventType', type: 'text', required: true, index: true },
    { name: 'topic', type: 'text', required: true, index: true },
    { name: 'aggregateId', type: 'text', required: true, index: true },
    { name: 'payload', type: 'json', required: true },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      index: true,
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Dispatched', value: 'dispatched' },
        { label: 'Failed', value: 'failed' },
      ],
    },
    { name: 'attempts', type: 'number', min: 0, defaultValue: 0 },
    { name: 'nextAttemptAt', type: 'date' },
    { name: 'dispatchedAt', type: 'date' },
    { name: 'lastError', type: 'text' },
  ],
}
