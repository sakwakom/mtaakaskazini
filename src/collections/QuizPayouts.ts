/**
 * QuizPayouts.ts
 * The permanent prize record: who won which prize (quiz or series, period, place), the
 * amount or gift, and whether it has been paid, with date, who recorded it, the method and
 * a reference (for example an M-Pesa code). Records are created by the website's manage page
 * and can NEVER be deleted. Once paid, only an admin can change a record.
 */
import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'
import { isEditorOrAdmin } from '../access/roles'

export const QuizPayouts: CollectionConfig = {
  slug: 'quiz-payouts',
  labels: { singular: 'Quiz payout', plural: 'Quiz payouts' },
  admin: {
    useAsTitle: 'scopeTitle',
    defaultColumns: ['scopeTitle', 'period', 'periodKey', 'place', 'player', 'amountKes', 'status'],
    group: 'Quiz',
  },
  access: {
    read: ({ req }) => isEditorOrAdmin(req.user),
    create: () => false,
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: () => false,
  },
  hooks: {
    beforeChange: [
      ({ data, originalDoc, req }) => {
        if (originalDoc?.status === 'paid' && req.user?.role !== 'admin') {
          throw new APIError('A paid record cannot be changed. Ask an admin.', 400)
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'quiz', type: 'relationship', relationTo: 'quizzes', index: true },
    { name: 'series', type: 'relationship', relationTo: 'quiz-series', index: true },
    { name: 'scopeTitle', type: 'text' },
    {
      name: 'period',
      type: 'select',
      required: true,
      options: [
        { label: 'Daily', value: 'daily' },
        { label: 'Weekly', value: 'weekly' },
        { label: 'Monthly', value: 'monthly' },
        { label: 'Overall', value: 'overall' },
      ],
    },
    { name: 'periodKey', type: 'text', required: true },
    { name: 'place', type: 'number', required: true },
    {
      name: 'player',
      type: 'relationship',
      relationTo: 'quiz-players',
      required: true,
      index: true,
    },
    { name: 'amountKes', type: 'number' },
    { name: 'gift', type: 'text' },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'pending',
      index: true,
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Paid', value: 'paid' },
      ],
    },
    { name: 'paidAt', type: 'date' },
    { name: 'paidBy', type: 'relationship', relationTo: 'users' },
    {
      name: 'method',
      type: 'select',
      options: [
        { label: 'M-Pesa', value: 'mpesa' },
        { label: 'Bank', value: 'bank' },
        { label: 'Cash', value: 'cash' },
        { label: 'Gift handed over', value: 'gift' },
        { label: 'Other', value: 'other' },
      ],
    },
    { name: 'reference', type: 'text' },
    { name: 'note', type: 'text' },
  ],
}
