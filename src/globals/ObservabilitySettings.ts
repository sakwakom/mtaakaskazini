/**
 * ObservabilitySettings.ts
 * Admin-configurable global for multi-recipient error/outage email alerting and anti-spam
 * cooldown throttling. Managed in Payload Admin (/Kaskazini -> System & Logs -> Observability Settings).
 */
import type { GlobalConfig } from 'payload'
import { isAdmin } from '../access/roles'

export const ObservabilitySettings: GlobalConfig = {
  slug: 'observability-settings',
  label: 'Observability Settings',
  admin: {
    group: 'System & Logs',
    description:
      'Configure who receives error and outage email alerts, minimum severity per recipient, and anti-spam cooldown minutes. Falls back to ADMIN_ALERT_EMAILS env var when empty.',
  },
  access: {
    read: ({ req }) => isAdmin(req.user),
    update: ({ req }) => isAdmin(req.user),
  },
  fields: [
    {
      name: 'emailAlertsEnabled',
      type: 'checkbox',
      defaultValue: true,
      label: 'Enable email alerts',
      admin: {
        description: 'Master toggle to mute outbound alert emails during planned maintenance.',
      },
    },
    {
      name: 'cooldownMinutes',
      type: 'number',
      defaultValue: 15,
      min: 1,
      max: 1440,
      label: 'Alert cooldown (minutes)',
      admin: {
        description:
          'Minimum minutes between duplicate email alerts for the same source, route, and error message.',
      },
    },
    {
      name: 'alertRecipients',
      type: 'array',
      label: 'Alert Recipient Emails',
      labels: { singular: 'Recipient', plural: 'Recipients' },
      admin: {
        description:
          'Add multiple admins or leads. Pause any recipient temporarily using their Active toggle.',
      },
      fields: [
        {
          name: 'email',
          type: 'email',
          required: true,
        },
        {
          name: 'name',
          type: 'text',
          label: 'Name / Role (optional)',
          admin: { description: 'e.g. Lead Engineer, Data QA Lead' },
        },
        {
          name: 'minSeverity',
          type: 'select',
          required: true,
          defaultValue: 'error',
          label: 'Minimum severity',
          options: [
            { label: 'Critical only', value: 'critical' },
            { label: 'Error & Critical', value: 'error' },
            { label: 'Warning, Error & Critical', value: 'warning' },
          ],
        },
        {
          name: 'active',
          type: 'checkbox',
          defaultValue: true,
          label: 'Active',
        },
      ],
    },
  ],
}
