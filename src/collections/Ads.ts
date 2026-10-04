/**
 * Ads.ts
 * Advertising banners. Each ad belongs to a slot (home top, home middle, sidebar, inside
 * an article, category top, or the wide banner just above the footer), can have start and
 * end dates, and can be switched off. Only editors and admins manage ads.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'

export const Ads: CollectionConfig = {
  slug: 'ads',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'slot', 'active', 'endDate'],
  },
  access: {
    read: () => true,
    create: ({ req }) => isEditorOrAdmin(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      admin: { description: 'Internal name, e.g. "Safaricom Oct campaign"' },
    },
    {
      name: 'slot',
      type: 'select',
      required: true,
      options: [
        { label: 'Home: top banner (wide, ~970x90)', value: 'home-top' },
        { label: 'Home: middle banner (wide)', value: 'home-middle' },
        { label: 'Sidebar (~300x250)', value: 'sidebar' },
        { label: 'Article: inline (wide)', value: 'article-inline' },
        { label: 'Category page: top (wide)', value: 'category-top' },
        { label: 'Above the footer, every page (wide, ~970x90)', value: 'above-footer' },
      ],
    },
    { name: 'image', type: 'upload', relationTo: 'media', required: true },
    { name: 'url', type: 'text', required: true, label: 'Click-through URL' },
    { name: 'alt', type: 'text', label: 'Alt text' },
    { name: 'active', type: 'checkbox', defaultValue: true },
    { name: 'startDate', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'endDate', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' } } },
  ],
}
