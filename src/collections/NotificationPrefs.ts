/**
 * NotificationPrefs.ts
 * One row per user: which email notifications they want (new events, new quizzes, new startup
 * raises, data updates, and matches of followed teams), the followed team names, and when the
 * last digest was sent. Written only by the website's notification page; editors can read it.
 */
import type { CollectionConfig } from 'payload'
import { isAdmin, isEditorOrAdmin } from '../access/roles'

export const NotificationPrefs: CollectionConfig = {
  slug: 'notification-prefs',
  labels: { singular: 'Notification setting', plural: 'Notification settings' },
  admin: {
    useAsTitle: 'id',
    defaultColumns: ['user', 'events', 'quizzes', 'matches', 'raises', 'dataUpdates', 'lastSentAt'],
    group: 'Users',
  },
  access: {
    read: ({ req }) => isEditorOrAdmin(req.user),
    create: () => false,
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isAdmin(req.user),
  },
  fields: [
    { name: 'user', type: 'relationship', relationTo: 'users', required: true, unique: true },
    { name: 'events', type: 'checkbox', defaultValue: false },
    { name: 'quizzes', type: 'checkbox', defaultValue: false },
    { name: 'matches', type: 'checkbox', defaultValue: false },
    { name: 'polls', type: 'checkbox', defaultValue: false },
    { name: 'jobs', type: 'checkbox', defaultValue: false },
    { name: 'raises', type: 'checkbox', defaultValue: false, label: 'Startup raises' },
    { name: 'dataUpdates', type: 'checkbox', defaultValue: false, label: 'Data updates' },
    { name: 'followedTeams', type: 'textarea', admin: { description: 'One team per line.' } },
    { name: 'lastSentAt', type: 'date', admin: { readOnly: true } },
  ],
}
