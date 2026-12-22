/**
 * Lineups.ts
 * The team sheet for one side of one match. A football (and hockey) sheet has a GOALKEEPER box plus up
 * to 10 starting players, so exactly 11 and never a 12th slot; Rugby 15s adds "Players 12 to 15" (5
 * more); rugby 7s and basketball use the starting list and stop at their limit on save. The format
 * (lib/lineupFormats.ts) comes from the competition when left empty. Pickers offer ONLY the squad of
 * the team playing on the chosen side (both teams until a side is chosen; nobody when the team cannot
 * be worked out, with a warning in the terminal), hide anyone already in the sheet, the Goalkeeper
 * box lists only goalkeepers or players with no position yet, and the outfield list hides goalkeepers.
 * A new name typed on a row (or the goalkeeper box) is found in the squad or added to it on save. The
 * same rules are checked again on each field and on save. A COMPLETE sheet has the format's starters
 * and at least 1 substitute (required once ticked, and once the match is live or finished). A new
 * line-up saved with no players copies the team's last played line-up as a draft.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { APIError, type CollectionConfig, type Payload } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { FORMATS, defaultFormat, formatByValue } from '../lib/lineupFormats'
import { lastLineup, draftLineups } from '../lib/lineupCopy'
import { invalidateTeamImporterCache } from '../lib/importer/resilience'
import { MAX_SHIRT_NUMBER, MIN_SHIRT_NUMBER } from '../lib/importer/constants'

const idOf = (v: any): any => (v && typeof v === 'object' ? (v.id ?? v.value) : v)
const GK_MESSAGE = 'First player must be set as GoalKeeper'
const KICKED_OFF = ['live', 'halftime', 'finished']
const asList = (v: any): any[] =>
  Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : []
const rowIds = (rows: any) =>
  asList(rows)
    .map((r: any) => idOf(r?.player))
    .filter(Boolean)
const everyone = (d: any) =>
  [
    idOf(d?.goalkeeper),
    ...rowIds(d?.starting),
    ...rowIds(d?.startingMore),
    ...rowIds(d?.substitutes),
  ].filter(Boolean)
const POSITIONS = ['GK', 'RB', 'CB', 'LB', 'MID', 'LW', 'RW', 'S'].map((p) => ({
  label: p,
  value: p,
}))
const ROLES = [
  { label: 'None', value: 'none' },
  { label: 'Captain (C)', value: 'captain' },
  { label: 'Vice-captain (VC)', value: 'vice-captain' },
]
const norm = (s: unknown) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/\b(fc|sc|afc|f\.c|football club)\b/g, ' ')
    .replace(/[^a-z0-9]/g, '')
const gkShown = (d: any) => !d?.format || formatByValue(d.format)?.gk !== false

async function matchOf(payload: Payload, matchId: unknown): Promise<any> {
  const id = idOf(matchId)
  return id
    ? payload
        .findByID({ collection: 'matches', id, depth: 0, overrideAccess: true })
        .catch(() => null)
    : null
}

/** The team on a side: the picked team, else found by the name on the match ("Tusker FC" finds "Tusker"). */
export async function sideTeam(
  payload: Payload,
  m: any,
  side: unknown,
): Promise<number | string | null> {
  if (!m) return null
  const picked = idOf(side === 'away' ? m.awayTeam : m.homeTeam)
  if (picked) return picked
  const name = String((side === 'away' ? m.away : m.home) ?? '').trim()
  const k = norm(name)
  if (!k) return null
  const word = name.split(/\s+/)[0]
  const r: any = await payload
    .find({
      collection: 'teams',
      where: { or: [{ name: { like: word } }, { displayName: { like: word } }] } as any,
      limit: 50,
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => null)
  return (
    ((r?.docs ?? []) as any[]).find((t) => norm(t.name) === k || norm(t.displayName) === k)?.id ??
    null
  )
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

type Kind = 'gk' | 'start' | 'bench'

const picker =
  (kind: Kind) =>
  async ({ data, siblingData, req }: any): Promise<any> => {
    const payload = req.payload as Payload
    try {
      const m = await matchOf(payload, data?.match)
      const teams: any[] = []
      for (const s of data?.side ? [data.side] : ['home', 'away']) {
        const t = await sideTeam(payload, m, s)
        if (t) teams.push(t)
      }
      if (!teams.length) {
        payload.logger.warn(
          `Lineup picker: no team found for match ${idOf(data?.match) ?? '(not picked yet)'}, side ${data?.side ?? '(not picked yet)'}, so no players are offered. Pick the teams on the match, or type a new name.`,
        )
        return { id: { in: [0] } }
      }
      const mine = kind === 'gk' ? idOf(data?.goalkeeper) : idOf(siblingData?.player)
      const used = everyone(data).filter((id) => String(id) !== String(mine))
      const and: any[] = [{ team: { in: teams } }]
      if (used.length) and.push({ id: { not_in: used } })
      if (kind !== 'bench') {
        const f = await formatOf(payload, m, data?.format)
        if (f.gk && kind === 'gk')
          and.push({ or: [{ position: { equals: 'GK' } }, { position: { exists: false } }] })
        if (f.gk && kind === 'start')
          and.push({ or: [{ position: { not_equals: 'GK' } }, { position: { exists: false } }] })
      }
      return { and }
    } catch (e) {
      payload.logger.error(`Lineup picker: ${String(e)}`)
      return { id: { in: [0] } }
    }
  }

const check =
  (kind: Kind) =>
  async (v: unknown, { data, siblingData, req }: any): Promise<string | true> => {
    const pid = idOf(v)
    const typed = String((kind === 'gk' ? data?.goalkeeperNew : siblingData?.newName) ?? '').trim()
    if (!pid)
      return kind === 'gk' || typed
        ? true
        : 'This slot is empty. Please select a player from the squad dropdown, or type their name in the box.'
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
      if (kind === 'gk' && p.position && p.position !== 'GK') return GK_MESSAGE
      if (kind === 'start' && p.position === 'GK' && (await formatOf(payload, m, data?.format)).gk)
        return `${p.name} is a goalkeeper. You cannot use them as an outfield player. Please move them to the Goalkeeper box.`
      return true
    } catch {
      return true
    }
  }

const rowFields = (kind: Kind): any[] => [
  {
    name: 'player',
    type: 'relationship',
    relationTo: 'squad-players',
    label: 'Player (from squad)',
    filterOptions: picker(kind) as any,
    validate: check(kind) as any,
  },
  {
    type: 'row',
    fields: [
      {
        name: 'shirtNumber',
        type: 'number',
        min: MIN_SHIRT_NUMBER,
        max: MAX_SHIRT_NUMBER,
        label: 'Appearance shirt # (optional)',
        admin: {
          description:
            'Shirt number worn in this specific match appearance (null if omitted; never overwrites historical records).',
        },
      },
      {
        name: 'role',
        type: 'select',
        label: 'Match role',
        defaultValue: 'none',
        options: ROLES,
      },
      {
        name: 'importedRawName',
        type: 'text',
        label: 'Imported source name',
        admin: { readOnly: true },
      },
    ],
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
  const todo = asList(rows).filter((r) => !idOf(r?.player) && String(r?.newName ?? '').trim())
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
      'One lineup per side per match. Pick the match and the side first. Football: the Goalkeeper box plus 10 starting players is exactly 11. Players come from that team\u2019s squad, or type a new name to add the player to the squad. Saving with no players copies the team\u2019s last played line-up as a draft.',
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
        if (operation === 'create' && data.copyFrom) {
          const src: any = await req.payload
            .findByID({
              collection: 'lineups',
              id: idOf(data.copyFrom),
              depth: 0,
              overrideAccess: true,
            })
            .catch(() => null)
          if (src) {
            const clean = (rows: any) =>
              (Array.isArray(rows) ? rows : [])
                .map((r: any) => ({ player: idOf(r.player), role: r.role ?? 'none' }))
                .filter((r: any) => r.player)
            data.goalkeeper = idOf(src.goalkeeper) ?? undefined
            data.starting = clean(src.starting)
            data.startingMore = clean(src.startingMore)
            data.substitutes = clean(src.substitutes)
            data.formation = data.formation || src.formation
            data.format = data.format || src.format
            data.complete = false
          }
          data.copyFrom = null
        }
        const payload = req.payload as Payload
        const matchId = data.match ?? originalDoc?.match
        const side = data.side ?? originalDoc?.side
        const m = matchId ? await matchOf(payload, matchId) : null
        if (m) {
          if (!data.format && !originalDoc?.format) data.format = (await formatOf(payload, m)).value
          if (
            operation === 'create' &&
            !req.context?.skipLineupCopy &&
            !everyone(data).length &&
            !asList(data.starting).some((r: any) => r?.newName) &&
            !data.goalkeeperNew &&
            side
          ) {
            const copy = await lastLineup(payload, m, side)
            if (copy) {
              data.goalkeeper = copy.goalkeeper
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
      async ({ data, originalDoc, req, operation }) => {
        const payload = req.payload as Payload
        const matchId = idOf(data?.match ?? originalDoc?.match)
        const side = data?.side ?? originalDoc?.side
        const m = await matchOf(payload, matchId)
        const fmt = await formatOf(payload, m, data?.format ?? originalDoc?.format)
        const team = await sideTeam(payload, m, side)

        if (data && operation === 'update' && data.revision === undefined) {
          data.revision = Number(originalDoc?.revision ?? 1) + 1
        }

        // typed names (goalkeeper box and rows) become squad players first
        const gkRow: any = {
          player: data?.goalkeeper,
          newName: data?.goalkeeperNew,
          newPosition: 'GK',
        }
        if (data && !idOf(gkRow.player) && String(gkRow.newName ?? '').trim()) {
          await resolveNew(payload, team, [gkRow])
          data.goalkeeper = gkRow.player
        }
        if (data) data.goalkeeperNew = null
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
            req,
            overrideAccess: true,
          })
          if (dup.docs.length)
            throw new APIError(
              `This match already has a ${side} lineup. Edit that one instead.`,
              400,
            )
        }

        const pick = (k: string) => (data?.[k] !== undefined ? data[k] : (originalDoc?.[k] ?? []))
        const gkId = idOf(
          data?.goalkeeper !== undefined ? data.goalkeeper : originalDoc?.goalkeeper,
        )
        const sIds = [
          ...(gkId ? [gkId] : []),
          ...rowIds(pick('starting')),
          ...rowIds(pick('startingMore')),
        ]
        const bIds = rowIds(pick('substitutes'))

        if (sIds.length > fmt.starters)
          throw new APIError(
            `${fmt.label}: a team sheet has at most ${fmt.starters} starters (including the goalkeeper), and ${sIds.length} were added.`,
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
          if (fmt.gk && !gkId) problems.push('no goalkeeper (pick one in the Goalkeeper box)')
          if (sIds.length !== fmt.starters)
            problems.push(
              `${sIds.length} starter${sIds.length === 1 ? '' : 's'} (${fmt.label} needs exactly ${fmt.starters}, goalkeeper included)`,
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
          req,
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
        const g = gkId ? byId.get(String(gkId)) : null
        if (g && g.position && g.position !== 'GK') throw new APIError(GK_MESSAGE, 400)
        return data
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, req }) => {
        const payload = req.payload as Payload
        const m = await matchOf(payload, doc.match)
        if (!m) return
        const team = await sideTeam(payload, m, doc.side)
        if (team) invalidateTeamImporterCache(team)

        // If a lineup is marked complete outside an active import transaction, draft the team's next scheduled match
        if (
          !req.context?.skipLineupCopy &&
          doc.complete === true &&
          (!previousDoc || previousDoc.complete !== true)
        ) {
          if (!team) return
          const nextMatches = await payload.find({
            collection: 'matches',
            where: {
              and: [
                { status: { equals: 'scheduled' } },
                { kickoff: { greater_than: m.kickoff } },
                { or: [{ homeTeam: { equals: team } }, { awayTeam: { equals: team } }] },
              ],
            },
            sort: 'kickoff',
            limit: 1,
            depth: 0,
            overrideAccess: true,
          })
          if (nextMatches.docs.length > 0) {
            await draftLineups(payload, nextMatches.docs[0])
          }
        }
      },
    ],
  },
  fields: [
    { name: 'label', type: 'text', admin: { hidden: true } },
    { name: 'revision', type: 'number', defaultValue: 1, admin: { hidden: true } },
    {
      name: 'copyFrom',
      type: 'relationship',
      relationTo: 'lineups',
      label: 'Copy players from an earlier line-up (same team)',
      admin: {
        description:
          'Pick an earlier line-up of this team, choose the match and side above, then save: the players are copied as a draft. Change what differs, then tick complete.',
      },
    },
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
      name: 'quickEdit',
      type: 'ui',
      admin: { components: { Field: '/components/admin/LineupQuickEdit' } },
    },
    {
      name: 'goalkeeper',
      type: 'relationship',
      relationTo: 'squad-players',
      label: 'Goalkeeper (football and hockey)',
      filterOptions: picker('gk') as any,
      validate: check('gk') as any,
      admin: {
        condition: gkShown,
        description:
          'Lists only this team\u2019s goalkeepers and players with no position yet. Leave empty for sports with no goalkeeper box.',
      },
    },
    {
      type: 'row',
      admin: { condition: gkShown },
      fields: [
        {
          name: 'goalkeeperShirtNumber',
          type: 'number',
          min: MIN_SHIRT_NUMBER,
          max: MAX_SHIRT_NUMBER,
          label: 'Goalkeeper shirt # (optional)',
        },
        {
          name: 'goalkeeperRole',
          type: 'select',
          label: 'Goalkeeper role',
          defaultValue: 'none',
          options: ROLES,
        },
      ],
    },
    {
      name: 'goalkeeperNew',
      type: 'text',
      label: 'Or type a new goalkeeper name',
      admin: {
        condition: gkShown,
        description: 'Added to this team\u2019s squad as a goalkeeper when you save.',
      },
    },
    {
      name: 'starting',
      type: 'array',
      label: 'Starting players (outfield)',
      maxRows: 10,
      admin: {
        description:
          'Up to 10, from this side\u2019s squad, or type a new name. With the goalkeeper this makes the 11. Players already in the sheet are hidden from the list.',
      },
      fields: rowFields('start'),
    },
    {
      name: 'startingMore',
      type: 'array',
      label: 'Players 12 to 15 (Rugby 15s)',
      maxRows: 5,
      admin: {
        condition: (d: any) => d?.format === 'rugby-15',
        description: 'The rest of a rugby 15s starting side.',
      },
      fields: rowFields('start'),
    },
    {
      name: 'substitutes',
      type: 'array',
      label: 'Substitutes (at least 1 for a complete team sheet)',
      admin: {
        description:
          'Players on the bench, from the same squad, or type a new name. Goalkeepers are allowed here.',
      },
      fields: rowFields('bench'),
    },
  ],
}
