/* eslint-disable @typescript-eslint/no-explicit-any */
import { APIError, type CollectionConfig, type Where } from 'payload'
import { isAgent, isEditorOrAdmin } from '../access/roles'

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)

export const MatchEventLedger: CollectionConfig = {
  slug: 'match-event-ledger',
  labels: { singular: 'Match Event Ledger', plural: 'Match Event Ledger' },
  admin: {
    useAsTitle: 'eventUuid',
    defaultColumns: ['eventUuid', 'agentMatch', 'teamSide', 'eventType', 'minute', 'ledgerStatus'],
    group: 'Data Engine',
  },
  access: {
    read: ({ req }): boolean | Where => {
      const u: any = req.user
      if (isEditorOrAdmin(u)) return true
      if (!u) return false
      return { recordedBy: { equals: u.id } }
    },
    create: ({ req }) => isAgent(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => req.user?.role === 'admin',
  },
  hooks: {
    beforeValidate: [
      ({ data, req, operation }) => {
        if (!data) return data
        if (operation === 'create') {
          if (!idOf(data.recordedBy) && (req.user as any)?.id) {
            data.recordedBy = (req.user as any).id
          }
          if (!data.recordedAt) data.recordedAt = new Date().toISOString()
        }
        return data
      },
    ],
    beforeChange: [
      ({ data, operation, req }) => {
        if (operation === 'update' && !req.context?.allowLedgerStatusTransition) {
          throw new APIError('MatchEventLedger is append-only; append an amendment or revoke row instead.', 400)
        }
        return data
      },
    ],
    beforeDelete: [
      ({ req }) => {
        if (!req.context?.allowLedgerPurge || req.user?.role !== 'admin') {
          throw new APIError('MatchEventLedger rows are immutable and cannot be deleted.', 403)
        }
      },
    ],
  },
  fields: [
    { name: 'eventUuid', type: 'text', required: true, unique: true, index: true },
    { name: 'agentMatch', type: 'relationship', relationTo: 'agent-matches' as any, required: true, index: true },
    {
      name: 'sportKind',
      type: 'select',
      required: true,
      options: [
        { label: 'Football', value: 'football' },
        { label: 'Rugby', value: 'rugby' },
      ],
    },
    {
      name: 'teamSide',
      type: 'select',
      required: true,
      options: [
        { label: 'Home', value: 'home' },
        { label: 'Away', value: 'away' },
      ],
    },
    { name: 'playerSlot', type: 'text' },
    { name: 'squadPlayer', type: 'relationship', relationTo: 'squad-players' },
    { name: 'playerName', type: 'text' },
    { name: 'category', type: 'text', required: true, index: true },
    { name: 'eventType', type: 'text', required: true, index: true },
    { name: 'outcome', type: 'text' },
    { name: 'subType', type: 'text' },
    { name: 'secondaryPlayerSlot', type: 'text' },
    { name: 'secondaryPlayerName', type: 'text' },
    { name: 'minute', type: 'number', required: true, min: 0, max: 150 },
    { name: 'second', type: 'number', min: 0, max: 59, defaultValue: 0 },
    {
      name: 'period',
      type: 'select',
      defaultValue: '1H',
      options: [
        { label: '1st Half', value: '1H' },
        { label: '2nd Half', value: '2H' },
        { label: 'Extra Time 1', value: 'ET1' },
        { label: 'Extra Time 2', value: 'ET2' },
      ],
    },
    { name: 'pitchX', type: 'number', min: 0, max: 100 },
    { name: 'pitchY', type: 'number', min: 0, max: 100 },
    {
      name: 'ledgerStatus',
      type: 'select',
      required: true,
      defaultValue: 'resolved',
      index: true,
      options: [
        { label: 'Resolved', value: 'resolved' },
        { label: 'Pending outcome', value: 'pending_outcome' },
        { label: 'Revoked', value: 'revoked' },
      ],
    },
    { name: 'linkedEventUuid', type: 'text', index: true },
    { name: 'revokesEventUuid', type: 'text', index: true },
    { name: 'seq', type: 'number', index: true },
    { name: 'endX', type: 'number', min: 0, max: 100 },
    { name: 'endY', type: 'number', min: 0, max: 100 },
    { name: 'videoStartMs', type: 'number', min: 0 },
    { name: 'videoEndMs', type: 'number', min: 0 },
    { name: 'xgValue', type: 'number', min: 0, max: 1 },
    { name: 'xgModelVersion', type: 'text' },
    { name: 'bbox', type: 'json' },
    { name: 'confidence', type: 'number', min: 0, max: 1 },
    {
      name: 'source',
      type: 'select',
      defaultValue: 'manual',
      options: [
        { label: 'Manual', value: 'manual' },
        { label: 'AI CV', value: 'ai_cv' },
        { label: 'Import', value: 'import' },
      ],
    },
    {
      name: 'verificationStatus',
      type: 'select',
      defaultValue: 'verified',
      options: [
        { label: 'Verified', value: 'verified' },
        { label: 'Suggested', value: 'suggested' },
        { label: 'Rejected', value: 'rejected' },
      ],
    },
    { name: 'supersedesEventUuid', type: 'text', index: true },
    { name: 'note', type: 'text' },
    { name: 'recordedBy', type: 'relationship', relationTo: 'users', required: true, index: true },
    { name: 'recordedAt', type: 'date', required: true },
  ],
}