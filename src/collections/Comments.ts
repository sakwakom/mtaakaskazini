import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'

export const Comments: CollectionConfig = {
  slug: 'comments',
  admin: { useAsTitle: 'body', defaultColumns: ['body', 'user', 'article', 'status', 'createdAt'] },
  access: {
    // comments are created only through our server action (which checks login, email and spam)
    read: ({ req }) => (isEditorOrAdmin(req.user) ? true : { status: { equals: 'approved' } }),
    create: ({ req }) => isEditorOrAdmin(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  fields: [
    { name: 'article', type: 'relationship', relationTo: 'articles', required: true, index: true },
    { name: 'user', type: 'relationship', relationTo: 'users', required: true },
    { name: 'body', type: 'textarea', required: true, maxLength: 1000 },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'approved',
      options: [
        { label: 'Approved', value: 'approved' },
        { label: 'Pending review', value: 'pending' },
        { label: 'Spam', value: 'spam' },
      ],
      admin: { position: 'sidebar' },
    },
  ],
}
