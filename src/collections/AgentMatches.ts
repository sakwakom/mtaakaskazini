/* eslint-disable @typescript-eslint/no-explicit-any */
import { APIError, type CollectionConfig, type Where } from 'payload'
import { isEditorOrAdmin, isAgent } from '../access/roles'
import { MATCH_STATUS_OPTIONS } from '../lib/matchLists'

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)

export const AgentMatches: CollectionConfig = {
  slug: 'agent-matches',
  labels: { singular: 'Agent Match', plural: 'Agent Matches' },
  admin: {
    useAsTitle: 'label',
    defaultColumns: ['label', 'sportKind', 'status', 'liveSyncApproved', 'approvalStatus', 'kickoff'],
    group: 'Data Engine',
  },
  access: {
    read: ({ req }): boolean | Where => {
      const u: any = req.user
      if (isEditorOrAdmin(u)) return true
      if (!u) return false
      return {
        or: [
          { createdBy: { equals: u.id } },
          { homeAgent: { equals: u.id } },
          { awayAgent: { equals: u.id } },
        ],
      }
    },
    create: ({ req }) => isAgent(req.user),
    update: ({ req }): boolean | Where => {
      const u: any = req.user
      if (isEditorOrAdmin(u)) return true
      if (!isAgent(u)) return false
      return {
        or: [
          { createdBy: { equals: u.id } },
          { homeAgent: { equals: u.id } },
          { awayAgent: { equals: u.id } },
        ],
      }
    },
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      async ({ data, originalDoc, req, operation }) => {
        if (!data) return data
        if (operation === 'create' && !idOf(data.createdBy) && (req.user as any)?.id) {
          data.createdBy = (req.user as any).id
        }
        for (const [rel, txt] of [
          ['homeTeam', 'homeName'],
          ['awayTeam', 'awayName'],
        ] as const) {
          const tid = idOf(data[rel])
          if (tid && !data[txt]) {
            const t: any = await req.payload
              .findByID({ collection: 'teams', id: tid, depth: 0, overrideAccess: true })
              .catch(() => null)
            if (t) data[txt] = t.displayName || t.name
          }
        }
        const h = data.homeName ?? originalDoc?.homeName
        const a = data.awayName ?? originalDoc?.awayName
        if (h && a) data.label = `${h} v ${a}`
        return data
      },
    ],
    beforeChange: [
      ({ data, originalDoc, req }) => {
        if (!data) return data
        const nextStatus = data.approvalStatus
        if (
          nextStatus &&
          nextStatus !== originalDoc?.approvalStatus &&
          ['approved', 'rejected'].includes(nextStatus) &&
          !isEditorOrAdmin(req.user)
        ) {
          throw new APIError('Only an editor or admin can approve or reject an Agent Match.', 403)
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'label', type: 'text', admin: { hidden: true } },
    { name: 'sport', type: 'relationship', relationTo: 'sports', required: true, index: true },
    {
      name: 'sportKind',
      type: 'select',
      required: true,
      defaultValue: 'football',
      options: [
        { label: 'Football', value: 'football' },
        { label: 'Rugby', value: 'rugby' },
      ],
    },
    { name: 'kickoff', type: 'date', required: true, index: true },
    { name: 'globalMatch', type: 'relationship', relationTo: 'matches', index: true },
    { name: 'competition', type: 'relationship', relationTo: 'competitions', index: true },
    { name: 'agentCompetition', type: 'relationship', relationTo: 'agent-competitions' as any, index: true },
    {
      name: 'customCompetitionName',
      type: 'text',
      label: 'Custom competition / tournament name',
      admin: {
        description: 'Optional free-text competition label for ad-hoc friendlies or school tournaments.',
      },
    },
    { name: 'homeTeam', type: 'relationship', relationTo: 'teams', index: true },
    { name: 'awayTeam', type: 'relationship', relationTo: 'teams', index: true },
    { name: 'homeName', type: 'text', required: true },
    { name: 'awayName', type: 'text', required: true },
    {
      name: 'collectionMode',
      type: 'select',
      required: true,
      defaultValue: 'single-agent',
      options: [
        { label: 'Single Agent', value: 'single-agent' },
        { label: 'Dual Agent (Home + Away)', value: 'dual-agent' },
      ],
    },
    { name: 'createdBy', type: 'relationship', relationTo: 'users', required: true, index: true },
    { name: 'homeAgent', type: 'relationship', relationTo: 'users', index: true },
    { name: 'awayAgent', type: 'relationship', relationTo: 'users', index: true },
    {
      name: 'liveSyncApproved',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      access: {
        create: ({ req }) => isEditorOrAdmin(req.user),
        update: ({ req }) => isEditorOrAdmin(req.user),
      },
      admin: {
        description: 'When ticked and linked to Global Match, synced events push live to the public site.',
      },
    },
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
    },
    {
      name: 'reviewNote',
      type: 'text',
      access: {
        create: ({ req }) => isEditorOrAdmin(req.user),
        update: ({ req }) => isEditorOrAdmin(req.user),
      },
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'scheduled',
      index: true,
      options: [...MATCH_STATUS_OPTIONS],
    },
    { name: 'currentMinute', type: 'number', min: 0, max: 150, defaultValue: 0 },
    { name: 'homeScore', type: 'number', min: 0, defaultValue: 0 },
    { name: 'awayScore', type: 'number', min: 0, defaultValue: 0 },
    { name: 'homeRoster', type: 'json' },
    { name: 'awayRoster', type: 'json' },
    { name: 'compiledStats', type: 'json' },
    { name: 'lastCompiledAt', type: 'date' },
    { name: 'isSandbox', type: 'checkbox', defaultValue: false, index: true },
    { name: 'filmUrl', type: 'text' },
    { name: 'filmFormation', type: 'text' },
    { name: 'filmNotes', type: 'textarea' },
    { name: 'videoSegments', type: 'json' },
    {
      name: 'homeAttackDirection1H',
      type: 'select',
      defaultValue: 'ltr',
      options: [
        { label: 'Left to Right', value: 'ltr' },
        { label: 'Right to Left', value: 'rtl' },
      ],
    },
    {
      name: 'taggingState',
      type: 'select',
      defaultValue: 'queued',
      index: true,
      options: [
        { label: 'Queued', value: 'queued' },
        { label: 'Being Tagged', value: 'tagging' },
        { label: 'In Review', value: 'in_review' },
        { label: 'Live', value: 'live' },
      ],
    },
    {
      name: 'aiJobStatus',
      type: 'select',
      defaultValue: 'none',
      options: [
        { label: 'None', value: 'none' },
        { label: 'Queued', value: 'queued' },
        { label: 'Running', value: 'running' },
        { label: 'Completed', value: 'completed' },
        { label: 'Failed', value: 'failed' },
      ],
    },
    {
      name: 'assignedAgents',
      type: 'relationship',
      relationTo: 'users',
      hasMany: true,
      admin: {
        description: 'Explicit per-video access grants managed by Super Agent or Admin.',
      },
    },
  ],
}