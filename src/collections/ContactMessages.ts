/**
 * ContactMessages.ts
 * Messages from the contact form: subject (with the typed subject for "Other"), message, name,
 * email, phone, the account that sent it (if signed in) and a status for editors. Created only
 * by the website's contact action; editors and admins read and update it.
 */
import type { CollectionConfig } from 'payload'
import { isAdmin, isEditorOrAdmin } from '../access/roles'
import { SUBJECTS } from '../lib/contact'

export const ContactMessages: CollectionConfig = {
  slug: 'contact-messages',
  labels: { singular: 'Contact message', plural: 'Contact messages' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'subject', 'email', 'phone', 'status', 'createdAt'],
    group: 'Users',
    description: 'Filter Status = New for unanswered messages.',
  },
  access: {
    read: ({ req }) => isEditorOrAdmin(req.user),
    create: () => false,
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isAdmin(req.user),
  },
  fields: [
    {
      name: 'subject',
      type: 'select',
      required: true,
      index: true,
      options: SUBJECTS.map((s) => ({ ...s })),
    },
    { name: 'subjectOther', type: 'text', label: 'Subject (typed, for "Other")' },
    { name: 'message', type: 'textarea', required: true },
    { name: 'name', type: 'text', required: true },
    { name: 'email', type: 'email', required: true },
    { name: 'phone', type: 'text', required: true },
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      admin: { description: 'Set when the sender was signed in.' },
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'new',
      index: true,
      options: [
        { label: 'New', value: 'new' },
        { label: 'Handled', value: 'handled' },
      ],
      admin: { position: 'sidebar' },
    },
    { name: 'note', type: 'textarea', label: 'Internal note' },
  ],
}
