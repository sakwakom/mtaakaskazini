/**
 * TicketClicks.ts
 * One row each time a visitor clicks a "Buy ticket" button on a fixture. Rows are written by the
 * /go/ticket/[id] route, never by hand. It stores which match, its competition and ticket
 * platform, the website the visitor was sent to, and where on the site the button was (livescores
 * or a competition page). It stores NO personal data (no IP address, no user). Repeat clicks from
 * one browser within 30 minutes are counted once. Staff can read it; editors can delete.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'

export const TicketClicks: CollectionConfig = {
  slug: 'ticket-clicks',
  labels: { singular: 'Ticket click', plural: 'Ticket clicks' },
  admin: {
    useAsTitle: 'host',
    defaultColumns: ['host', 'match', 'source', 'createdAt'],
    group: 'Scores',
    description:
      'Clicks on Buy ticket buttons, written by the site. No personal data is stored. Repeat clicks from one browser within 30 minutes count once.',
  },
  access: {
    read: ({ req }) => isStaff(req.user),
    create: () => false,
    update: () => false,
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  fields: [
    { name: 'match', type: 'relationship', relationTo: 'matches', required: true, index: true },
    { name: 'competition', type: 'relationship', relationTo: 'competitions', index: true },
    { name: 'platform', type: 'relationship', relationTo: 'ticket-platforms' },
    {
      name: 'host',
      type: 'text',
      index: true,
      admin: { description: 'The website the visitor was sent to.' },
    },
    {
      name: 'source',
      type: 'select',
      index: true,
      options: [
        { label: 'Livescores', value: 'livescores' },
        { label: 'Competition page', value: 'competition' },
        { label: 'Other', value: 'other' },
      ],
    },
  ],
}
