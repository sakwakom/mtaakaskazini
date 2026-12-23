/* eslint-disable @typescript-eslint/no-explicit-any */
import type { CollectionConfig, Where } from 'payload'
import { isEditorOrAdmin, isSuperAgent } from '../access/roles'
import { COMPETITION_FORMATS } from '../lib/matchLists'
import { AGE_GROUP_OPTIONS, isYouthAgeGroup } from '../lib/dataEngine/minorSafeguarding'

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)

export const AgentCompetitions: CollectionConfig = {
  slug: 'agent-competitions',
  labels: { singular: 'Agent Competition', plural: 'Agent Competitions' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'sport', 'season', 'approvalStatus', 'owner'],
    group: 'Data Engine',
  },
  access: {
    read: ({ req }): boolean | Where => {
      const u: any = req.user
      if (isEditorOrAdmin(u)) return true
      if (!u) return false
      return { or: [{ owner: { equals: u.id } }, { invitedAgents: { equals: u.id } }] }
    },
    create: ({ req }) => isSuperAgent(req.user),
    update: ({ req }): boolean | Where => {
      const u: any = req.user
      if (isEditorOrAdmin(u)) return true
      if (!isSuperAgent(u)) return false
      return { owner: { equals: u.id } }
    },
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      ({ data, req, operation }) => {
        if (!data) return data
        if (operation === 'create' && !idOf(data.owner) && (req.user as any)?.id) {
          data.owner = (req.user as any).id
        }
        if (isYouthAgeGroup(data.ageGroup)) {
          data.anonymizeMinorsPublic = true
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'sport', type: 'relationship', relationTo: 'sports', required: true, index: true },
    {
      name: 'gender',
      type: 'select',
      defaultValue: 'men',
      options: [
        { label: 'Men', value: 'men' },
        { label: 'Women', value: 'women' },
        { label: 'Mixed', value: 'mixed' },
      ],
    },
    { name: 'format', type: 'select', defaultValue: 'league', options: COMPETITION_FORMATS },
    {
      name: 'ageGroup',
      type: 'select',
      defaultValue: 'senior',
      index: true,
      options: [...AGE_GROUP_OPTIONS],
      admin: {
        description: 'Youth/school competitions automatically hide under-18 player identities publicly.',
      },
    },
    { name: 'season', type: 'text' },
    { name: 'owner', type: 'relationship', relationTo: 'users', required: true, index: true },
    { name: 'invitedAgents', type: 'relationship', relationTo: 'users', hasMany: true },
    {
      name: 'approvalStatus',
      type: 'select',
      defaultValue: 'draft',
      index: true,
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Pending review', value: 'pending_review' },
        { label: 'Approved', value: 'approved' },
        { label: 'Rejected', value: 'rejected' },
      ],
      access: {
        update: ({ req }) => isEditorOrAdmin(req.user),
      },
    },
    {
      name: 'promotedCompetition',
      type: 'relationship',
      relationTo: 'competitions',
      index: true,
      access: { update: ({ req }) => isEditorOrAdmin(req.user) },
      admin: { description: 'Global competition created on approval (defaults to Other leagues).' },
    },
    {
      name: 'reviewNote',
      type: 'text',
      access: { update: ({ req }) => isEditorOrAdmin(req.user) },
    },
    {
      name: 'autoPublishOnComplete',
      type: 'checkbox',
      defaultValue: false,
      access: {
        create: ({ req }) => isEditorOrAdmin(req.user),
        update: ({ req }) => isEditorOrAdmin(req.user),
      },
      admin: {
        description: 'Admin preset: matches in this competition push to Live automatically on completion without manual review.',
      },
    },
    {
      name: 'anonymizeMinorsPublic',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description: 'Youth/school privacy guardrail: hides individual player names on public match insights.',
      },
    },
    {
      name: 'creditBalance',
      type: 'number',
      min: 0,
      defaultValue: 0,
      access: {
        create: ({ req }) => isEditorOrAdmin(req.user),
        update: ({ req }) => isEditorOrAdmin(req.user),
      },
    },
    {
      name: 'seatQuota',
      type: 'number',
      min: 1,
      defaultValue: 5,
      access: {
        create: ({ req }) => isEditorOrAdmin(req.user),
        update: ({ req }) => isEditorOrAdmin(req.user),
      },
    },
  ],
}