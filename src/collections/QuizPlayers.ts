/**
 * QuizPlayers.ts
 * A reader's quiz profile: first and last name, a public username (the only thing shown on
 * leaderboards), a PRIVATE phone number and phone verification fields (used only when SMS
 * is switched on). There is no age limit: players of any age may take part. Players are
 * created only by the website's profile form. Editors and admins can read profiles (to
 * contact prize winners, or a parent or guardian for younger winners); a player can read
 * their own.
 */
import type { CollectionConfig } from 'payload'
import { isAdmin, isEditorOrAdmin } from '../access/roles'
import { COUNTY_OPTIONS } from '../lib/counties'

export const QuizPlayers: CollectionConfig = {
  slug: 'quiz-players',
  labels: { singular: 'Quiz player', plural: 'Quiz players' },
  admin: {
    useAsTitle: 'username',
    defaultColumns: ['username', 'rank', 'streakCount', 'pointsBalance', 'phoneVerified'],
    group: 'Quiz',
  },
  access: {
    read: ({ req: { user } }) =>
      isEditorOrAdmin(user) ? true : user ? { user: { equals: user.id } } : false,
    create: () => false,
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data?.username) data.usernameLower = String(data.username).toLowerCase()
        return data
      },
    ],
  },
  fields: [
    { name: 'user', type: 'relationship', relationTo: 'users', required: true, unique: true },
    { name: 'firstName', type: 'text', required: true },
    { name: 'lastName', type: 'text', required: true },
    { name: 'username', type: 'text', required: true },
    { name: 'usernameLower', type: 'text', unique: true, index: true, admin: { hidden: true } },
    {
      name: 'phone',
      type: 'text',
      required: true,
      unique: true,
      admin: {
        description: 'Private. Used only to contact prize winners (or their parent or guardian).',
      },
    },
    { name: 'phoneVerified', type: 'checkbox', defaultValue: false },
    { name: 'phoneCodeHash', type: 'text', admin: { hidden: true }, access: { read: () => false } },
    { name: 'phoneCodeExpires', type: 'date', admin: { hidden: true }, access: { read: () => false } },
    {
      name: 'rank',
      type: 'select',
      defaultValue: 'kurutu',
      index: true,
      options: [
        { label: 'Kurutu', value: 'kurutu' },
        { label: 'Stude', value: 'stude' },
        { label: 'Master', value: 'master' },
        { label: 'Otero', value: 'otero' },
      ],
    },
    { name: 'streakCount', type: 'number', defaultValue: 0 },
    { name: 'longestStreak', type: 'number', defaultValue: 0 },
    { name: 'lastPlayedDay', type: 'text', index: true },
    { name: 'pointsBalance', type: 'number', defaultValue: 0, label: 'KI Points balance' },
    {
      name: 'badges',
      type: 'array',
      labels: { singular: 'Badge', plural: 'Badges' },
      admin: { description: 'Earned badges persist even if a quiz is retired or closed.' },
      fields: [
        { name: 'code', type: 'text', required: true },
        { name: 'label', type: 'text', required: true },
        { name: 'description', type: 'text' },
        { name: 'awardedAt', type: 'date' },
      ],
    },
    {
      name: 'followers',
      type: 'relationship',
      relationTo: 'quiz-players',
      hasMany: true,
      admin: { description: 'One-way followers of this player profile.' },
    },
    {
      name: 'country',
      type: 'text',
      defaultValue: 'Kenya',
      index: true,
      admin: {
        description: 'User-confirmed country shown in 1v1 Country-vs-Country matches.',
      },
    },
    {
      name: 'county',
      type: 'select',
      options: COUNTY_OPTIONS,
      index: true,
      admin: {
        description:
          'User-confirmed Kenya county used strictly for aggregate County Leaderboards (never exposes individual profiles there).',
      },
    },
    {
      name: 'locationConfirmed',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description: 'True only after the player explicitly confirms their country/county.',
      },
    },
    {
      name: 'eloRating',
      type: 'number',
      defaultValue: 1200,
      admin: { description: '1v1 Elo rating (activates once daily active players threshold is met).' },
    },
    {
      name: 'eloMatches',
      type: 'number',
      defaultValue: 0,
      admin: { description: 'Completed 1v1 Elo-rated matches played.' },
    },
    {
      name: 'soloRating',
      type: 'number',
      defaultValue: 1200,
      index: true,
      admin: { description: 'Difficulty-adjusted site-wide solo skill rating (active from Play #1).' },
    },
    {
      name: 'soloMatches',
      type: 'number',
      defaultValue: 0,
      admin: { description: 'Completed solo-rated quiz attempts.' },
    },
    {
      name: 'birthYear',
      type: 'number',
      min: 1910,
      max: 2100,
      admin: { hidden: true, description: 'Used strictly to classify age band for safeguarding.' },
      access: { read: ({ req }) => isAdmin(req.user) },
    },
    {
      name: 'ageBand',
      type: 'select',
      defaultValue: '18+',
      options: [
        { label: 'Under 13', value: 'under13' },
        { label: '13–17', value: '13-17' },
        { label: '18+', value: '18+' },
      ],
      admin: { description: 'Neutral age band used for Safe Play and safeguarding.' },
    },
    {
      name: 'isMinor',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      admin: { description: 'True for players under 18. Unverified minors are excluded from public leaderboards.' },
    },
    {
      name: 'guardianVerified',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Verified guardian/club authorization allowing opted-in participation.' },
    },
    {
      name: 'guardianTeam',
      type: 'relationship',
      relationTo: 'teams',
      admin: { description: 'Optional youth club or guardian-managed team link.' },
    },
    {
      name: 'publicLeaderboardOptIn',
      type: 'checkbox',
      defaultValue: true,
      index: true,
      admin: { description: 'False by default for minors. Controls visibility on public leaderboards and Elo.' },
    },
  ],
}
