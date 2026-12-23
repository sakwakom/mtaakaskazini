import { APIError, type CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'

/**
 * ClubObligations
 * Strictly append-only, 0%-fee internal club dues bookkeeping (integer minor units).
 * No fundraising, no tokens, no third-party escrow custody.
 */
export const ClubObligations: CollectionConfig = {
  slug: 'club-obligations',
  labels: { singular: 'Club Obligation Entry', plural: 'Club Obligations Ledger' },
  admin: {
    useAsTitle: 'idempotencyKey',
    defaultColumns: ['obligationId', 'team', 'memberKey', 'entryType', 'amountMinor', 'currency', 'recordedAt'],
    group: 'Business',
    description:
      'Internal append-only club dues ledger in exact integer minor units (e.g. KES cents). Soft badge only — never blocks match lineups.',
  },
  access: {
    read: ({ req }) => isStaff(req.user) || isEditorOrAdmin(req.user),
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
          throw new APIError('ClubObligations ledger is strictly append-only.', 400)
        }
        if (data && (!Number.isInteger(data.amountMinor) || data.amountMinor === 0)) {
          throw new APIError('amountMinor must be a non-zero exact integer in minor units.', 400)
        }
        return data
      },
    ],
    beforeDelete: [
      () => {
        throw new APIError('ClubObligations ledger rows cannot be deleted.', 403)
      },
    ],
  },
  fields: [
    { name: 'idempotencyKey', type: 'text', required: true, unique: true, index: true },
    { name: 'obligationId', type: 'text', required: true, index: true },
    { name: 'team', type: 'relationship', relationTo: 'teams', required: true, index: true },
    { name: 'memberKey', type: 'text', required: true, index: true },
    {
      name: 'entryType',
      type: 'select',
      required: true,
      index: true,
      options: [
        { label: 'Dues Assessed', value: 'dues_assessed' },
        { label: 'Payment Recorded', value: 'payment_recorded' },
        { label: 'Waiver Granted', value: 'waiver_granted' },
        { label: 'Reversal', value: 'reversal' },
      ],
    },
    { name: 'amountMinor', type: 'number', required: true },
    { name: 'currency', type: 'text', required: true, defaultValue: 'KES', maxLength: 3 },
    { name: 'reversesKey', type: 'text', index: true },
    { name: 'note', type: 'text' },
    { name: 'actor', type: 'relationship', relationTo: 'users', index: true },
    { name: 'recordedAt', type: 'date', required: true, index: true },
  ],
}
