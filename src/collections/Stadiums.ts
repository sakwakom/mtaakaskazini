/**
 * Stadiums.ts
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { CollectionConfig } from 'payload'
import { CONSTITUENCY_OPTIONS, COUNTY_OF } from '../lib/constituencies'

export const Stadiums: CollectionConfig = {
  slug: 'stadiums',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'county', 'constituency'],
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'county',
      type: 'text',
      // This is the single, fixed validate function
      validate: ((v: unknown, { siblingData }: any) =>
        v || siblingData?.constituency
          ? true
          : 'Pick the county, or pick the constituency and the county fills in.') as any,
    },
    {
      name: 'constituency',
      type: 'select',
      options: CONSTITUENCY_OPTIONS,
      // This hook auto-fills the county when a constituency is picked
      hooks: {
        beforeValidate: [
          ({ value, siblingData }: any) => {
            if (value && COUNTY_OF[value]) {
              siblingData.county = COUNTY_OF[value]
            }
            return value
          },
        ],
      },
    },

    // ---------------------------------------------------------
    // NOTE: If you had other fields here (like capacity, image,
    // or location), make sure you didn't lose them when pasting!
    // Just add them back below this line.
    // ---------------------------------------------------------
  ],
}
