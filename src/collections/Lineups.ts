/**
 * Lineups.ts
 * The team sheet for one side of one match: formation shape (e.g. 4-3-3), the starting eleven and
 * the substitutes, each a squad player. One record per match per side (a second line-up for the
 * same side is refused). Goalkeeper clean sheets are counted from the starting goalkeeper here.
 * Rules, all checked on save: the player pickers offer only players of the team that is playing
 * on this side (the home team's squad for Home, the away team's for Away); the starting eleven has
 * at most 11 players; a player cannot appear twice (in the starters, or as a starter and a
 * substitute); and the FIRST starting player must be the goalkeeper: their position must be GK, or
 * not entered yet (otherwise "First player must be set as GoalKeeper"). A COMPLETE team sheet has
 * exactly 11 starters and at least 1 substitute: that is required once the "Team sheet complete"
 * box is ticked, and always once the match is live, at half time or finished. Before kickoff a
 * draft with fewer players can be saved, and the line-up shows as Draft. A goalkeeper with no
 * position entered is let through, but is only counted as the goalkeeper for clean sheets once
 * their position is set to GK. Matches that came from the API carry team names only, so the squad
 * filter and the team check apply when the match has the team picked. Staff add and edit; editors
 * can delete. Public can read, so the livescore and match pages can show it later.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { APIError, type CollectionConfig, type Payload } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const GK_MESSAGE = 'First player must be set as GoalKeeper'
const STARTERS = 11
/** A match in one of these statuses has kicked off: its team sheet must be complete. */
const KICKED_OFF = ['live', 'halftime', 'finished']

/** The match (for its status and teams), or null. */
async function matchOf(payload: Payload, matchId: unknown): Promise<any> {
  const id = idOf(matchId)
  if (!id) return null
  return payload
    .findByID({ collection: 'matches', id, depth: 0, overrideAccess: true })
    .catch(() => null)
}

/** Offers only the squad of the team playing on this side. Nothing is offered until it is known. */
const sideSquad = async ({ data, req }: any): Promise<any> => {
  const m = await matchOf(req.payload as Payload, data?.match)
  const team = m ? idOf(data?.side === 'away' ? m.awayTeam : m.homeTeam) : null
  return team ? { team: { equals: team } } : { id: { in: [0] } }
}

export const Lineups: CollectionConfig = {
  slug: 'lineups',
  labels: { singular: 'Lineup', plural: 'Lineups' },
  admin: {
    useAsTitle: 'label',
    defaultColumns: ['label', 'match', 'side', 'formation', 'complete'],
    group: 'Scores',
    description:
      'One lineup per side per match. Pick the match and the side first: the players offered are that team\u2019s squad. A complete team sheet has 11 starters (the first is the goalkeeper) and at least 1 substitute.',
  },
  access: {
    read: () => true,
    create: ({ req }) => isStaff(req.user),
    update: ({ req }) => isStaff(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      async ({ data, originalDoc, req }) => {
        if (!data) return data
        const matchId = data.match ?? originalDoc?.match
        const side = data.side ?? originalDoc?.side
        if (matchId) {
          const m = await matchOf(req.payload as Payload, matchId)
          const team = m ? (side === 'away' ? m.away : m.home) : ''
          const formation = data.formation ?? originalDoc?.formation ?? ''
          const draft = (data.complete ?? originalDoc?.complete) ? '' : ' [draft]'
          data.label = `${team} (${side === 'away' ? 'away' : 'home'}) ${formation}`.trim() + draft
        }
        return data
      },
    ],
    beforeChange: [
      async ({ data, originalDoc, req }) => {
        const payload = req.payload as Payload
        const matchId = idOf(data?.match ?? originalDoc?.match)
        const side = data?.side ?? originalDoc?.side
        const m = await matchOf(payload, matchId)

        // one lineup per side per match
        if (matchId && side) {
          const and: any[] = [{ match: { equals: matchId } }, { side: { equals: side } }]
          if (originalDoc?.id) and.push({ id: { not_equals: originalDoc.id } })
          const dup = await payload.find({
            collection: 'lineups',
            where: { and } as any,
            limit: 1,
            depth: 0,
            overrideAccess: true,
          })
          if (dup.docs.length)
            throw new APIError(
              `This match already has a ${side} lineup. Edit that one instead.`,
              400,
            )
        }

        const starters: any[] =
          data?.starting !== undefined ? data.starting : (originalDoc?.starting ?? [])
        const subs: any[] =
          data?.substitutes !== undefined ? data.substitutes : (originalDoc?.substitutes ?? [])
        const sIds = starters.map((r) => idOf(r?.player)).filter(Boolean)
        const bIds = subs.map((r) => idOf(r?.player)).filter(Boolean)

        if (sIds.length > STARTERS)
          throw new APIError(`A starting eleven has at most ${STARTERS} players.`, 400)
        if (new Set(sIds).size !== sIds.length)
          throw new APIError('A player cannot appear twice in the starting eleven.', 400)
        if (new Set(bIds).size !== bIds.length)
          throw new APIError('A player cannot appear twice among the substitutes.', 400)
        if (sIds.some((id) => bIds.map(String).includes(String(id))))
          throw new APIError('A player cannot be both a starter and a substitute.', 400)

        // a complete team sheet: exactly 11 starters and at least 1 substitute
        const complete = data?.complete !== undefined ? data.complete : originalDoc?.complete
        const mustBeComplete = complete === true || (m && KICKED_OFF.includes(String(m.status)))
        if (mustBeComplete) {
          const problems: string[] = []
          if (sIds.length !== STARTERS)
            problems.push(
              `${sIds.length} starter${sIds.length === 1 ? '' : 's'} (a team sheet needs exactly ${STARTERS})`,
            )
          if (bIds.length < 1)
            problems.push('no substitutes (at least 1 player on the bench is needed)')
          if (problems.length)
            throw new APIError(
              `The team sheet is not complete: it has ${problems.join(' and ')}. ${
                complete === true
                  ? 'Add the missing players, or untick Team sheet complete to save a draft.'
                  : 'The match has kicked off, so the team sheet must be complete.'
              }`,
              400,
            )
        }

        const all = [...sIds, ...bIds]
        if (!all.length) return data
        const found = await payload.find({
          collection: 'squad-players',
          where: { id: { in: all } },
          limit: all.length,
          depth: 0,
          overrideAccess: true,
        })
        const byId = new Map<string, any>((found.docs as any[]).map((p) => [String(p.id), p]))

        // every player must be in the squad of the team playing on this side
        const team = m ? idOf(side === 'away' ? m.awayTeam : m.homeTeam) : null
        if (team)
          for (const id of all) {
            const p = byId.get(String(id))
            if (p && String(idOf(p.team)) !== String(team))
              throw new APIError(
                `${p.name} is not in the squad of the ${side === 'away' ? 'away' : 'home'} team, so cannot be in this lineup.`,
                400,
              )
          }

        // the first starting player is the goalkeeper (position GK, or no position entered yet)
        if (sIds.length) {
          const first = byId.get(String(sIds[0]))
          if (first && first.position && first.position !== 'GK')
            throw new APIError(GK_MESSAGE, 400)
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'label', type: 'text', admin: { hidden: true } },
    { name: 'match', type: 'relationship', relationTo: 'matches', required: true, index: true },
    {
      name: 'side',
      type: 'select',
      required: true,
      options: [
        { label: 'Home', value: 'home' },
        { label: 'Away', value: 'away' },
      ],
    },
    {
      name: 'formation',
      type: 'text',
      label: 'Formation',
      admin: { description: 'The shape, e.g. 4-3-3 or 4-4-2. Leave empty if unknown.' },
    },
    {
      name: 'complete',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      label: 'Team sheet complete',
      admin: {
        description:
          'Tick when the 11 starters and the bench are final. It then needs exactly 11 starters and at least 1 substitute. It is required automatically once the match is live, at half time or finished. Leave it unticked to save a draft before kickoff.',
      },
    },
    {
      name: 'starting',
      type: 'array',
      label: 'Starting eleven',
      maxRows: STARTERS,
      admin: {
        description:
          'Exactly 11 players from this side\u2019s squad for a complete team sheet. The first player must be the goalkeeper (position GK, or no position entered yet). Order the rest as you like.',
      },
      fields: [
        {
          name: 'player',
          type: 'relationship',
          relationTo: 'squad-players',
          required: true,
          filterOptions: sideSquad as any,
        },
      ],
    },
    {
      name: 'substitutes',
      type: 'array',
      label: 'Substitutes (at least 1 for a complete team sheet)',
      admin: { description: 'Players on the bench, from the same squad.' },
      fields: [
        {
          name: 'player',
          type: 'relationship',
          relationTo: 'squad-players',
          required: true,
          filterOptions: sideSquad as any,
        },
      ],
    },
  ],
}
