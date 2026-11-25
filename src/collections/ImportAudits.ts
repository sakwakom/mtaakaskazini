import type { CollectionConfig } from 'payload'
import { isStaff } from '../access/roles'

export const ImportAudits: CollectionConfig = {
  slug: 'import-audits',
  labels: { singular: 'Import audit', plural: 'Import audits' },
  admin: {
    useAsTitle: 'idempotencyKey',
    defaultColumns: ['sequenceNumber', 'match', 'team', 'side', 'actor', 'createdAt'],
    group: 'Scores',
    description: 'Append-only, immutable ledger of lineup and fixture imports.',
  },
  access: {
    read: ({ req }) => isStaff(req.user),
    create: ({ req }) => isStaff(req.user),
    // Append-only ledger rule: historical records cannot be edited or deleted
    update: () => false,
    delete: () => false,
  },
  fields: [
    { name: 'sequenceNumber', type: 'number', required: true, unique: true, index: true },
    { name: 'idempotencyKey', type: 'text', required: true, unique: true, index: true },
    { name: 'payloadHash', type: 'text', required: true, index: true },
    { name: 'actor', type: 'relationship', relationTo: 'users', required: true },
    { name: 'match', type: 'relationship', relationTo: 'matches', required: true, index: true },
    { name: 'team', type: 'relationship', relationTo: 'teams', required: true, index: true },
    { name: 'side', type: 'select', required: true, options: ['home', 'away'] },
    { name: 'lineup', type: 'relationship', relationTo: 'lineups' },
    { name: 'rawInput', type: 'textarea', required: true },
    { name: 'previousLineupSnapshot', type: 'json' },
    { name: 'ledger', type: 'json', required: true },
  ],
}
