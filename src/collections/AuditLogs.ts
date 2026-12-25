/**
 * AuditLogs.ts
 * Append-only audit trail for critical business mutations, validation/sync rejections,
 * governance approvals, and authentication/role/security changes.
 * Written strictly server-side via logAuditEvent() using Local API overrideAccess: true.
 */
import type { CollectionConfig } from 'payload'
import { isAdmin, isEditorOrAdmin } from '../access/roles'

export const AuditLogs: CollectionConfig = {
  slug: 'audit-logs',
  labels: { singular: 'Audit log', plural: 'Audit logs' },
  timestamps: true,
  admin: {
    useAsTitle: 'summary',
    defaultColumns: ['category', 'action', 'summary', 'entityId', 'actorEmail', 'createdAt'],
    listSearchableFields: ['summary', 'action', 'entityId', 'entityUuid', 'ruleCode', 'actorEmail'],
    group: 'System & Logs',
    description:
      'Immutable audit log of mutations, validation rejections, governance decisions, and security/role updates.',
  },
  access: {
    read: ({ req }) => isEditorOrAdmin(req.user),
    create: () => false,
    update: () => false,
    delete: ({ req }) => isAdmin(req.user),
  },
  fields: [
    {
      name: 'category',
      type: 'select',
      required: true,
      index: true,
      options: [
        { label: 'Mutation', value: 'mutation' },
        { label: 'Validation rejection', value: 'validation-rejection' },
        { label: 'Governance', value: 'governance' },
        { label: 'Auth & security', value: 'auth-security' },
      ],
    },
    { name: 'action', type: 'text', required: true, index: true },
    { name: 'summary', type: 'text', required: true },
    { name: 'entityId', type: 'text', index: true },
    { name: 'entityUuid', type: 'text', index: true },
    { name: 'ruleCode', type: 'text', index: true },
    { name: 'actorUser', type: 'relationship', relationTo: 'users' },
    { name: 'actorEmail', type: 'text', index: true },
    { name: 'beforeSnapshot', type: 'json' },
    { name: 'afterSnapshot', type: 'json' },
  ],
}
