/**
 * ErrorLogs.ts
 * Persistent internal error & crash log collection under "System & Logs".
 * Tracks client React crashes, unhandled server API 500s, background/sync failures,
 * and QA validation rejections. Created strictly server-side via logAppError() or
 * rate-limited POST /api/logs/client-error.
 */
import type { CollectionConfig, Where } from 'payload'
import { isAdmin, isEditorOrAdmin } from '../access/roles'

export const ErrorLogs: CollectionConfig = {
  slug: 'error-logs',
  labels: { singular: 'Error log', plural: 'Error logs' },
  timestamps: true,
  admin: {
    useAsTitle: 'message',
    defaultColumns: ['severity', 'source', 'route', 'message', 'resolved', 'createdAt'],
    listSearchableFields: ['message', 'route', 'entityId', 'workspace', 'ruleCode', 'recordUuid'],
    group: 'System & Logs',
    description:
      'Client crashes, server API errors, sync worker failures, and QA rejections. Secrets, tokens, and PII are stripped before storage.',
  },
  access: {
    read: ({ req }): boolean | Where => {
      if (isAdmin(req.user)) return true
      if (isEditorOrAdmin(req.user)) {
        return { layer: { not_equals: 'auth-security' } }
      }
      return false
    },
    create: () => false,
    update: ({ req }) => isAdmin(req.user),
    delete: ({ req }) => isAdmin(req.user),
  },
  fields: [
    {
      name: 'severity',
      type: 'select',
      required: true,
      index: true,
      defaultValue: 'error',
      options: [
        { label: 'Critical', value: 'critical' },
        { label: 'Error', value: 'error' },
        { label: 'Warning', value: 'warning' },
        { label: 'Hard refusal', value: 'hard-refusal' },
        { label: 'Soft warning', value: 'soft-warning' },
        { label: 'Info', value: 'info' },
      ],
    },
    {
      name: 'source',
      type: 'select',
      required: true,
      index: true,
      defaultValue: 'server-api',
      options: [
        { label: 'Client crash', value: 'client-crash' },
        { label: 'Server API', value: 'server-api' },
        { label: 'Sync worker', value: 'sync-worker' },
      ],
    },
    {
      name: 'layer',
      type: 'select',
      index: true,
      defaultValue: 'api-error',
      options: [
        { label: 'Client crash', value: 'client-crash' },
        { label: 'API error', value: 'api-error' },
        { label: 'Validation rejection', value: 'validation-rejection' },
        { label: 'Auth & security', value: 'auth-security' },
      ],
    },
    { name: 'message', type: 'text', required: true },
    { name: 'route', type: 'text', index: true },
    { name: 'entityId', type: 'text', index: true },
    { name: 'offlineQueueSize', type: 'number' },
    { name: 'requestId', type: 'text', index: true },
    { name: 'workspace', type: 'text', index: true },
    { name: 'ruleCode', type: 'text', index: true },
    { name: 'recordUuid', type: 'text', index: true },
    { name: 'componentStack', type: 'textarea' },
    {
      name: 'stackTrace',
      type: 'textarea',
      access: { read: ({ req }) => isAdmin(req.user) },
      admin: { description: 'Server-only stack trace (visible to admins only).' },
    },
    { name: 'viewMode', type: 'text' },
    { name: 'pendingQueueSize', type: 'number' },
    { name: 'context', type: 'json' },
    { name: 'actorUserId', type: 'text', index: true },
    { name: 'ipHash', type: 'text' },
    { name: 'userAgent', type: 'text' },
    { name: 'resolved', type: 'checkbox', defaultValue: false, index: true },
    { name: 'resolvedAt', type: 'date' },
  ],
}
