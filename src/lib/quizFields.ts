/**
 * quizFields.ts
 * The "Prizes" field shared by quizzes and series: one row per period and place, with an
 * optional amount in KES and an optional gift. Prizes are only recorded and displayed;
 * paying them is done by hand and recorded in Quiz payouts.
 */
import type { Field } from 'payload'

export const prizesField: Field = {
  name: 'prizes',
  type: 'array',
  label: 'Prizes (optional)',
  admin: {
    description:
      'One row per period and place, e.g. Weekly, place 1, KES 5,000. Payment is manual and recorded under Quiz payouts.',
  },
  fields: [
    {
      name: 'period',
      type: 'select',
      required: true,
      defaultValue: 'overall',
      options: [
        { label: 'Daily', value: 'daily' },
        { label: 'Weekly', value: 'weekly' },
        { label: 'Monthly', value: 'monthly' },
        { label: 'Overall', value: 'overall' },
      ],
    },
    { name: 'place', type: 'number', required: true, min: 1, max: 10, defaultValue: 1 },
    { name: 'amountKes', type: 'number', min: 0, label: 'Prize money (KES)' },
    { name: 'gift', type: 'text', label: 'Gift (optional)' },
  ],
}
