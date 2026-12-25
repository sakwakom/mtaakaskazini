/**
 * Visuals.ts
 * The "Visuals" collection: one record per interactive piece of data storytelling.
 * Kinds: chart (paste CSV), map (list of places), timeline (list of events) and
 * embed (an address from an allowed site such as Datawrapper). Attach visuals to any
 * article using the article's "Data visuals" field.
 */
import { revalidatePath } from 'next/cache'
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { allowedHosts, isAllowedEmbed } from '../lib/embeds'
import { parseChartData, type ChartKind } from '../lib/visualData'
import {
  CHART_SLOT_POSITIONS,
  CHART_TARGET_PAGES,
  getTargetPagePath,
  isValidCustomChartPath,
} from '../lib/matrixCharts'

type Sibling = { siblingData: Record<string, unknown> }

export const Visuals: CollectionConfig = {
  slug: 'visuals',
  labels: { singular: 'Visual', plural: 'Visuals' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'kind', 'chartType', 'updatedAt'],
    group: 'Data',
    description:
      'Charts, maps, timelines and embeds. Attach them to articles from the article editor.',
  },
  access: {
    read: () => true,
    create: ({ req }) => isStaff(req.user),
    update: ({ req }) => isStaff(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    afterChange: [
      ({ doc }) => {
        try {
          if (doc?.targetPage) {
            revalidatePath(getTargetPagePath(String(doc.targetPage), doc.customPath as string | null))
          }
          revalidatePath('/data-trove')
        } catch {
          // Outside Next.js request context
        }
        return doc
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', required: true },

    {
      name: 'pastCategory',
      type: 'relationship',
      relationTo: 'past-categories',
      label: 'Show in "From Our Past" under',
      admin: {
        position: 'sidebar',
        description:
          'Leave empty for a normal visual. Pick a category to list this chart on the From Our Past page.',
      },
    },
    {
      name: 'isPublished',
      type: 'checkbox',
      defaultValue: false,
      label: 'Published on frontend page',
      admin: {
        position: 'sidebar',
        description: 'Turn off to immediately hide this pushed chart without deleting it.',
      },
    },
    {
      name: 'targetPage',
      type: 'select',
      label: 'Frontend target page',
      options: CHART_TARGET_PAGES.map((p) => ({ label: p.label, value: p.value })),
      admin: {
        position: 'sidebar',
        description: 'Pick where this pushed visual should appear.',
      },
    },
    {
      name: 'customPath',
      type: 'text',
      label: 'Custom path',
      admin: {
        position: 'sidebar',
        condition: (d) => d?.targetPage === 'custom',
        description: 'Public site path starting with /, e.g. /sports/football',
      },
      validate: (v: unknown, { siblingData }: Sibling) => {
        if (siblingData?.targetPage !== 'custom') return true
        return isValidCustomChartPath(String(v ?? '')) || 'Enter a valid public site path starting with /.'
      },
    },
    {
      name: 'slotPosition',
      type: 'select',
      defaultValue: 'middle',
      label: 'Page slot',
      options: CHART_SLOT_POSITIONS.map((s) => ({ label: s.label, value: s.value })),
      admin: { position: 'sidebar' },
    },
    {
      name: 'sortOrder',
      type: 'number',
      defaultValue: 0,
      label: 'Sort order',
      admin: {
        position: 'sidebar',
        description: 'Lower numbers display first in the same slot.',
      },
    },
    {
      name: 'dataMode',
      type: 'select',
      defaultValue: 'snapshot',
      label: 'Data mode',
      options: [
        { label: 'Snapshot (fixed CSV)', value: 'snapshot' },
        { label: 'Live (auto-reaggregated from DB)', value: 'live' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'sourceEntity',
      type: 'text',
      label: 'Source Matrix entity',
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'liveQueryConfig',
      type: 'json',
      label: 'Live query configuration',
      admin: {
        condition: (d) => d?.dataMode === 'live',
        description: 'Stores the Matrix entity, grouping field, filters, and sort used for live aggregation.',
      },
    },
    {
      name: 'kind',
      type: 'select',
      required: true,
      defaultValue: 'chart',
      options: [
        { label: 'Chart (paste CSV data)', value: 'chart' },
        { label: 'Map (places on a map)', value: 'map' },
        { label: 'Timeline (events in order)', value: 'timeline' },
        { label: 'Embed (Datawrapper, Flourish, Tableau, YouTube...)', value: 'embed' },
      ],
    },

    // ── Chart ──
    {
      name: 'chartType',
      type: 'select',
      defaultValue: 'line',
      admin: { condition: (d) => d?.kind === 'chart' },
      options: [
        { label: 'Line', value: 'line' },
        { label: 'Bar', value: 'bar' },
        { label: 'Pie', value: 'pie' },
        { label: 'Doughnut', value: 'doughnut' },
        { label: 'Scatter (x and y numbers)', value: 'scatter' },
      ],
    },
    {
      name: 'chartData',
      type: 'textarea',
      label: 'Data (CSV)',
      admin: {
        rows: 10,
        condition: (d) => d?.kind === 'chart',
        description:
          'First row = headings. Line/bar/pie: first column is the label, other columns are series (e.g. "Month,Goals,Assists"). Pie uses the first series only. Scatter: "x,y,label". Paste straight from Excel or Sheets saved as CSV.',
      },
      validate: (v: unknown, { siblingData }: Sibling) => {
        if (siblingData?.kind !== 'chart') return true
        const r = parseChartData((siblingData.chartType as ChartKind) || 'line', String(v ?? ''))
        return r.ok ? true : r.error
      },
    },
    {
      name: 'xLabel',
      type: 'text',
      label: 'Horizontal axis label',
      admin: { condition: (d) => d?.kind === 'chart' },
    },
    {
      name: 'yLabel',
      type: 'text',
      label: 'Vertical axis label',
      admin: { condition: (d) => d?.kind === 'chart' },
    },

    // ── Map ──
    {
      name: 'valueLabel',
      type: 'text',
      label: 'What the value means',
      admin: {
        condition: (d) => d?.kind === 'map',
        description: 'e.g. "Fans" or "Matches". Circle size follows the value.',
      },
    },
    {
      name: 'points',
      type: 'array',
      label: 'Places',
      admin: {
        condition: (d) => d?.kind === 'map',
        description: 'Right-click a spot in Google Maps to copy its latitude and longitude.',
      },
      fields: [
        { name: 'label', type: 'text', required: true },
        { name: 'lat', type: 'number', required: true, min: -90, max: 90, label: 'Latitude' },
        { name: 'lng', type: 'number', required: true, min: -180, max: 180, label: 'Longitude' },
        { name: 'value', type: 'number' },
        { name: 'description', type: 'textarea' },
      ],
    },

    // ── Timeline ──
    {
      name: 'timeline',
      type: 'array',
      label: 'Events',
      admin: {
        condition: (d) => d?.kind === 'timeline',
        description: 'Shown in the order entered. Drag to reorder.',
      },
      fields: [
        {
          name: 'date',
          type: 'text',
          required: true,
          admin: { description: 'Free text, e.g. "12 Oct 2026" or "1963"' },
        },
        { name: 'title', type: 'text', required: true },
        { name: 'body', type: 'textarea' },
        { name: 'image', type: 'upload', relationTo: 'media' },
      ],
    },

    // ── Embed ──
    {
      name: 'embedUrl',
      type: 'text',
      label: 'Embed address (https)',
      admin: {
        condition: (d) => d?.kind === 'embed',
        description: `Paste only the address inside src="..." of the embed code. Allowed sites: ${allowedHosts().join(', ')}`,
      },
      validate: (v: unknown, { siblingData }: Sibling) => {
        if (siblingData?.kind !== 'embed') return true
        return (
          isAllowedEmbed(String(v ?? '')) ||
          'This address is not on the allowed list, or is not https.'
        )
      },
    },
    {
      name: 'embedHeight',
      type: 'number',
      defaultValue: 450,
      min: 200,
      max: 1200,
      admin: { condition: (d) => d?.kind === 'embed' },
    },

    // ── Common ──
    {
      name: 'altText',
      type: 'textarea',
      label: 'Description for screen readers',
      admin: { description: 'One or two sentences describing what the visual shows.' },
    },
    { name: 'caption', type: 'text' },
    {
      name: 'source',
      type: 'text',
      label: 'Data source',
      admin: { description: 'e.g. "Club reports, FKF". Shown under the visual.' },
    },
    { name: 'sourceUrl', type: 'text', label: 'Source link (optional)' },
  ],
}
