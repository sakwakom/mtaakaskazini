/**
 * articleBlocks.ts
 * The blocks writers can insert inside the article text (type "/" in the editor):
 *  - Media embed: paste a link (YouTube, X, Instagram, TikTok, Spotify, SoundCloud,
 *    Datawrapper, Flourish, Google Maps...). Bad or unsupported links are refused.
 *  - Data visual: place a chart, map or timeline from Data > Visuals.
 *  - Pull quote.
 */
import type { Block } from 'payload'
import { resolveEmbed } from '../lib/socialEmbed'

export const EmbedBlock: Block = {
  slug: 'embed',
  labels: { singular: 'Media embed', plural: 'Media embeds' },
  fields: [
    {
      name: 'url',
      type: 'text',
      required: true,
      label: 'Link',
      admin: {
        description:
          'Paste the normal link: a YouTube video, X post, Instagram post or reel, TikTok video, Spotify or SoundCloud page, or an address from Datawrapper, Flourish, Tableau or Google Maps.',
      },
      validate: (v: unknown) =>
        resolveEmbed(String(v ?? ''))
          ? true
          : 'This link is not from a supported site, or is not https.',
    },
    { name: 'caption', type: 'text' },
    {
      name: 'height',
      type: 'number',
      min: 150,
      max: 1000,
      label: 'Height in pixels (optional)',
      admin: { description: 'Leave empty for the default height.' },
    },
  ],
}

export const VisualBlockDef: Block = {
  slug: 'visual',
  labels: { singular: 'Data visual', plural: 'Data visuals' },
  fields: [
    {
      name: 'visual',
      type: 'relationship',
      relationTo: 'visuals',
      required: true,
      admin: { description: 'Pick a chart, map, timeline or embed built under Data > Visuals.' },
    },
  ],
}

export const PullQuoteBlock: Block = {
  slug: 'pullQuote',
  labels: { singular: 'Pull quote', plural: 'Pull quotes' },
  fields: [
    { name: 'quote', type: 'textarea', required: true, maxLength: 300 },
    { name: 'attribution', type: 'text' },
  ],
}

export const articleBlocks: Block[] = [EmbedBlock, VisualBlockDef, PullQuoteBlock]
