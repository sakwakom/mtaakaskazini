/* eslint-disable @typescript-eslint/no-explicit-any */
import { APIError, type CollectionConfig, type Where } from 'payload'
import { isEditorOrAdmin } from '../access/roles'

export const CreditSeatLedger: CollectionConfig = {
  slug: 'credit-seat-ledger',
  labels: { singular: 'Credit & Seat Ledger', plural: 'Credit & Seat Ledger' },
  admin: {
    useAsTitle: 'idempotencyKey',
    defaultColumns: ['seq', 'accountKey', 'entryType', 'delta', 'balanceAfter', 'recordedAt'],
    group: 'Data Engine',
  },
  access: {
    read: ({ req }): boolean | Where => {
      if (isEditorOrAdmin(req.user)) return true
      if (!req.user) return false
      return { actor: { equals: req.user.id } }
    },
    // Strictly internal: only server-side ledger helpers with overrideAccess: true may append rows.
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  hooks: {
    beforeValidate: [
      ({ data, operation }) => {
        if (!data) return data
        if (operation === 'create' && !data.recordedAt) {
          data.recordedAt = new Date().toISOString()
        }
        return data
      },
    ],
    beforeChange: [
      ({ data, operation }) => {
        if (operation === 'update') {
          throw new APIError('CreditSeatLedger is strictly append-only.', 400)
        }
        if (data && (!Number.isInteger(data.delta) || !Number.isInteger(data.balanceAfter))) {
          throw new APIError('CreditSeatLedger delta and balanceAfter must be exact integers.', 400)
        }
        return data
      },
    ],
    beforeDelete: [
      () => {
        throw new APIError('CreditSeatLedger rows cannot be deleted.', 403)
      },
    ],
  },
  fields: [
    { name: 'seq', type: 'number', required: true, index: true },
    { name: 'idempotencyKey', type: 'text', required: true, unique: true, index: true },
    { name: 'correlationId', type: 'text', required: true, index: true },
    { name: 'accountKey', type: 'text', required: true, index: true },
    { name: 'counterpartyKey', type: 'text', required: true, index: true },
    {
      name: 'entryType',
      type: 'select',
      required: true,
      index: true,
      options: [
        { label: 'Credit Grant', value: 'credit_grant' },
        { label: 'Reserve Match', value: 'reserve_match' },
        { label: 'Commit Match', value: 'commit_match' },
        { label: 'Refund Match', value: 'refund_match' },
        { label: 'Reserve AI', value: 'reserve_ai' },
        { label: 'Commit AI', value: 'commit_ai' },
        { label: 'Refund AI', value: 'refund_ai' },
      ],
    },
    { name: 'delta', type: 'number', required: true },
    { name: 'balanceAfter', type: 'number', required: true },
    { name: 'agentCompetition', type: 'relationship', relationTo: 'agent-competitions' as any, index: true },
    { name: 'agentMatch', type: 'relationship', relationTo: 'agent-matches' as any, index: true },
    { name: 'actor', type: 'relationship', relationTo: 'users', index: true },
    { name: 'recordedAt', type: 'date', required: true },
  ],
}
