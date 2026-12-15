/**
 * QuizFeedback.ts
 * Reports from players after a quiz ("this answer is wrong", "this is unclear"). Created by the
 * server only. Editors review each one: change the question in the quiz (and the bank), or keep
 * it as it is, then set the status and write a short response.
 */
import type { CollectionConfig } from 'payload'
import { isAdmin, isEditorOrAdmin } from '../access/roles'

export const QuizFeedback: CollectionConfig = {
  slug: 'quiz-feedback',
  labels: { singular: 'Quiz feedback', plural: 'Quiz feedback' },
  admin: {
    useAsTitle: 'prompt',
    defaultColumns: ['prompt', 'reason', 'status', 'createdAt'],
    group: 'Quiz',
    description: 'Open items first: filter Status = Open.',
  },
  access: {
    read: ({ req }) => isEditorOrAdmin(req.user),
    create: () => false,
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isAdmin(req.user),
  },
  fields: [
    { name: 'quiz', type: 'relationship', relationTo: 'quizzes', required: true, index: true },
    {
      name: 'questionIndex',
      type: 'number',
      required: true,
      admin: { description: 'Position in the quiz, starting at 0.' },
    },
    {
      name: 'prompt',
      type: 'textarea',
      admin: { readOnly: true, description: 'The question as the player saw it.' },
    },
    {
      name: 'reason',
      type: 'select',
      options: [
        { label: 'The answer is wrong', value: 'wrong-answer' },
        { label: 'The question is unclear or illogical', value: 'unclear' },
        { label: 'Something else', value: 'other' },
      ],
    },
    { name: 'note', type: 'textarea' },
    { name: 'player', type: 'relationship', relationTo: 'quiz-players', required: true },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'open',
      index: true,
      options: [
        { label: 'Open', value: 'open' },
        { label: 'Question changed', value: 'changed' },
        { label: 'Kept as it is', value: 'kept' },
      ],
      admin: { position: 'sidebar' },
    },
    { name: 'response', type: 'textarea', label: 'Editor response' },
  ],
}
