/**
 * QuizPlayers.ts
 * A reader's quiz profile: first and last name, a public username (the only thing shown on
 * leaderboards), a PRIVATE phone number and phone verification fields (used only when SMS
 * is switched on). There is no age limit: players of any age may take part. Players are
 * created only by the website's profile form. Editors and admins can read profiles (to
 * contact prize winners, or a parent or guardian for younger winners); a player can read
 * their own.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'

export const QuizPlayers: CollectionConfig = {
  slug: 'quiz-players',
  labels: { singular: 'Quiz player', plural: 'Quiz players' },
  admin: {
    useAsTitle: 'username',
    defaultColumns: ['username', 'firstName', 'lastName', 'phone', 'phoneVerified'],
    group: 'Quiz',
  },
  access: {
    read: ({ req: { user } }) =>
      isEditorOrAdmin(user) ? true : user ? { user: { equals: user.id } } : false,
    create: () => false,
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => req.user?.role === 'admin',
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data?.username) data.usernameLower = String(data.username).toLowerCase()
        return data
      },
    ],
  },
  fields: [
    { name: 'user', type: 'relationship', relationTo: 'users', required: true, unique: true },
    { name: 'firstName', type: 'text', required: true },
    { name: 'lastName', type: 'text', required: true },
    { name: 'username', type: 'text', required: true },
    { name: 'usernameLower', type: 'text', unique: true, index: true, admin: { hidden: true } },
    {
      name: 'phone',
      type: 'text',
      required: true,
      unique: true,
      admin: {
        description: 'Private. Used only to contact prize winners (or their parent or guardian).',
      },
    },
    { name: 'phoneVerified', type: 'checkbox', defaultValue: false },
    { name: 'phoneCodeHash', type: 'text', admin: { hidden: true }, access: { read: () => false } },
    { name: 'phoneCodeExpires', type: 'date', admin: { hidden: true } },
  ],
}
