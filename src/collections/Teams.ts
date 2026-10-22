/**
 * Teams.ts
 * Clubs and national sides: name, short name, gender (men's or women's team), county, country, logo
 * and the optional API-Football team ID. Teams are matched to matches by name (the livescore uses
 * the same rule for logos), and the API ID lets API fixtures link to the exact team later. A team
 * is either a men's or a women's team, and its squad players must match: a male player cannot be
 * added to a women's team or a female player to a men's team (enforced in Squad players). A club
 * with both sides has two team records, e.g. "Gor Mahia" and "Gor Mahia Women". The county is the
 * county the team is based in: it is used to count teams per county in each league and tournament
 * (see /sports/teams). The owner field allows users to register teams later. Public can read;
 * staff add and edit; editors can delete.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'

export const Teams: CollectionConfig = {
  slug: 'teams',
  labels: { singular: 'Team', plural: 'Teams' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'gender', 'county', 'country', 'logo', 'apiTeamId'],
    listSearchableFields: ['name', 'shortName', 'county', 'country'],
    group: 'Scores',
  },
  access: {
    read: () => true,
    create: ({ req }) => isStaff(req.user),
    update: ({ req }) => isStaff(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data?.name) data.name = String(data.name).trim()
        if (typeof data?.county === 'string') data.county = data.county.trim().replace(/\s+/g, ' ')
        return data
      },
    ],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      unique: true,
      admin: {
        description:
          'The name as it appears in fixtures, e.g. "Gor Mahia". A women\'s side of the same club needs its own name, e.g. "Gor Mahia Women".',
      },
    },
    { name: 'shortName', type: 'text', maxLength: 6, admin: { description: 'Optional, e.g. GOR' } },
    {
      name: 'gender',
      type: 'select',
      label: "Men's or women's team",
      defaultValue: 'men',
      index: true,
      options: [
        { label: 'Men', value: 'men' },
        { label: 'Women', value: 'women' },
      ],
      validate: (v: unknown, { operation }: { operation?: string }) => {
        if (!v) return operation === 'create' ? 'Choose men or women.' : true
        return v === 'men' || v === 'women' ? true : 'Choose men or women.'
      },
      admin: {
        description:
          "Only male players can join a men's team and only female players a women's team. Filter the Teams list by this field.",
      },
    },
    {
      name: 'county',
      type: 'text',
      index: true,
      admin: {
        description:
          'The county the team is based in, e.g. Nairobi, Kisumu, Mombasa. Spell it the same way every time: it is used to count teams per county in each league and tournament.',
      },
    },
    { name: 'country', type: 'text' },
    {
      name: 'logo',
      type: 'upload',
      relationTo: 'media',
      label: 'Team logo',
      admin: { description: 'Square image, transparent background works best.' },
    },
    { name: 'apiTeamId', type: 'number', index: true, label: 'API-Football team ID (optional)' },
    {
      name: 'owner',
      type: 'relationship',
      relationTo: 'users',
      admin: { position: 'sidebar', description: 'Who registered the team, if a user did.' },
    },
  ],
}
