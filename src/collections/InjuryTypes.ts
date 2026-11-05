/**
 * InjuryTypes.ts
 * The list of injury types for player injuries (Hamstring strain, Concussion...). Staff add a new
 * type with the + button on the injury row, and it joins the list for everyone. A name cannot repeat
 * (capitals ignored). Editors manage and delete types; the public can read them.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'

export const InjuryTypes: CollectionConfig = {
  slug: 'injury-types',
  labels: { singular: 'Injury type', plural: 'Injury types' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'active'],
    group: 'Scores',
    description:
      'The list players\u2019 injuries are chosen from. Add a new one from a player\u2019s injury row with the + button.',
  },
  access: {
    read: () => true,
    create: ({ req }) => isStaff(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data?.name) data.name = String(data.name).trim().replace(/\s+/g, ' ')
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
      validate: (async (v: unknown, { req, id }: any) => {
        const n = String(v ?? '').trim()
        if (!n) return 'Enter the injury type.'
        const r: any = await req.payload.find({
          collection: 'injury-types',
          where: { name: { like: n } },
          limit: 5,
          depth: 0,
          overrideAccess: true,
        })
        const hit = (r.docs as any[]).find(
          (d) => String(d.name).toLowerCase() === n.toLowerCase() && String(d.id) !== String(id),
        )
        return hit ? `${hit.name} is already in the list.` : true
      }) as any,
    },
    { name: 'active', type: 'checkbox', defaultValue: true },
  ],
}
