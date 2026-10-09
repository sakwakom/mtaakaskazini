/**
 * QuizQuestions.ts
 * The question bank. Every question from a live public quiz is copied here (once, matched by a
 * hash of the question text) with the categories of the quizzes it appeared in, so it can be
 * reused when someone generates a quiz on a relevant topic. Created by the server only. Editors
 * can set a question to Active, Flagged (skipped by new quizzes) or Removed. Answers are stored,
 * so only editors and admins can read this collection.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'

export const QuizQuestions: CollectionConfig = {
  slug: 'quiz-questions',
  labels: { singular: 'Bank question', plural: 'Question bank' },
  admin: {
    useAsTitle: 'prompt',
    defaultColumns: ['prompt', 'status', 'flagCount', 'createdAt'],
    group: 'Quiz',
  },
  access: {
    read: ({ req }) => isEditorOrAdmin(req.user),
    create: () => false,
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  fields: [
    {
      name: 'hash',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: { readOnly: true },
    },
    { name: 'prompt', type: 'textarea', required: true },
    {
      name: 'type',
      type: 'select',
      defaultValue: 'choice',
      options: [
        { label: 'Multiple choice', value: 'choice' },
        { label: 'Written answer', value: 'text' },
      ],
    },
    { name: 'options', type: 'array', fields: [{ name: 'text', type: 'text', required: true }] },
    { name: 'correctOption', type: 'number', label: 'Correct option number (1 = first)' },
    { name: 'acceptedAnswers', type: 'textarea', label: 'Accepted answers (one per line)' },
    { name: 'explanation', type: 'text' },
    { name: 'sourceLabel', type: 'text' },
    { name: 'sourceUrl', type: 'text' },
    {
      name: 'categories',
      type: 'relationship',
      relationTo: 'categories',
      hasMany: true,
      index: true,
    },
    {
      name: 'quiz',
      type: 'relationship',
      relationTo: 'quizzes',
      admin: { description: 'The quiz it first came from.' },
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'active',
      index: true,
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Flagged (skipped for now)', value: 'flagged' },
        { label: 'Removed', value: 'removed' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'flagCount',
      type: 'number',
      defaultValue: 0,
      admin: { position: 'sidebar', readOnly: true },
    },
  ],
}
