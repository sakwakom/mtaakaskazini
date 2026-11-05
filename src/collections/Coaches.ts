/**
 * Coaches.ts
 * The people who coach, in three tabs. DETAILS: name, gender and nationality. LICENCES: the
 * PROFESSIONAL LICENCES they hold (more than one is allowed, e.g. CAF D and CAF C). Each licence row
 * has the licence, optionally the year it was obtained and an expiry date; "Other" lets you type
 * the name of a licence that is not in the list. CAF and UEFA licences are parallel ladders of
 * equivalent standard (see lib/licences.ts: e.g. CAF A and UEFA A are the same tier). The same
 * licence cannot be listed twice for one coach (an "Other" licence is checked by its typed name).
 * COACH STINTS: every spell this coach has had at a team, with an add button (the coach is filled
 * in for you); it is a read-only list of the Coach stints collection, which stays as it is. The
 * public coaches table (/sports/coach-licences) shows each coach's current club (or Unattached) and
 * their highest valid licence. A coach is entered once and can have many stints, so their whole
 * career is tracked even when they move between teams. The name must be unique: spell it the same
 * way every time, and add a place or middle name if two different coaches share a name. Public can
 * read; staff add and edit; editors can delete.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { APIError, type CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { NATIONALITY_OPTIONS, matchNationality } from '../lib/countries'
import { LICENCES } from '../lib/licences'

const thisYear = () => new Date().getFullYear()
const isBlank = (v: unknown) => v === null || v === undefined || v === ''

export const Coaches: CollectionConfig = {
  slug: 'coaches',
  labels: { singular: 'Coach', plural: 'Coaches' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'gender', 'nationality'],
    listSearchableFields: ['name', 'nationality'],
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
        if (data?.name) data.name = String(data.name).trim().replace(/\s+/g, ' ')
        if (data?.nationality) data.nationality = matchNationality(data.nationality) ?? String(data.nationality).trim()
        // a licence row that is not "Other" keeps no typed name
        if (Array.isArray(data?.licences))
          for (const r of data.licences) {
            if (r && r.licence !== 'other') r.otherName = null
            else if (r && typeof r.otherName === 'string')
              r.otherName = r.otherName.trim().replace(/\s+/g, ' ')
          }
        return data
      },
    ],
    beforeChange: [
      // the same licence cannot be listed twice for one coach
      ({ data, originalDoc }) => {
        const rows: any[] = Array.isArray(data?.licences)
          ? data.licences
          : Array.isArray(originalDoc?.licences) && data?.licences === undefined
            ? originalDoc.licences
            : []
        const seen = new Set<string>()
        for (const r of rows) {
          if (!r?.licence) continue
          const k =
            r.licence === 'other'
              ? `other:${String(r.otherName ?? '')
                  .trim()
                  .toLowerCase()}`
              : String(r.licence)
          if (seen.has(k))
            throw new APIError(
              `${r.licence === 'other' ? String(r.otherName) : (LICENCES.find((l) => l.value === r.licence)?.label ?? r.licence)} is listed twice. List each licence once.`,
              400,
            )
          seen.add(k)
        }
        return data
      },
    ],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Details',
          fields: [
            {
              name: 'name',
              type: 'text',
              required: true,
              unique: true,
              admin: { description: 'Spell the name the same way every time.' },
            },
            {
              name: 'gender',
              type: 'select',
              index: true,
              options: [
                { label: 'Male', value: 'male' },
                { label: 'Female', value: 'female' },
              ],
            },
            {
              name: 'nationality',
              type: 'select',
      options: NATIONALITY_OPTIONS,
              admin: { description: 'e.g. Kenyan' },
            },
          ],
        },
        {
          label: 'Licences',
          fields: [
            {
              name: 'licences',
              type: 'array',
              label: 'Professional licences held',
              labels: { singular: 'Licence', plural: 'Licences' },
              admin: {
                description:
                  'Add a row for each coaching licence the coach holds (CAF D, CAF C...). CAF and UEFA licences are listed together; equivalent ones (e.g. CAF A and UEFA A) count as the same level. The coaches table shows the highest valid one. Leave the list empty if the coach has no licence on record.',
              },
              fields: [
                {
                  name: 'licence',
                  type: 'select',
                  required: true,
                  options: LICENCES.map((l) => ({ label: l.label, value: l.value })),
                },
                {
                  name: 'otherName',
                  type: 'text',
                  label: 'Name of the licence',
                  admin: {
                    condition: (_d: any, s: any) => s?.licence === 'other',
                    description:
                      'For a licence that is not in the list, e.g. "NSL Level 1". Ranks below the named licences.',
                  },
                  validate: ((v: unknown, { siblingData }: any) =>
                    siblingData?.licence === 'other' && !String(v ?? '').trim()
                      ? 'Type the name of the licence.'
                      : true) as any,
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'yearObtained',
                      type: 'number',
                      label: 'Year obtained (optional)',
                      validate: ((v: unknown) => {
                        if (isBlank(v)) return true
                        const n = Number(v)
                        return Number.isInteger(n) && n >= 1950 && n <= thisYear()
                          ? true
                          : `Enter a year from 1950 to ${thisYear()}, or leave it empty.`
                      }) as any,
                    },
                    {
                      name: 'expiresOn',
                      type: 'date',
                      label: 'Expires on (optional)',
                      admin: {
                        date: { pickerAppearance: 'dayOnly' },
                        description:
                          'Leave empty if it does not expire or the date is not known. An expired licence is marked expired.',
                      },
                      validate: ((v: unknown, { siblingData }: any) => {
                        if (isBlank(v)) return true
                        const exp = new Date(String(v)).getTime()
                        if (Number.isNaN(exp)) return 'Enter a valid date.'
                        const y = Number(siblingData?.yearObtained)
                        if (Number.isInteger(y) && new Date(exp).getUTCFullYear() < y)
                          return 'The expiry date cannot be before the year it was obtained.'
                        return true
                      }) as any,
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Coach stints',
          fields: [
            {
              name: 'stints',
              type: 'join',
              collection: 'coach-stints',
              on: 'coach',
              label: 'Coach stints',
              defaultLimit: 25,
              defaultSort: '-startDate',
              admin: {
                defaultColumns: ['team', 'role', 'startDate', 'endDate', 'endReason'],
                description:
                  'Every spell this coach has had at a team, newest first. Leave the end date empty while the coach is still in post. Save the coach first, then add stints here.',
              },
            },
          ],
        },
      ],
    },
  ],
}
