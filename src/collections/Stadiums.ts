/**
 * Stadiums.ts
 * Grounds and pitches: name, location, county, optional Google Maps link, capacity, the cost of
 * hiring it per match, whether the ground is public or private, and who manages it (a county
 * government, national government via Sports Kenya, another government body such as KPA, or a
 * private owner, with the authority's name). When the authority is a county government, the county
 * is picked from the 47 counties and fills the authority name. The hire cost is a MINIMUM spend:
 * security, generator, ambulance and other provisions are not included. It is copied onto each
 * match when the match is saved (see Matches), so a later change of rate does not rewrite past
 * spend. Matches and gate reports point to a stadium so usage can be tracked across competitions
 * and months. Staff can add one on the spot from the match or gate report form ("Create new");
 * editors manage and delete them. "Home teams" lists the teams that use the ground as home (more
 * than one is allowed): it feeds the public Pata Grao directory. "Matches played here" is read
 * from the matches saved at this stadium, newest first. The usage charts, and usage by team, are
 * on the public /sports/stadiums page.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { COUNTY_OPTIONS } from '../lib/counties'
import { isMapUrl } from '../lib/events'

const PUBLIC_TYPES = ['county-government', 'national-government', 'government-body']
const AUTHORITY_TYPES = [...PUBLIC_TYPES, 'private-owner']

export const Stadiums: CollectionConfig = {
  slug: 'stadiums',
  labels: { singular: 'Stadium', plural: 'Stadiums' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: [
      'name',
      'location',
      'county',
      'capacity',
      'hireCost',
      'ownership',
      'authorityType',
      'active',
    ],
    listSearchableFields: ['name', 'location', 'county', 'managingAuthority'],
    group: 'Scores',
  },
  access: {
    read: () => true,
    create: ({ req }) => isStaff(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      ({ data, originalDoc }) => {
        if (!data) return data
        const type =
          data.authorityType !== undefined ? data.authorityType : originalDoc?.authorityType
        if (type !== 'county-government') {
          // a county only applies to a county government
          if (data.authorityCounty || originalDoc?.authorityCounty) data.authorityCounty = null
        } else {
          const county =
            data.authorityCounty !== undefined ? data.authorityCounty : originalDoc?.authorityCounty
          const typed = String(
            (data.managingAuthority !== undefined
              ? data.managingAuthority
              : originalDoc?.managingAuthority) ?? '',
          ).trim()
          if (county && !typed) data.managingAuthority = `${county} County Government`
        }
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
      admin: { description: 'e.g. Dandora Stadium' },
    },
    { name: 'location', type: 'text', required: true, admin: { description: 'Area or town' } },
    { name: 'county', type: 'text', required: true },
    {
      name: 'capacity',
      type: 'number',
      label: 'Capacity (spectators)',
      validate: (v: unknown) => {
        if (v == null || v === '') return true
        const n = Number(v)
        return Number.isInteger(n) && n >= 1 && n <= 200000
          ? true
          : 'Use a whole number from 1 to 200,000.'
      },
      admin: {
        description:
          'Total spectator capacity (seated and standing). Leave blank if it is not known.',
      },
    },
    {
      name: 'hireCost',
      type: 'number',
      label: 'Cost of hiring the ground per match (KES, minimum spend)',
      validate: (v: unknown) => {
        if (v == null || v === '') return true
        const n = Number(v)
        return Number.isInteger(n) && n >= 0 && n <= 100000000
          ? true
          : 'Use a whole number of KES, 0 or more.'
      },
      admin: {
        description:
          'What it costs a team to hire this ground for one match. It is a MINIMUM spend: security, generator, ambulance and other provisions are not included. It is copied onto each match when the match is saved, so changing it here does not change past matches. Leave blank if it is not known.',
      },
    },
    {
      name: 'mapUrl',
      type: 'text',
      label: 'Google Maps link (optional)',
      validate: (v: unknown) =>
        !String(v ?? '').trim() || isMapUrl(v)
          ? true
          : 'Use a Google Maps link (https://maps.app.goo.gl/... or https://www.google.com/maps/...).',
    },
    {
      name: 'ownership',
      type: 'select',
      label: 'Ownership',
      index: true,
      options: [
        { label: 'Public', value: 'public' },
        { label: 'Private', value: 'private' },
      ],
      validate: (v: unknown, { operation }: { operation?: string }) => {
        if (!v) return operation === 'create' ? 'Choose public or private.' : true
        return v === 'public' || v === 'private' ? true : 'Choose public or private.'
      },
      admin: {
        description:
          'Public or privately owned. Required for new stadiums; older stadiums can be filled in over time (filter the list by this field).',
      },
    },
    {
      name: 'authorityType',
      type: 'select',
      label: 'Managing authority type',
      index: true,
      options: [
        { label: 'County government', value: 'county-government' },
        { label: 'National government (Sports Kenya)', value: 'national-government' },
        { label: 'Other government body (e.g. KPA)', value: 'government-body' },
        { label: 'Private owner', value: 'private-owner' },
        { label: 'Public School', value: 'School' },
        { label: 'Private School', value: 'School' },
      ],
      validate: (v: unknown, { siblingData }: { siblingData: Record<string, any> }) => {
        if (!v) return true
        if (!AUTHORITY_TYPES.includes(String(v))) return 'Choose one of the listed authority types.'
        const own = siblingData?.ownership
        if (own === 'public' && !PUBLIC_TYPES.includes(String(v)))
          return 'A public ground is managed by a county, the national government or another government body.'
        if (own === 'private' && v !== 'private-owner')
          return 'A private ground has a private owner. Choose Private owner.'
        return true
      },
    },
    {
      name: 'authorityCounty',
      type: 'select',
      label: 'Which county government',
      index: true,
      options: COUNTY_OPTIONS,
      validate: (v: unknown, { siblingData }: { siblingData: Record<string, any> }) =>
        siblingData?.authorityType === 'county-government' && !v
          ? 'Choose the county that manages this ground.'
          : true,
      admin: {
        condition: (d) => d?.authorityType === 'county-government',
        description:
          'One of the 47 counties. It fills the authority name below ("Kisumu County Government") if you leave that empty.',
      },
    },
    {
      name: 'managingAuthority',
      type: 'text',
      label: 'Managing authority or owner',
      admin: {
        description:
          'The name, e.g. Sports Kenya, Kenya Ports Authority, or the owner of the private ground. For a county government it is filled from the county above.',
      },
    },
    {
      name: 'homeTeams',
      type: 'relationship',
      relationTo: 'teams',
      hasMany: true,
      label: 'Home teams',
      admin: {
        description:
          'Teams that use this ground as home. More than one is allowed, and a ground can host teams of different sports. Shown on the Pata Grao directory. Usage charts are worked out from the matches, not from this list.',
      },
    },
    { name: 'active', type: 'checkbox', defaultValue: true },
    {
      name: 'matchesHere',
      type: 'join',
      collection: 'matches',
      on: 'stadium',
      label: 'Matches played here',
      defaultLimit: 25,
      defaultSort: '-kickoff',
      admin: {
        allowCreate: false,
        defaultColumns: ['label', 'homeTeam', 'competition', 'kickoff', 'status'],
        description:
          'Read from the matches saved at this stadium, newest first. The home team of each match is the team using this ground as home.',
      },
    },
  ],
}
