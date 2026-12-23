import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { COUNTY_OPTIONS, isKenya } from '../lib/counties'
import { COUNTRY_OPTIONS, matchCountry } from '../lib/countries'

export const Organizations: CollectionConfig = {
  slug: 'organizations',
  labels: { singular: 'Organization', plural: 'Organizations' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'orgType', 'county', 'country', 'isYouthDefault'],
    listSearchableFields: ['name', 'county', 'country'],
    group: 'Sports',
    description:
      'Parent clubs, schools, academies, and federations that manage one or more teams across sports and age groups.',
  },
  access: {
    read: () => true,
    create: ({ req }) => isStaff(req.user),
    update: ({ req }) => isStaff(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      ({ data, originalDoc }) => {
        if (!data) return data
        if (typeof data.name === 'string') data.name = data.name.trim()
        if (typeof data.country === 'string') {
          data.country = matchCountry(data.country) ?? data.country
        }
        const country = data.country !== undefined ? data.country : originalDoc?.country
        if ((data.county || originalDoc?.county) && String(country ?? '').trim() && !isKenya(country)) {
          data.county = null
        }
        if (data.orgType === 'school' || data.orgType === 'academy') {
          data.isYouthDefault = true
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', required: true, unique: true, index: true },
    {
      name: 'orgType',
      type: 'select',
      required: true,
      defaultValue: 'club',
      index: true,
      options: [
        { label: 'Club', value: 'club' },
        { label: 'School', value: 'school' },
        { label: 'Youth Academy', value: 'academy' },
        { label: 'Federation / Association', value: 'federation' },
        { label: 'Community Group', value: 'community' },
      ],
    },
    {
      name: 'isYouthDefault',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      label: 'Youth / Under-18 Organization (private player records by default)',
      admin: {
        description:
          'Automatically marks teams under this organization as youth teams so under-18 player data stays internal-only.',
      },
    },
    {
      name: 'country',
      type: 'select',
      options: COUNTRY_OPTIONS,
      defaultValue: 'Kenya',
    },
    {
      name: 'county',
      type: 'select',
      index: true,
      options: COUNTY_OPTIONS,
      admin: { condition: (data) => isKenya(data?.country) },
    },
    {
      name: 'logo',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'adminUsers',
      type: 'relationship',
      relationTo: 'users',
      hasMany: true,
      label: 'Organization Administrators',
      access: {
        create: ({ req }) => isEditorOrAdmin(req.user),
        update: ({ req }) => isEditorOrAdmin(req.user),
      },
    },
  ],
}
