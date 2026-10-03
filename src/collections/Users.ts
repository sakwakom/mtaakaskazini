
import type { CollectionConfig } from 'payload'
import { isStaff } from '../access/roles'

const clean = (s: string) => s.replace(/[<>&"']/g, '')

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'role'],
  },
  access: {
    // readers cannot enter /admin
    admin: ({ req }) => isStaff(req.user),
    // staff see everyone; a reader sees only themselves
    read: ({ req }) => {
      if (isStaff(req.user)) return true
      if (req.user) return { id: { equals: req.user.id } }
      return false
    },
  },
  auth: {
    tokenExpiration: 60 * 60 * 24 * 14, // stay signed in for 14 days
    verify: {
      generateEmailSubject: () => 'Verify your MtaaKaskazini account',
      generateEmailHTML: ({ token, user }) => {
        const url = `${process.env.NEXT_PUBLIC_SITE_URL}/verify-email?token=${token}`
        return `<p>Hi ${clean(String(user?.name ?? ''))},</p>
<p>Confirm your email so you can comment on MtaaKaskazini:</p>
<p><a href="${url}">Verify my email</a></p>
<p>If you didn't sign up, ignore this message.</p>`
      },
    },
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'reader',
      options: [
        { label: 'Reader', value: 'reader' },
        { label: 'Author', value: 'author' },
        { label: 'Editor', value: 'editor' },
        { label: 'Admin', value: 'admin' },
      ],
      access: {
        update: ({ req }) => req.user?.role === 'admin',
        create: ({ req }) => req.user?.role === 'admin',
      },
    },
    { name: 'bio', type: 'textarea' },
    { name: 'avatar', type: 'upload', relationTo: 'media' },
    { name: 'twitter', type: 'text' },
  ],
}