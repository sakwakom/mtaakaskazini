/**
 * Competitions.ts
 * Leagues and tournaments (one record per season, e.g. "Premier League 2026/27"). Source is
 * Manual (staff enter scores) or API (fetched automatically, with the API-Football league ID).
 * Points for a win and a draw are set here and used by the standings table.
 * Gender decides the gender given to players auto-created from match events, and which teams a
 * match offers (men's teams for a men's competition, women's for a women's one, both for mixed).
 * ORGANISER is the governing body that runs it (FKF, KRU, KBF...): the ticket platform pages use
 * it to group similar competitions, e.g. all FKF leagues together. It is optional; competitions
 * with none are grouped as "Organiser not set". Spell it the same way every time.
 * Staff with the editor or admin role manage competitions; the public can read them.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'
import { FORMATS } from '../lib/lineupFormats'
import { SEASON_OPTIONS } from '../lib/fixedLists'
import { COMPETITION_FORMATS } from '../lib/matchLists'
import { COMPETITION_COUNTRY_OPTIONS, matchCountry } from '../lib/countries'

export const Competitions: CollectionConfig = {
  slug: 'competitions',
  admin: {
    useAsTitle: 'name',
    defaultColumns: [
      'name',
      'season',
      'gender',
      'format',
      'organiser',
      'sport',
      'source',
      'active',
    ],
    listSearchableFields: ['name', 'country', 'organiser'],
    group: 'Scores',
  },
  access: {
    read: () => true,
    create: ({ req }) => isEditorOrAdmin(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (typeof data?.country === 'string' && data.country)
          data.country = matchCountry(data.country) ?? data.country
        if (typeof data?.organiser === 'string')
          data.organiser = data.organiser.trim().replace(/\s+/g, ' ')
        return data
      },
    ],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      admin: { description: 'e.g. Premier League 2026/27, Nairobi County Cup' },
    },
    { name: 'sport', type: 'relationship', relationTo: 'sports', required: true },
    {
      name: 'country',
      type: 'select',
      index: true,
      options: COMPETITION_COUNTRY_OPTIONS,
      admin: {
        description:
          'The country that runs it (Kenya, Tanzania...), or a region for continental and world events (Africa, World).',
      },
    },
    {
      name: 'organiser',
      type: 'text',
      index: true,
      label: 'Organiser (governing body)',
      admin: {
        description:
          'Who runs the competition, e.g. FKF, KRU, KBF. Used to group similar competitions together (all FKF leagues, for example). Spell it the same way every time. Optional.',
      },
    },
    {
      name: 'format',
      type: 'select',
      defaultValue: 'league',
      index: true,
      options: COMPETITION_FORMATS,
    },
    {
      name: 'gender',
      type: 'select',
      defaultValue: 'men',
      index: true,
      options: [
        { label: 'Men', value: 'men' },
        { label: 'Women', value: 'women' },
        { label: 'Mixed', value: 'mixed' },
      ],
      admin: {
        description:
          'Players typed into match events inherit this (men = male, women = female). Mixed leaves gender blank. A match offers only teams of this gender (both for Mixed).',
      },
    },
    {
      name: 'season',
      type: 'select',
      options: SEASON_OPTIONS,
      index: true,
      admin: { description: 'e.g. 2026/27. Used on gate reports and for filtering by season.' },
    },
    {
      name: 'source',
      type: 'select',
      defaultValue: 'manual',
      options: [
        { label: 'Manual (I enter the scores)', value: 'manual' },
        { label: 'API (football, fetched automatically)', value: 'api' },
      ],
    },
    {
      name: 'apiLeagueId',
      type: 'number',
      label: 'API-Football league ID',
      admin: {
        condition: (data) => data?.source === 'api',
        description:
          'Premier League = 39, Champions League = 2. Confirm IDs in your API-Football dashboard.',
      },
    },
    {
      name: 'apiSeason',
      type: 'number',
      label: 'API-Football season (year it starts)',
      admin: {
        condition: (data) => data?.source === 'api',
        description: 'e.g. 2026 for the 2026/27 season. Required so only this season is fetched.',
      },
    },
    { name: 'pointsWin', type: 'number', defaultValue: 3, min: 0, label: 'Points for a win' },
    { name: 'pointsDraw', type: 'number', defaultValue: 1, min: 0, label: 'Points for a draw' },
    {
      name: 'rugbyPoints',
      type: 'group',
      label: 'Rugby bonus points',
      admin: {
        description:
          'Rugby only. Tick Use, then set Points for a win and draw above (KRU: 4 and 2).',
      },
      fields: [
        {
          name: 'enabled',
          type: 'checkbox',
          defaultValue: false,
          label: 'Use rugby bonus points and tie-breaks',
        },
        {
          name: 'bonusTries',
          type: 'number',
          min: 1,
          defaultValue: 4,
          label: 'Tries for the attacking bonus',
          admin: { condition: (_: any, s: any) => s?.enabled === true },
        },
        {
          name: 'bonusTryPoints',
          type: 'number',
          min: 0,
          defaultValue: 1,
          label: 'Points for the attacking bonus',
          admin: { condition: (_: any, s: any) => s?.enabled === true },
        },
        {
          name: 'bonusLossMargin',
          type: 'number',
          min: 0,
          defaultValue: 7,
          label: 'Losing bonus: lose by this many points or fewer',
          admin: { condition: (_: any, s: any) => s?.enabled === true },
        },
        {
          name: 'bonusLossPoints',
          type: 'number',
          min: 0,
          defaultValue: 1,
          label: 'Points for the losing bonus',
          admin: { condition: (_: any, s: any) => s?.enabled === true },
        },
        {
          name: 'walkoverPenalty',
          type: 'number',
          min: 0,
          defaultValue: 2,
          label: 'Points taken from a team that forfeits (walkover)',
          admin: { condition: (_: any, s: any) => s?.enabled === true },
        },
      ],
    },
    {
      name: 'lineupRules',
      type: 'group',
      label: 'Lineup & shirt number rules',
      admin: {
        description:
          'Controls shirt-number enforcement, duplicate jersey numbers, and substitute limits during lineup imports.',
      },
      fields: [
        {
          name: 'shirtNumbersRequired',
          type: 'select',
          defaultValue: 'starters-only',
          label: 'Shirt numbers required',
          options: [
            { label: 'Optional (warnings only)', value: 'none' },
            { label: 'Mandatory for starters only', value: 'starters-only' },
            { label: 'Mandatory for starters and substitutes', value: 'all' },
          ],
        },
        {
          name: 'allowDuplicateShirtNumbers',
          type: 'checkbox',
          defaultValue: false,
          label: 'Allow duplicate shirt numbers in the same lineup',
        },
        {
          name: 'requireCaptain',
          type: 'checkbox',
          defaultValue: false,
          label: 'Warn when no captain (C) is designated',
        },
        {
          name: 'minSubstitutes',
          type: 'number',
          defaultValue: 1,
          min: 0,
          label: 'Minimum substitutes',
        },
        {
          name: 'maxSubstitutes',
          type: 'number',
          min: 1,
          label: 'Maximum substitutes override',
          admin: { description: 'Leave empty to use the sport format default.' },
        },
      ],
    },
    {
      name: 'displayOrder',
      type: 'number',
      min: 1,
      label: 'Livescore order (1 shows first)',
      admin: {
        description:
          'Where this competition sits on Livescores. e.g. KPL 1, FKF WPL 2, NSL 3, WNSL 4, then the divisions. Shared across sports, so Kenya Cup could be 10. Empty goes last.',
      },
    },
    {
      name: 'listing',
      type: 'select',
      defaultValue: 'main',
      index: true,
      label: 'Listing',
      options: [
        { label: 'Main list (official leagues and cups)', value: 'main' },
        { label: 'Other leagues (private and user-created)', value: 'other' },
      ],
      admin: { description: 'Other leagues appear on their own tab on Livescores.' },
    },
    {
      name: 'logo',
      type: 'upload',
      relationTo: 'media',
      label: 'League logo',
      admin: { description: 'Shown next to the competition title on the standings page.' },
    },
    {
      name: 'showTabs',
      type: 'group',
      label: 'Tabs to show on Livescores',
      admin: {
        description:
          'Untick a standings tab when you do not have the data for it. Assists is off until you tick it.',
      },
      fields: [
        {
          name: 'standings',
          type: 'checkbox',
          label: 'Standings',
          defaultValue: true,
          admin: { hidden: true },
        },
        {
          name: 'scorers',
          type: 'checkbox',
          label: 'Show Top scorers (Top try scorers in rugby)',
          defaultValue: true,
        },
        { name: 'assists', type: 'checkbox', label: 'Assists', defaultValue: false },
        {
          name: 'cleansheets',
          type: 'checkbox',
          label: 'Clean sheets',
          defaultValue: true,
          admin: { hidden: true },
        },
        { name: 'gkcleansheets', type: 'checkbox', label: 'Show Goalkeepers', defaultValue: true },
        {
          name: 'fixtures',
          type: 'checkbox',
          label: 'Fixtures',
          defaultValue: true,
          admin: { hidden: true },
        },
        {
          name: 'results',
          type: 'checkbox',
          label: 'Results',
          defaultValue: true,
          admin: { hidden: true },
        },
        {
          name: 'teamstats',
          type: 'checkbox',
          label: 'Team stats',
          defaultValue: true,
          admin: { hidden: true },
        },
        {
          name: 'scorelines',
          type: 'checkbox',
          label: 'Scorelines',
          defaultValue: true,
          admin: { hidden: true },
        },
        {
          name: 'bracket',
          type: 'checkbox',
          label: 'Bracket',
          defaultValue: true,
          admin: { hidden: true },
        },
      ],
    },
    {
      name: 'parent',
      type: 'relationship',
      relationTo: 'competitions',
      index: true,
      label: 'Parent competition (for zones)',
      filterOptions: ({ id }: any) => (id ? { id: { not_equals: id } } : true),
      admin: {
        description:
          'For a league split into zones that are separate competitions here (e.g. WNSL Zone A and Zone B), pick the same parent for each zone. Their tables then show together, one per zone. Leave empty otherwise.',
      },
    },
    {
      name: 'relegatedPositions',
      type: 'text',
      label: 'Relegated positions (this table)',
      admin: {
        description:
          'How many teams go down: 3 means the bottom three. Or exact positions, e.g. 13-14. Highlighted in red on the standings. Set it on each zone separately. Leave empty if none.',
      },
    },
    {
      name: 'lineupFormat',
      type: 'select',
      label: 'Team sheet format',
      options: FORMATS.map((x) => ({ label: x.label, value: x.value })),
      admin: {
        description:
          'How many starters a lineup has. Leave empty to use the sport\u2019s usual format (football 11, rugby 15s, basketball, hockey). Set Rugby 7s or Football 5-a-side here.',
      },
    },
    {
      name: 'series',
      type: 'text',
      index: true,
      label: 'Series (same name every season)',
      admin: {
        description:
          'e.g. Kenya Cup or FKF Division One. Use the exact same text for every season, so a team can be followed across seasons.',
      },
    },
    {
      name: 'tier',
      type: 'number',
      min: 1,
      label: 'Division level',
      admin: {
        description: '1 = top flight, 2 = second division, and so on. Leave empty for cups.',
      },
    },
    {
      name: 'entries',
      type: 'array',
      label: 'Teams in this competition',
      admin: {
        description:
          'Add every team entered this season. Once a competition has teams here, matches can only use these teams. In a cup, tick Eliminated when a team is knocked out: it can then no longer be picked for new matches, and its earlier matches stay.',
      },
      fields: [
        { name: 'team', type: 'relationship', relationTo: 'teams', required: true },
        { name: 'eliminated', type: 'checkbox', defaultValue: false, label: 'Eliminated (cups)' },
        {
          name: 'outRound',
          type: 'text',
          label: 'Out in round (optional)',
          admin: { description: 'e.g. Quarter-final.' },
        },
        {
          name: 'pointsAdjust',
          type: 'number',
          defaultValue: 0,
          label: 'Points adjustment (e.g. -2 for a no-show)',
        },
      ],
    },
    {
      name: 'entryTeams',
      type: 'relationship',
      relationTo: 'teams',
      hasMany: true,
      label: 'Entered teams (pick many)',
      admin: {
        description:
          'Type to search and pick every team entered this season. When set, matches can only use these teams. The older Teams list below is now the manual knock-out override.',
      },
    },
    {
      name: 'eliminationRule',
      type: 'select',
      defaultValue: 'none',
      label: 'Knock-out rule',
      options: [
        { label: 'None (league)', value: 'none' },
        { label: 'Single elimination (any loss is out)', value: 'single-elimination' },
        {
          label: 'Stage then knock-out (groups or league, then cup)',
          value: 'stage-then-knockout',
        },
      ],
    },
    {
      name: 'qualifyPlaces',
      type: 'number',
      min: 1,
      label: 'Teams going through from each group or the league stage',
      admin: { condition: (data: any) => data?.eliminationRule === 'stage-then-knockout' },
    },
    {
      name: 'extraQualifiers',
      type: 'number',
      min: 0,
      label: 'Extra qualifiers (best next-placed teams across groups)',
      admin: { condition: (data: any) => data?.eliminationRule === 'stage-then-knockout' },
    },
    {
      name: 'stageMeetings',
      type: 'number',
      min: 1,
      max: 2,
      defaultValue: 1,
      label: 'Times each pair meets in the stage (1 or 2)',
      admin: { condition: (data: any) => data?.eliminationRule === 'stage-then-knockout' },
    },
    { name: 'active', type: 'checkbox', defaultValue: true, index: true },
    {
      name: 'scope',
      type: 'select',
      defaultValue: 'national',
      index: true,
      label: 'Scope',
      options: [
        { label: "Domestic (a country's league or cup)", value: 'national' },
        { label: 'Continental (AFCON, CAF Champions League...)', value: 'continental' },
        { label: 'World (World Cup...)', value: 'world' },
      ],
      admin: {
        description:
          'Continental and world events stay out of the Kenyan county and domestic pages. Set the Country for a domestic competition (Kenya, Tanzania...).',
      },
    },
    {
      name: 'participants',
      type: 'select',
      defaultValue: 'clubs',
      index: true,
      label: 'Who plays',
      options: [
        { label: 'Clubs', value: 'clubs' },
        { label: 'National teams', value: 'national-teams' },
      ],
    },
    {
      name: 'showInCharts',
      type: 'checkbox',
      defaultValue: true,
      label: 'Show on the analysis pages',
      admin: {
        description:
          'Untick to leave this competition out of the team performance and other analysis pages.',
      },
    },
    {
      name: 'promotedPositions',
      type: 'text',
      label: 'Promoted positions (this table)',
      admin: {
        description:
          'How many teams go up: 2 means the top two. Or exact positions, e.g. 1-2. Shown in green on the standings. Set it on each zone separately. Leave empty if none.',
      },
    },
  ],
}
