/**
 * TicketPlatforms.ts
 * Online platforms tickets are sold on (name and website). Gate reports and matches point to one
 * so platform usage can be counted, even when clubs switch platforms. Two tabs. DETAILS: name,
 * website and whether it is active. TICKET CLICKS: a read-only list of the Buy ticket clicks sent
 * to this platform (written by the site, no personal data), newest first. The charts (how often
 * each platform is used per season and competition, which teams use it, how teams switch) are on
 * the site at /sports/ticket-platforms. Staff can add one on the spot from the gate report form;
 * editors manage and delete them.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { safeHttp } from '../lib/events'

export const TicketPlatforms: CollectionConfig = {
  slug: 'ticket-platforms',
  labels: { singular: 'Ticket platform', plural: 'Ticket platforms' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'website', 'active'],
    group: 'Scores',
    description:
      'Charts and tables of how each platform is used (per season, competition and team, and how teams switch) are on the site at /sports/ticket-platforms.',
  },
  access: {
    read: () => true,
    create: ({ req }) => isStaff(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Details',
          fields: [
            { name: 'name', type: 'text', required: true, unique: true },
            {
              name: 'website',
              type: 'text',
              validate: (v: unknown) =>
                !String(v ?? '').trim() || safeHttp(v)
                  ? true
                  : 'Use a full link starting with https://',
            },
            { name: 'active', type: 'checkbox', defaultValue: true },
          ],
        },
        {
          label: 'Ticket clicks',
          fields: [
            {
              name: 'clicksList',
              type: 'join',
              collection: 'ticket-clicks',
              on: 'platform',
              label: 'Buy ticket clicks sent to this platform',
              defaultLimit: 25,
              defaultSort: '-createdAt',
              admin: {
                allowCreate: false,
                defaultColumns: ['match', 'competition', 'source', 'createdAt'],
                description:
                  'Written by the site each time a visitor clicks Buy ticket. Repeat clicks from one browser within 30 minutes count once, and no personal data is stored.',
              },
            },
          ],
        },
      ],
    },
  ],
}
