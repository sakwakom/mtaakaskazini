/**
 * ScoutingTierPermissions.ts
 * Admin-configurable global controlling dynamic feature access for Free, Pro, and Enterprise
 * Player Scouts and Player Agents inside the Lab Visuals Builder.
 * Managed in Payload Admin (/Kaskazini -> Data Engine -> Scouting Tier Permissions).
 */
import type { GlobalConfig } from 'payload'
import { isAdmin } from '../access/roles'
import { DEFAULT_SCOUTING_TIER_MATRIX, type ScoutingTierKey } from '../lib/dataEngine/scoutingPermissions'

function buildTierFields(tier: ScoutingTierKey) {
  const defaults = DEFAULT_SCOUTING_TIER_MATRIX[tier]
  return [
    {
      name: 'accessAdvancedMetrics',
      type: 'checkbox' as const,
      defaultValue: defaults.accessAdvancedMetrics,
      label: 'Access advanced metrics',
      admin: { description: 'View percentile radars and match-adjusted visual metrics.' },
    },
    {
      name: 'sideBySideCompare',
      type: 'checkbox' as const,
      defaultValue: defaults.sideBySideCompare,
      label: 'Side-by-side player comparison',
      admin: { description: 'Compare two players on a single visual card.' },
    },
    {
      name: 'downloadCards',
      type: 'checkbox' as const,
      defaultValue: defaults.downloadCards,
      label: 'Download visual cards (PNG)',
      admin: { description: 'Allow exporting 1080×1350 PNG cards from the Lab.' },
    },
    {
      name: 'coBrandCards',
      type: 'checkbox' as const,
      defaultValue: defaults.coBrandCards,
      label: 'Co-brand exported cards',
      admin: { description: 'Add custom name, handle, HTTPS link, and logo to exported visuals.' },
    },
    {
      name: 'whiteLabelMode',
      type: 'checkbox' as const,
      defaultValue: defaults.whiteLabelMode,
      label: 'White-label mode (reduce heavy watermark)',
      admin: {
        description:
          'Removes the heavy diagonal background watermark while retaining the mandatory "Powered by Kaskazini Intel" corner attribution.',
      },
    },
    {
      name: 'exportRawStats',
      type: 'checkbox' as const,
      defaultValue: defaults.exportRawStats,
      label: 'Export raw stats (CSV / JSON)',
      admin: { description: 'Allow downloading underlying aggregated stats tables.' },
    },
    {
      name: 'requestCustomVideo',
      type: 'checkbox' as const,
      defaultValue: defaults.requestCustomVideo,
      label: 'Request custom video tagging',
      admin: { description: 'Allow submitting priority video-analysis requests.' },
    },
    {
      name: 'monthlyExportLimit',
      type: 'number' as const,
      defaultValue: defaults.monthlyExportLimit,
      min: 0,
      label: 'Monthly export limit (0 = unlimited)',
      admin: { description: 'Soft/enforced monthly PNG/data export cap. Set to 0 for unlimited.' },
    },
  ]
}

export const ScoutingTierPermissions: GlobalConfig = {
  slug: 'scouting-tier-permissions',
  label: 'Scouting Tier Permissions',
  admin: {
    group: 'Data Engine',
    description:
      'Toggle commercial features per scouting tier live without redeploying. Paid tiers never bypass underage player safeguarding.',
  },
  access: {
    read: ({ req }) => Boolean(req.user),
    update: ({ req }) => isAdmin(req.user),
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          name: 'free',
          label: 'Free Tier',
          fields: buildTierFields('free'),
        },
        {
          name: 'pro',
          label: 'Pro Tier',
          fields: buildTierFields('pro'),
        },
        {
          name: 'enterprise',
          label: 'Enterprise Tier',
          fields: buildTierFields('enterprise'),
        },
      ],
    },
  ],
}
