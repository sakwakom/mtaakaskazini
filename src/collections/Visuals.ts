/**
 * Visuals.ts
 * The "Visuals" collection: one record per interactive piece of data storytelling.
 * Kinds: chart (paste CSV), map (list of places), timeline (list of events) and
 * embed (an address from an allowed site such as Datawrapper). Attach visuals to any
 * article using the article's "Data visuals" field.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { allowedHosts, isAllowedEmbed } from '../lib/embeds'
import { parseChartData, type ChartKind } from '../lib/visualData'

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
