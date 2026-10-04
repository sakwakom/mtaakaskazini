/**
 * AnalyticsSettings.ts
 * Admin settings for analytics. Admins can switch the built-in tracking on or off,
 * exclude staff visits, set how long data is kept, and add the IDs for Google Analytics 4,
 * Plausible, Microsoft Clarity and Meta Pixel. Only admins can change it.
 */
import type { GlobalConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'
import { CLARITY_RE, DOMAIN_RE, GA4_RE, META_RE } from '../lib/analytics'

export const AnalyticsSettings: GlobalConfig = {
  slug: 'analytics-settings',
  label: 'Analytics settings',
  admin: {
    group: 'Data',
    description:
      'The dashboard is on the website at /stats (log in on the site as an editor or admin).',
  },
  access: {
    read: ({ req }) => isEditorOrAdmin(req.user),
    update: ({ req }) => req.user?.role === 'admin',
  },
  fields: [
    {
      type: 'collapsible',
      label: 'Built-in analytics (no cookies, data stays in your database)',
      admin: { initCollapsed: false },
      fields: [
        {
          name: 'firstPartyEnabled',
          type: 'checkbox',
          defaultValue: true,
          label: 'Track page views, scroll depth and time on page',
        },
        {
          name: 'excludeStaff',
          type: 'checkbox',
          defaultValue: true,
          label: 'Do not count visits by logged-in staff (authors, editors, admins)',
        },
        {
          name: 'retentionDays',
          type: 'number',
          defaultValue: 180,
          min: 30,
          label: 'Keep data for (days)',
          admin: {
            description: 'Older records are deleted by the cleanup job (/cron/analytics-cleanup).',
          },
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Third-party tools (load only after the reader accepts)',
      admin: { initCollapsed: false },
      fields: [
        {
          name: 'requireConsent',
          type: 'checkbox',
          defaultValue: true,
          label: 'Ask readers for consent before loading these tools',
          admin: {
            description:
              'Recommended. Switching this off loads every tool below for every visitor without asking, including Meta Pixel, which shares visitor data with Meta.',
          },
        },
        {
          name: 'ga4Id',
          type: 'text',
          label: 'Google Analytics 4 measurement ID',
          admin: {
            description: 'Looks like G-XXXXXXXXXX. Found in Google Analytics: Admin, Data streams.',
          },
          validate: (v: unknown) =>
            !v || GA4_RE.test(String(v).trim()) ? true : 'Use the format G-XXXXXXXXXX.',
        },
        {
          name: 'plausibleDomain',
          type: 'text',
          label: 'Plausible site domain',
          admin: { description: 'e.g. mtaakaskazini.com (the domain you added in Plausible).' },
          validate: (v: unknown) =>
            !v || DOMAIN_RE.test(String(v).trim()) ? true : 'Enter a domain such as example.com.',
        },
        {
          name: 'clarityId',
          type: 'text',
          label: 'Microsoft Clarity project ID',
          admin: {
            description: 'Heatmaps and session recordings. Found in your Clarity project settings.',
          },
          validate: (v: unknown) =>
            !v || CLARITY_RE.test(String(v).trim())
              ? true
              : 'Letters and numbers only, 6 to 16 characters.',
        },
        {
          name: 'metaPixelId',
          type: 'text',
          label: 'Meta Pixel ID',
          admin: {
            description:
              'Numbers only (15 to 16 digits). Found in Meta Events Manager, under Data sources. Used for Facebook and Instagram ad measurement and audiences.',
          },
          validate: (v: unknown) =>
            !v || META_RE.test(String(v).trim())
              ? true
              : 'The Pixel ID is numbers only (10 to 20 digits).',
        },
      ],
    },
  ],
}
