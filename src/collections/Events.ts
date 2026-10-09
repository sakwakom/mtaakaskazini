/**
 * Events.ts
 * Events, mainly tech and sports (conferences, meetups, matches, workshops, education, music
 * and more). Listing is free. Each event has a type, focus (Tech, Sports, Other), format (in
 * person, online, hybrid), place, start and end, price (free or paid, with ticket link) and
 * organiser. PAID PROMOTION is switched on by editors only, after payment, with an end date
 * for each: pinned to the top of /events, shown on the banner above the footer, or added to
 * the scrolling ticker. Public visitors see only live events. People submit events from
 * /events/submit and an editor approves them.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { EVENT_CURRENCIES, EVENT_TYPES, FOCUS, FORMATS, newSlug, safeHttp } from '../lib/events'
import { isMapUrl } from '../lib/events'

type S = { siblingData: Record<string, unknown> }
const httpLink = (v: unknown) =>
  !String(v ?? '').trim() || safeHttp(v) ? true : 'Use a full link starting with https://'
const editorOnly = {
  create: ({ req }: any) => isEditorOrAdmin(req.user),
  update: ({ req }: any) => isEditorOrAdmin(req.user),
}

export const Events: CollectionConfig = {
  slug: 'events',
  labels: { singular: 'Event', plural: 'Events' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'type', 'startsAt', 'city', 'status', 'pinnedUntil'],
    group: 'Events',
  },
  access: {
    read: ({ req }) => (isEditorOrAdmin(req.user) ? true : { status: { equals: 'live' } }),
    create: ({ req }) => isEditorOrAdmin(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data && !data.slug && data.title) data.slug = newSlug(String(data.title))
        return data
      },
    ],
    beforeChange: [
      ({ data }) => {
        if (data?.isFree) {
          data.priceFrom = null
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', required: true, maxLength: 140 },
    { name: 'slug', type: 'text', unique: true, index: true, admin: { position: 'sidebar' } },
    {
      name: 'type',
      type: 'select',
      required: true,
      defaultValue: 'conference',
      index: true,
      options: EVENT_TYPES.map((o) => ({ ...o })),
    },
    {
      name: 'focus',
      type: 'select',
      required: true,
      defaultValue: 'tech',
      index: true,
      options: FOCUS.map((o) => ({ ...o })),
    },
    {
      name: 'format',
      type: 'select',
      required: true,
      defaultValue: 'in-person',
      index: true,
      options: FORMATS.map((o) => ({ ...o })),
    },
    { name: 'description', type: 'textarea', required: true, maxLength: 2000 },
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      label: 'Event image (wide, about 1200x630)',
    },

    {
      name: 'startsAt',
      type: 'date',
      required: true,
      index: true,
      admin: { date: { pickerAppearance: 'dayAndTime' }, description: 'Nairobi time (EAT).' },
    },
    {
      name: 'endsAt',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' } },
      validate: (v: unknown, { siblingData }: S) => {
        if (!v || !siblingData?.startsAt) return true
        return new Date(String(v)).getTime() > new Date(String(siblingData.startsAt)).getTime()
          ? true
          : 'The end must be after the start.'
      },
    },

    { name: 'venue', type: 'text', admin: { condition: (d) => d?.format !== 'online' } },
    {
      name: 'city',
      type: 'text',
      index: true,
      admin: { condition: (d) => d?.format !== 'online' },
      validate: (v: unknown, { siblingData }: S) =>
        siblingData?.format === 'online' || String(v ?? '').trim()
          ? true
          : 'City is required for in-person and hybrid events.',
    },
    {
      name: 'address',
      type: 'text',
      label: 'Address',
      admin: { condition: (d) => d?.format !== 'online' },
      validate: (v: unknown, { siblingData }: S) =>
        siblingData?.format === 'online' || String(v ?? '').trim()
          ? true
          : 'Address is required for in-person and hybrid events.',
    },
    {
      name: 'mapUrl',
      type: 'text',
      label: 'Google Maps link (optional)',
      admin: {
        condition: (d) => d?.format !== 'online',
        description:
          'Paste a share link from Google Maps. Without one, we link to a Maps search for the address.',
      },
      validate: (v: unknown) =>
        !String(v ?? '').trim() || isMapUrl(v)
          ? true
          : 'Use a Google Maps link (https://maps.app.goo.gl/... or https://www.google.com/maps/...).',
    },

    {
      name: 'country',
      type: 'text',
      defaultValue: 'Kenya',
      admin: { condition: (d) => d?.format !== 'online' },
    },
    {
      name: 'onlineUrl',
      type: 'text',
      label: 'Online link (https)',
      admin: { condition: (d) => d?.format !== 'in-person' },
      validate: httpLink,
    },

    { name: 'isFree', type: 'checkbox', defaultValue: false, label: 'Free to attend', index: true },
    {
      name: 'priceFrom',
      type: 'number',
      min: 0,
      label: 'Ticket price from',
      admin: { condition: (d) => !d?.isFree },
    },
    {
      name: 'priceCurrency',
      type: 'select',
      defaultValue: 'KES',
      options: EVENT_CURRENCIES.map((o) => ({ ...o })),
      admin: { condition: (d) => !d?.isFree },
    },
    { name: 'ticketUrl', type: 'text', label: 'Tickets or registration link', validate: httpLink },

    { name: 'organiser', type: 'text', required: true },
    { name: 'organiserUrl', type: 'text', label: 'Organiser website', validate: httpLink },

    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'draft',
      index: true,
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Pending review', value: 'pending' },
        { label: 'Live', value: 'live' },
        { label: 'Cancelled', value: 'cancelled' },
      ],
      admin: { position: 'sidebar' },
    },
    { name: 'owner', type: 'relationship', relationTo: 'users', admin: { position: 'sidebar' } },

    {
      type: 'collapsible',
      label: 'Paid promotion (editors only)',
      admin: {
        initCollapsed: false,
        description:
          'Switch these on after payment is received. Each ends on its own at the date you set.',
      },
      fields: [
        {
          name: 'pinnedUntil',
          type: 'date',
          label: 'Pinned to the top of /events until',
          access: editorOnly,
          admin: { date: { pickerAppearance: 'dayAndTime' } },
        },
        {
          name: 'bannerUntil',
          type: 'date',
          label: 'On the banner above the footer until',
          access: editorOnly,
          admin: { date: { pickerAppearance: 'dayAndTime' } },
        },
        {
          name: 'tickerUntil',
          type: 'date',
          label: 'In the scrolling ticker until',
          access: editorOnly,
          admin: { date: { pickerAppearance: 'dayAndTime' } },
        },
        {
          name: 'tickerText',
          type: 'text',
          maxLength: 100,
          label: 'Custom ticker text (optional)',
          access: editorOnly,
        },
        {
          name: 'paymentNote',
          type: 'text',
          label: 'Payment note (private)',
          access: {
            read: ({ req }: any) => isStaff(req.user),
            create: ({ req }: any) => isEditorOrAdmin(req.user),
            update: ({ req }: any) => isEditorOrAdmin(req.user),
          },
          admin: { description: 'e.g. M-Pesa code and amount. Never shown publicly.' },
        },
      ],
    },
  ],
}
