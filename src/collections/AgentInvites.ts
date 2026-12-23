/* eslint-disable @typescript-eslint/no-explicit-any */
import crypto from 'node:crypto'
import { APIError, type CollectionConfig, type Where } from 'payload'
import { isEditorOrAdmin, isSuperAgent } from '../access/roles'
import { validateMinorInviteRequirement } from '../lib/dataEngine/minorSafeguarding'

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)

export const AgentInvites: CollectionConfig = {
  slug: 'agent-invites',
  labels: { singular: 'Agent Invite', plural: 'Agent Invites' },
  admin: {
    useAsTitle: 'token',
    defaultColumns: ['roleToGrant', 'team', 'teamName', 'status', 'createdBy', 'expiresAt'],
    group: 'Data Engine',
  },
  access: {
    read: ({ req }): boolean | Where => {
      const u: any = req.user
      if (isEditorOrAdmin(u)) return true
      if (!u) return false
      return { createdBy: { equals: u.id } }
    },
    create: ({ req }) => isSuperAgent(req.user),
    update: ({ req }): boolean | Where => {
      const u: any = req.user
      if (isEditorOrAdmin(u)) return true
      if (!isSuperAgent(u)) return false
      return { createdBy: { equals: u.id } }
    },
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      ({ data, req, operation }) => {
        if (!data) return data
        if (operation === 'create') {
          if (!idOf(data.createdBy) && (req.user as any)?.id) {
            data.createdBy = (req.user as any).id
          }
          if (!data.token) {
            data.token = crypto.randomBytes(24).toString('hex')
          }
        }
        if (data.invitedEmail && typeof data.invitedEmail === 'string') {
          data.invitedEmail = data.invitedEmail.trim().toLowerCase()
        }
        const check = validateMinorInviteRequirement({
          canViewMinors: Boolean(data.canViewMinors),
          invitedEmail: data.invitedEmail,
          requireEmailAlways: process.env.REQUIRE_INVITE_EMAIL === 'true',
        })
        if (!check.ok) {
          throw new APIError(check.error, 400)
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'token', type: 'text', required: true, unique: true, index: true },
    {
      name: 'roleToGrant',
      type: 'select',
      required: true,
      defaultValue: 'team-agent',
      options: [
        { label: 'Team Agent', value: 'team-agent' },
        { label: 'Super Agent', value: 'super-agent' },
        { label: 'Individual Agent', value: 'individual-agent' },
        { label: 'Player Viewer', value: 'player-viewer' },
      ],
    },
    { name: 'team', type: 'relationship', relationTo: 'teams', index: true },
    { name: 'teamName', type: 'text' },
    { name: 'agentCompetition', type: 'relationship', relationTo: 'agent-competitions' as any, index: true },
    {
      name: 'accessScope',
      type: 'select',
      defaultValue: 'all',
      options: [
        { label: 'All Competition Matches', value: 'all' },
        { label: 'Team Matches Only', value: 'team' },
        { label: 'Selected Videos Only', value: 'selected-matches' },
      ],
    },
    {
      name: 'allowedMatches',
      type: 'relationship',
      relationTo: 'agent-matches' as any,
      hasMany: true,
      admin: {
        description: 'Optional allowlist restricting the invited Team Agent to specific match videos.',
      },
    },
    { name: 'createdBy', type: 'relationship', relationTo: 'users', required: true, index: true },
    { name: 'invitedEmail', type: 'email', index: true },
    {
      name: 'canViewMinors',
      type: 'checkbox',
      defaultValue: false,
      label: 'Authorize internal under-18 (youth) player access',
      admin: {
        description:
          'Strictly requires an invited email. Grants the signed-up recipient internal-only access to under-18 records for the scoped team.',
      },
    },
    {
      name: 'emailStatus',
      type: 'select',
      defaultValue: 'pending',
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Sent', value: 'sent' },
        { label: 'Not configured', value: 'not_configured' },
        { label: 'Failed', value: 'failed' },
      ],
      admin: { readOnly: true },
    },
    { name: 'emailSentAt', type: 'date', admin: { readOnly: true } },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'pending',
      index: true,
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Accepted', value: 'accepted' },
        { label: 'Revoked', value: 'revoked' },
        { label: 'Expired', value: 'expired' },
      ],
    },
    { name: 'acceptedBy', type: 'relationship', relationTo: 'users' },
    { name: 'acceptedAt', type: 'date' },
    { name: 'expiresAt', type: 'date' },
  ],
}