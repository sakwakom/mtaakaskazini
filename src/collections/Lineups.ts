/**
 * Lineups.ts
 * The team sheet for one side of one match: formation, starters and substitutes. One record per match
 * per side. The size follows the format (lib/lineupFormats.ts); the starting list holds at most 11,
 * Rugby 15s adds "Players 12 to 15". Each row is a squad player, picked from this side's squad, OR a
 * new name typed on the row: a new name is found in the team squad or added to it on save (with the
 * team's gender and the position chosen). Rules, checked on each player field and again on save: the
 * right team's squad only, nobody twice in the sheet, and in football the first starter is a
 * goalkeeper (GK or no position). The pickers hide players already chosen. If the team cannot be
 * worked out the picker offers every squad player and logs why ("Lineup picker: ..."). A COMPLETE
 * team sheet has the format's starters and at least 1 substitute (required once ticked, and once the
 * match is live or finished). A new line-up saved with no players copies the team's last played
 * line-up as a draft (lib/lineupCopy.ts).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { APIError, type CollectionConfig, type Payload } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { FORMATS, defaultFormat, formatByValue } from '../lib/lineupFormats'
import { lastLineup } from '../lib/lineupCopy'

const idOf = (v: any) => (v && typeof v === 'object' ? v.id || v.value : v)
const GK_MESSAGE = 'First player must be set as GoalKeeper'
const KICKED_OFF = ['live', 'halftime', 'finished']
const ids = (rows: any[]) => (rows ?? []).map((r) => idOf(r?.player)).filter(Boolean)
const everyone = (d: any) => [...ids(d?.starting), ...ids(d?.startingMore), ...ids(d?.substitutes)]
const POSITIONS = ['GK', 'RB', 'CB', 'LB', 'MID', 'LW', 'RW', 'S'].map((p) => ({
  label: p,
  value: p,
}))

async function matchOf(payload: Payload, matchId: unknown): Promise<any> {
  const id = idOf(matchId)
  if (!id) return null
  return payload
    .findByID({ collection: 'matches', id, depth: 0, overrideAccess: true })
    .catch(() => null)
}

/** The team playing on a side: the picked team, else found by the name on the match (name or shown name). */
async function sideTeam(payload: Payload, m: any, side: unknown): Promise<number | string | null> {
  if (!m) return null
  const picked = idOf(side === 'away' ? m.awayTeam : m.homeTeam)
  if (picked) return picked
  const name = String((side === 'away' ? m.away : m.home) ?? '').trim()
  if (!name) return null
  for (const field of ['name', 'displayName']) {
    const r: any = await payload
      .find({
        collection: 'teams',
        where: { [field]: { like: name } } as any,
        limit: 5,
        depth: 0,
        overrideAccess: true,
      })
      .catch(() => null)
    const hit = (r?.docs ?? []).find(
      (t: any) =>
        String(t[field] ?? '')
          .trim()
          .toLowerCase() === name.toLowerCase(),
    )
    if (hit) return hit.id
  }
  return null
}

async function formatOf(payload: Payload, m: any, chosen?: unknown) {
  const own = formatByValue(chosen)
  if (own) return own
  const compId = idOf(m?.competition)
  const comp: any = compId
    ? await payload
        .findByID({ collection: 'competitions', id: compId, depth: 1, overrideAccess: true })
        .catch(() => null)
    : null
  const slug = comp?.sport && typeof comp.sport === 'object' ? comp.sport.slug : ''
  return formatByValue(comp?.lineupFormat) ?? defaultFormat(slug)
}

/** Dropdown: this side's squad, minus players already in the sheet. */
const picker =
  (first: boolean) =>
  async ({ data, siblingData, req }: any): Promise<any> => {
    const matchId = idOf(data?.match)
    if (!matchId) return true

    try {
      const payload = req?.payload as Payload
      let m = null

      // 1. Try to use native API, otherwise fallback to fetch (client-side admin UI)
      if (payload?.findByID) {
        m = await payload.findByID({
          collection: 'matches',
          id: matchId,
          depth: 1,
          overrideAccess: true,
        })
      } else {
        const res = await fetch(`/api/matches/${matchId}?depth=1`, { credentials: 'include' })
        if (res.ok) {
          const json = await res.json()
          m = json.doc || json
        }
      }

      if (!m) return true

      // 2. Resolve the team
      const teams: any[] = []
      for (const s of data?.side ? [data.side] : ['home', 'away']) {
        let teamId = idOf(s === 'away' ? m.awayTeam : m.homeTeam)
        if (!teamId) {
          const name = String((s === 'away' ? m.away : m.home) ?? '').trim()
          if (name) {
            if (payload?.find) {
              const r = await payload.find({
                collection: 'teams',
                where: { name: { equals: name } },
                limit: 1,
                overrideAccess: true,
              })
              teamId = r?.docs?.[0]?.id
            } else {
              const teamRes = await fetch(
                `/api/teams?where[name][equals]=${encodeURIComponent(name)}&limit=1`,
                { credentials: 'include' },
              )
              if (teamRes.ok) {
                const teamJson = await teamRes.json()
                teamId = teamJson?.docs?.[0]?.id
              }
            }
          }
        }
        if (teamId) teams.push(teamId)
      }

      // 3. Build a FLAT query object (prevents Payload Admin from ignoring the filter)
      const where: any = {}

      if (teams.length) where.team = { in: teams }

      const mine = idOf(siblingData?.player)
      const used = everyone(data).filter((id) => String(id) !== String(mine))
      if (used.length) where.id = { not_in: used }

      // 4. Goalkeeper lock
      if (first) {
        const f = await formatOf(payload || ({} as Payload), m, data?.format)
        const rows: any[] = data?.starting ?? []
        const isFirst = rows.length <= 1 || (mine && String(idOf(rows[0]?.player)) === String(mine))

        if (f?.gk && isFirst) {
          where.or = [
            { position: { equals: 'GK' } },
            { position: { equals: 'Goalkeeper' } },
            { position: { equals: 'goalkeeper' } },
            { position: { exists: false } },
            { position: { equals: null } },
          ]
        }
      }

      return Object.keys(where).length ? where : true
    } catch (e) {
      // Prevent crashing the admin UI if something goes wrong
      if (req?.payload?.logger) {
        req.payload.logger.error(`Lineup picker: ${String(e)}`)
      } else {
        console.error(`Lineup picker: ${String(e)}`)
      }
      return true
    }
  }

/** Per-field check: a player or a new name; right team; not twice; goalkeeper first. */
const playerRule =
  (list: 'starting' | 'startingMore' | 'substitutes') =>
  async (v: unknown, { data, siblingData, req, path }: any): Promise<string | true> => {
    const pid = idOf(v)
    if (!pid)
      return String(siblingData?.newName ?? '').trim()
        ? true
        : 'Pick a player from the squad, or type a new name.'
    try {
      const payload = req.payload as Payload
      if (everyone(data).filter((id) => String(id) === String(pid)).length > 1)
        return 'This player is already in the line-up.'
      const p: any = await payload
        .findByID({ collection: 'squad-players', id: pid, depth: 0, overrideAccess: true })
        .catch(() => null)
      if (!p) return true
      const m = await matchOf(payload, data?.match)
      const team = await sideTeam(payload, m, data?.side)
      if (team && String(idOf(p.team)) !== String(team))
        return `${p.name} is not in the squad of the ${data?.side === 'away' ? 'away' : 'home'} team.`
      const key = Array.isArray(path) ? path.join('.') : String(path ?? '')

      if (list === 'starting' && /^starting\.0\./.test(key)) {
        const f = await formatOf(payload, m, data?.format)
        if (f.gk && p.position) {
          const pos = String(p.position).toLowerCase()
          if (pos !== 'gk' && pos !== 'goalkeeper') return GK_MESSAGE
        }
      }
      return true
    } catch {
      return true
    }
  }

const rowFields = (list: 'starting' | 'startingMore' | 'substitutes', first: boolean): any[] => [
  {
    name: 'player',
    type: 'relationship',
    relationTo: 'squad-players',
    label: 'Player (from squad)',
    filterOptions: picker(first) as any,
    validate: playerRule(list) as any,
  },
  {
    type: 'row',
    fields: [
      {
        name: 'newName',
        type: 'text',
        label: 'Or type a new player name',
        admin: {
          description:
            'Not in the list? Type the name. The player is added to this team\u2019s squad when you save.',
        },
      },
      {
        name: 'newPosition',
        type: 'select',
        label: 'Position of the new player',
        options: POSITIONS,
        admin: { condition: (_d: any, s: any) => Boolean(s?.newName) },
      },
    ],
  },
]

/** Turns typed names into squad players of this team (found by name, or created with the team's gender). */
async function resolveNew(payload: Payload, team: unknown, rows: any[] | undefined) {
  const todo = (rows ?? []).filter((r) => !idOf(r?.player) && String(r?.newName ?? '').trim())
  if (!todo.length) return
  if (!team)
    throw new APIError(
      'Pick the teams on the match first, so a new player can be added to the right squad.',
      400,
    )
  const t: any = await payload
    .findByID({ collection: 'teams', id: team as any, depth: 0, overrideAccess: true })
    .catch(() => null)
  const gender = t?.gender === 'women' ? 'female' : t?.gender === 'men' ? 'male' : undefined
  for (const r of todo) {
    const name = String(r.newName).trim().replace(/\s+/g, ' ')
    const found: any = await payload.find({
      collection: 'squad-players',
      where: { and: [{ team: { equals: team } }, { name: { like: name } }] } as any,
      limit: 5,
      depth: 0,
      overrideAccess: true,
    })
    const hit = (found.docs as any[]).find(
      (p) => String(p.name).trim().toLowerCase() === name.toLowerCase(),
    )
    if (hit) r.player = hit.id
    else {
      const made: any = await payload.create({
        collection: 'squad-players',
        data: {
          name,
          team,
          ...(gender ? { gender } : {}),
          ...(r.newPosition ? { position: r.newPosition } : {}),
        } as any,
        overrideAccess: true,
      })
      r.player = made.id
    }
    r.newName = null
    r.newPosition = null
  }
}

export const Lineups: CollectionConfig = {
  slug: 'lineups',
  labels: { singular: 'Lineup', plural: 'Lineups' },
  admin: {
    useAsTitle: 'label',
    defaultColumns: ['label', 'match', 'side', 'formation', 'complete'],
    group: 'Scores',
    description:
      'One lineup per side per match. Pick the match and the side first. Players come from that team\u2019s squad, or type a new name on a row to add the player to the squad. Football has exactly 11 starters (the first is the goalkeeper). Saving with no players copies the team\u2019s last played line-up as a draft.',
  },
  access: {
    read: () => true,
    create: ({ req }) => isStaff(req.user),
    update: ({ req }) => isStaff(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      async ({ data, originalDoc, req, operation }) => {
        if (!data) return data
        const payload = req.payload as Payload
        const matchId = data.match ?? originalDoc?.match
        const side = data.side ?? originalDoc?.side
        const m = matchId ? await matchOf(payload, matchId) : null
        if (m) {
          if (!data.format && !originalDoc?.format) data.format = (await formatOf(payload, m)).value
          if (
            operation === 'create' &&
            !req.context?.skipLineupCopy &&
            !ids(data.starting).length &&
            !ids(data.substitutes).length &&
            !ids(data.startingMore).length &&
            !(data.starting ?? []).some((r: any) => r?.newName) &&
            side
          ) {
            const copy = await lastLineup(payload, m, side)
            if (copy) {
              data.starting = copy.starting
              data.startingMore = copy.startingMore
              data.substitutes = copy.substitutes
              if (!data.formation && copy.formation) data.formation = copy.formation
              data.complete = false
            }
          }
          const team = side === 'away' ? m.away : m.home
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
        const fmt = await formatOf(payload, m, data?.format ?? originalDoc?.format)
        const team = await sideTeam(payload, m, side)

        // typed names become squad players first
        for (const k of ['starting', 'startingMore', 'substitutes'])
          if (Array.isArray(data?.[k])) await resolveNew(payload, team, data[k])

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

        const pick = (k: string) => (data?.[k] !== undefined ? data[k] : (originalDoc?.[k] ?? []))
        const first = ids(pick('starting'))
        const sIds = [...first, ...ids(pick('startingMore'))]
        const bIds = ids(pick('substitutes'))

        if (sIds.length > fmt.starters)
          throw new APIError(
            `${fmt.label}: a team sheet has at most ${fmt.starters} starters, and ${sIds.length} were added.`,
            400,
          )
        if (bIds.length > fmt.maxSubs)
          throw new APIError(
            `${fmt.label}: at most ${fmt.maxSubs} substitutes, and ${bIds.length} were added.`,
            400,
          )
        if (new Set([...sIds, ...bIds].map(String)).size !== sIds.length + bIds.length)
          throw new APIError(
            'A player cannot appear twice in the line-up (starters and substitutes together).',
            400,
          )

        const complete = data?.complete !== undefined ? data.complete : originalDoc?.complete
        if (complete === true || (m && KICKED_OFF.includes(String(m.status)))) {
          const problems: string[] = []
          if (sIds.length !== fmt.starters)
            problems.push(
              `${sIds.length} starter${sIds.length === 1 ? '' : 's'} (${fmt.label} needs exactly ${fmt.starters})`,
            )
          if (bIds.length < 1) problems.push('no substitutes (at least 1 is needed)')
          if (problems.length)
            throw new APIError(
              `The team sheet is not complete: it has ${problems.join(' and ')}. ${complete === true ? 'Add the missing players, or untick Team sheet complete to save a draft.' : 'The match has kicked off, so the team sheet must be complete.'}`,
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
        if (team)
          for (const id of all) {
            const p = byId.get(String(id))
            if (p && String(idOf(p.team)) !== String(team))
              throw new APIError(
                `${p.name} is not in the squad of the ${side === 'away' ? 'away' : 'home'} team, so cannot be in this lineup.`,
                400,
              )
          }
        if (fmt.gk && first.length) {
          const f = byId.get(String(first[0]))
          if (f && f.position) {
            const pos = String(f.position).toLowerCase()
            if (pos !== 'gk' && pos !== 'goalkeeper') throw new APIError(GK_MESSAGE, 400)
          }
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
      name: 'format',
      type: 'select',
      label: 'Team sheet format',
      options: FORMATS.map((x) => ({ label: x.label, value: x.value })),
      admin: {
        description:
          'Filled from the competition when empty. Choose Rugby 15s to get the "Players 12 to 15" list.',
      },
    },
    {
      name: 'formation',
      type: 'text',
      label: 'Formation',
      admin: { description: 'The shape, e.g. 4-3-3. Leave empty if unknown.' },
    },
    {
      name: 'complete',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      label: 'Team sheet complete',
      admin: {
        description:
          'Tick when the starters and the bench are final. Drafts copied from the last line-up stay unticked until you do.',
      },
    },
    {
      name: 'starting',
      type: 'array',
      label: 'Starting players (first is the goalkeeper in football)',
      maxRows: 11,
      admin: {
        description:
          'Up to 11, from this side\u2019s squad, or type a new name. Players already in the sheet are hidden from the list.',
      },
      fields: rowFields('starting', true),
    },
    {
      name: 'startingMore',
      type: 'array',
      label: 'Players 12 to 15 (Rugby 15s)',
      maxRows: 4,
      admin: {
        condition: (d: any) => d?.format === 'rugby-15',
        description: 'The rest of a rugby 15s starting side.',
      },
      fields: rowFields('startingMore', false),
    },
    {
      name: 'substitutes',
      type: 'array',
      label: 'Substitutes (at least 1 for a complete team sheet)',
      admin: { description: 'Players on the bench, from the same squad, or type a new name.' },
      fields: rowFields('substitutes', false),
    },
  ],
}
