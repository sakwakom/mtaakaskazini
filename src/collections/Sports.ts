/**
 * Sports.ts
 * The sports the site covers (Football, Rugby, Basketball...): name and a slug. A sport has two
 * tabs that list its records: COMPETITIONS and TEAMS (read-only lists of the Competitions and Teams
 * collections, each with an add button that fills in the sport). Competitions and Teams stay their
 * own collections: a competition or a team points at its sport, so these lists need no database
 * change. Save a new sport first, then add competitions and teams from its tabs. Editors manage
 * sports; the public can read them.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'

export const Sports: CollectionConfig = {
  slug: 'sports',
  admin: { useAsTitle: 'name', group: 'Scores' },
  access: {
    read: () => true,
    create: ({ req }) => isEditorOrAdmin(req.user),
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
            { name: 'name', type: 'text', required: true },
            {
              name: 'slug',
              type: 'text',
              required: true,
              unique: true,
              admin: { description: 'e.g. football, basketball, rugby' },
            },
          ],
        },
        {
          label: 'Competitions',
          fields: [
            {
              name: 'competitionsList',
              type: 'join',
              collection: 'competitions',
              on: 'sport',
              label: 'Competitions in this sport',
              defaultLimit: 25,
              defaultSort: 'name',
              admin: {
                defaultColumns: ['name', 'season', 'gender', 'format', 'source', 'active'],
                description: 'Every competition of this sport. Use the add button to create one.',
              },
            },
          ],
        },
        {
          label: 'Teams',
          fields: [
            {
              name: 'teamsList',
              type: 'join',
              collection: 'teams',
              on: 'sport',
              label: 'Teams in this sport',
              defaultLimit: 25,
              defaultSort: 'name',
              admin: {
                defaultColumns: ['name', 'gender', 'county', 'country'],
                description: 'Every team of this sport. Use the add button to create one.',
              },
            },
          ],
        },
      ],
    },
  ],
}
