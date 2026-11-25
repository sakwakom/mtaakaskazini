/**
 * Matches.ts
 * Fixtures and results, and the one place everything about a match is entered. DETAILS: competition,
 * group, round or gameweek (required for league, cup and tournament matches), home and away teams
 * (picked from Teams: only teams of the competition's sport AND gender are offered, so a men's
 * competition offers men's teams and a women's competition women's teams; a mixed competition
 * offers both), kickoff, neutral venue, leg (1 or 2 of a two-legged tie), a FIXTURE NOTE
 * (pre-match information that disappears from the fixture at kickoff) and the result NOTE. The
 * SPORT of a match is copied from its competition on every save (read-only), so the Matches list
 * can be filtered by sport. CREATED BY is set when the match is created: editors and admins can
 * edit any match, other staff only the matches they created (a match with no creator can be
 * edited by any staff, so nobody is locked out); the creator ends the match and enters the score
 * when the API is not used. A FINISHED match must have BOTH scores: if the status is Finished and
 * one or both scores are missing, each missing score shows an error and the match is not saved
 * (a score of 0 counts as entered). A NEUTRAL match is played at neither team's ground: home and
 * away stay as listed, and stadium usage counts it as use of the stadium but not as the home
 * team's home ground. GATE AND TICKETS: free entry, stadium (mandatory, picked from Stadiums), the
 * VENUE HIRE COST for this match (copied from the stadium's rate when the match is saved,
 * editable; a minimum spend), the three ticket tiers, an EARLY BIRD and a FLASH SALE offer (price,
 * tier, open and close time, number offered), totals, how tickets were sold, platform, ticket link
 * and the collection (typed with commas; staff-only). EVENTS: goals, penalties and cards. The team
 * is picked from the match's two teams, the player from that team's squad, or a new name is typed
 * and added to that squad (the new player takes the team's gender, men's team = male, women's
 * team = female; the competition's gender is the fallback for a team with no gender yet).
 * OFFICIALS: referee and assistants from the Referees list. A FINISHED match with a collection
 * gets a linked Gate report automatically. "Lock score" stops the API overwriting manual edits;
 * "Goals saved" is set by the API job. The home and away text fields are filled from the teams and
 * are what the rest of the site reads. API matches carry the text only.
 * HOME GROUND: the moment the home team is picked on the form, the Stadium is filled with that
 * team's home ground (components/admin/HomeGroundAutofill); on save an empty stadium is also filled
 * from the home team's ground. A walkover (Result type) with "Team that did not show" set fills the
 * awarded scoreline when both scores are empty: rugby 28-0 (4 tries to the winner), football 2-0.
 * Rules: a stadium cannot host two matches at the same kickoff time (postponed matches do not
 * count, and the placeholder ground "Ground to be confirmed" is exempt); a team can only play in
 * competitions of its own sport and gender (teams with no sport or gender set yet are allowed until
 * they are backfilled); a finished match needs both scores; API matches are exempt from the stadium
 * and round rules. Scripts that fix old data can set req.context.skipStadiumCheck (skips the
 * stadium and round rules), req.context.skipClashCheck (skips the same-kickoff rule),
 * req.context.skipSportCheck (skips the sport and gender rules) and req.context.skipScoreCheck
 * (skips the finished-needs-scores rule).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { APIError, type CollectionConfig, type Payload, type Where } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { gateDetailFieldsFor } from '../lib/gateFields'
import { syncGateReport } from '../lib/gateSync'
import {
  ASSIST_TYPES,
  EVENT_TYPES,
  EVENTS_FOR_SPORT,
  LEGACY_EVENT_TYPES,
  OFFICIAL_ROLES,
  sportKind,
} from '../lib/matchLists'
import { PERIOD_OPTIONS, STAT_OPTIONS } from '../lib/matchStats'
import { formatMoney, parseMoney } from '../lib/money'
import { promoFields } from '../lib/promoFields'
import { ROUND_OPTIONS, ROUND_VALUES } from '../lib/fixedLists'
import { draftLineups } from '../lib/lineupCopy'

const staffOnly = {
  read: ({ req }: any) => isStaff(req.user),
  create: ({ req }: any) => isStaff(req.user),
  update: ({ req }: any) => isStaff(req.user),
}

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const same = (a: any, b: any) => a != null && b != null && String(idOf(a)) === String(idOf(b))
const sportName = (s: any) => (s && typeof s === 'object' ? String(s.name ?? '') : '')
const isBlank = (v: unknown) => v === null || v === undefined || v === ''
/** New matches start at 3 PM Nairobi (12:00 UTC) so the picker opens near the usual kickoff. */
const kickoffDefault = () => {
  const d = new Date()
  d.setUTCHours(12, 0, 0, 0)
  return d.toISOString()
}
const rateOf = (s: any): number | null => (typeof s?.hireCost === 'number' ? s.hireCost : null)
/** The team gender a competition allows: men -> men, women -> women, mixed or unset -> any. */
const teamGenderOf = (comp: any): 'men' | 'women' | null =>
  comp?.gender === 'men' ? 'men' : comp?.gender === 'women' ? 'women' : null
const GENDER_WORD = (g: string) => (g === 'women' ? "women's" : "men's")

// Events: offer only the two teams of this match.
const matchTeams = ({ data }: any) => {
  const ids = [idOf(data?.homeTeam), idOf(data?.awayTeam)].filter(Boolean)
  return { id: { in: ids.length ? ids : [0] } }
}
// Events: offer only the players of the team chosen on the same row.
const teamSquad = ({ data, siblingData }: any) => {
  const team = idOf(siblingData?.teamRef) || 0
  if (siblingData?.type !== 'second-yellow') return { team: { equals: team } }
  // a second yellow: only this team's players who already have a yellow in this match (cardSquad)
  const ids = (data?.events ?? [])
    .filter((r: any) => r?.type === 'yellow' && String(idOf(r.teamRef)) === String(team))
    .map((r: any) => idOf(r.playerRef))
    .filter(Boolean)
  return { and: [{ team: { equals: team } }, { id: { in: ids.length ? ids : [0] } }] }
}

/**
 * Home and away: offer only teams of the competition's sport AND gender. A men's competition offers
 * men's teams, a women's competition women's teams, and a mixed competition both. A team with no
 * sport or no gender set yet stays available until it is backfilled. Nothing is offered until the
 * competition is picked.
 */
/** Field-level team validation: catches sport/gender mismatch on save. */
const teamRule =
  (which: 'home' | 'away') =>
  async (v: unknown, { siblingData, req, id, operation }: any): Promise<string | true> => {
    if (!v || req?.context?.skipSportCheck) return true
    const teamId = idOf(v)
    let compId = idOf(siblingData?.competition)
    if (operation === 'update' && id && compId === undefined) {
      const cur = await savedMatch(req, id)
      compId = idOf(cur?.competition)
    }
    if (!compId) return true // competition field reports its own error
    const payload = req.payload as Payload
    const comp: any = await payload
      .findByID({ collection: 'competitions', id: compId, depth: 1, overrideAccess: true })
      .catch(() => null)
    const team: any = await payload
      .findByID({ collection: 'teams', id: teamId, depth: 1, overrideAccess: true })
      .catch(() => null)
    if (!comp || !team) return true
    const compSport = idOf(comp.sport)
    const teamSport = idOf(team.sport)
    if (compSport && teamSport && String(compSport) !== String(teamSport)) {
      return `${team.name} is a ${sportName(team.sport) || 'different-sport'} team, but ${comp.name} is a ${sportName(comp.sport) || 'different-sport'} competition.`
    }
    const compGender = teamGenderOf(comp)
    if (
      compGender &&
      (team.gender === 'men' || team.gender === 'women') &&
      team.gender !== compGender
    ) {
      return `${team.name} is a ${GENDER_WORD(team.gender)} team, but ${comp.name} is a ${GENDER_WORD(compGender)} competition.`
    }
    return true
  }

/** Entered teams as rows {team, eliminated}: entryTeams when set (minus teams ticked Eliminated in the older entries list), else the older entries rows. */
const enteredRows = (comp: any): any[] => {
  const manual: any[] = Array.isArray(comp?.entries) ? comp.entries : []
  const picked: any[] = (Array.isArray(comp?.entryTeams) ? comp.entryTeams : []).map((t: any) => idOf(t)).filter(Boolean)
  if (!picked.length) return manual
  const out = new Set(manual.filter((e) => e?.eliminated).map((e) => String(idOf(e?.team))))
  return picked.map((id) => ({ team: id, eliminated: out.has(String(id)) }))
}

const sportTeams = async ({ data, req }: any): Promise<any> => {
  const compId = idOf(data?.competition)
  if (!compId) return { id: { in: [0] } }
  const comp: any = await (req.payload as Payload)
    .findByID({ collection: 'competitions', id: compId, depth: 0, overrideAccess: true })
    .catch(() => null)
  const and: any[] = []
  const sport = idOf(comp?.sport)
  if (sport) and.push({ or: [{ sport: { equals: sport } }, { sport: { exists: false } }] })
  const gender = teamGenderOf(comp)
  if (gender) and.push({ or: [{ gender: { equals: gender } }, { gender: { exists: false } }] })
  const entered: any[] = enteredRows(comp)
  if (entered.length) {
    const ids = entered
      .filter((e) => !e?.eliminated)
      .map((e) => idOf(e.team))
      .filter(Boolean)
    and.push({ id: { in: ids.length ? ids : [0] } })
  }
  return and.length ? { and } : true
}

const clock = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Nairobi',
  })

/** The saved version of a match (for partial updates), or null. */
async function savedMatch(req: any, id: unknown): Promise<any> {
  if (!id) return null
  return (req.payload as Payload)
    .findByID({ collection: 'matches', id: id as any, depth: 0, overrideAccess: true })
    .catch(() => null)
}

/**
 * Copies the stadium's hire cost onto the match, so history stays right when the rate changes
 * later. A cost typed on the match is kept. If the match moves to another ground and still holds
 * an untouched copy of the old ground's rate, it takes the new ground's rate.
 */
async function snapshotHire(data: any, originalDoc: any, req: any) {
  const stadiumId = idOf(data.stadium !== undefined ? data.stadium : originalDoc?.stadium)
  if (!stadiumId) return
  const payload = req.payload as Payload
  const get = (id: unknown) =>
    payload
      .findByID({ collection: 'stadiums', id: id as any, depth: 0, overrideAccess: true })
      .catch(() => null) as Promise<any>
  const current = data.venueHireCost !== undefined ? data.venueHireCost : originalDoc?.venueHireCost
  const next = await get(stadiumId)
  if (isBlank(current)) {
    const r = rateOf(next)
    if (r !== null) data.venueHireCost = r
    return
  }
  const before = idOf(originalDoc?.stadium)
  if (before && String(before) !== String(stadiumId)) {
    const prev = await get(before)
    if (rateOf(prev) !== null && Number(current) === rateOf(prev)) data.venueHireCost = rateOf(next)
  }
}

/**
 * A finished match needs both scores. The rule runs on the score field being checked and looks at
 * the status and the other score (from the form, or the saved match for a partial update), so each
 * missing score shows its own error. A score of 0 is a score.
 */
const scoreRule =
  (which: 'home' | 'away') =>
  async (v: unknown, { siblingData, req, id, operation }: any): Promise<string | true> => {
    if (req?.context?.skipScoreCheck) return true
    let status = siblingData?.status
    if (operation === 'update' && id && status === undefined) {
      const cur = await savedMatch(req, id)
      status = cur?.status
    }
    if (status !== 'finished') return true
    if (!isBlank(v))
      return Number.isFinite(Number(v)) && Number(v) >= 0 ? true : 'Enter a score of 0 or more.'
    // a partial update that does not send the score keeps the saved one
    if (operation === 'update' && id && v === undefined) {
      const cur = await savedMatch(req, id)
      if (!isBlank(cur?.[`${which}Score`])) return true
    }
    return `Enter the ${which} score. A finished match needs both scores (enter 0 if it did not score).`
  }

/** Round or gameweek: required for league, cup and tournament matches (friendlies and API matches excepted). */
async function roundRule(
  v: unknown,
  { siblingData, req, id, operation }: any,
): Promise<string | true> {
  if (String(v ?? '').trim())
    return siblingData?.apiFixtureId ||
      req?.context?.skipStadiumCheck ||
      ROUND_VALUES.includes(String(v))
      ? true
      : 'Pick the round or gameweek from the list.'
  if (siblingData?.apiFixtureId || req?.context?.skipStadiumCheck) return true
  let competition = idOf(siblingData?.competition)
  if (operation === 'update' && id) {
    const cur = await savedMatch(req, id)
    if (cur?.apiFixtureId) return true
    // a partial update that does not touch the round keeps the saved one
    if (v === undefined && String(cur?.round ?? '').trim()) return true
    if (competition === undefined) competition = idOf(cur?.competition)
  }
  if (!competition) return true // the competition field reports its own error
  const comp: any = await (req.payload as Payload)
    .findByID({ collection: 'competitions', id: competition, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!comp || comp.format === 'friendly') return true
  return 'Enter the round or gameweek. It is required for league, cup and tournament matches.'
}

/** A stadium cannot host two matches at the same kickoff time (same minute). */
async function kickoffRule(
  v: unknown,
  { siblingData, req, id, operation }: any,
): Promise<string | true> {
  if (!v) return operation === 'update' ? true : 'Pick the kickoff date and time.'
  if (req?.context?.skipClashCheck) return true
  let stadium = idOf(siblingData?.stadium)
  let status = siblingData?.status
  if (operation === 'update' && id && (stadium === undefined || status === undefined)) {
    const cur = await savedMatch(req, id)
    if (stadium === undefined) stadium = idOf(cur?.stadium)
    if (status === undefined) status = cur?.status
  }
  if (!stadium || status === 'postponed') return true
  {
    const ph: any = await (req.payload as Payload)
      .findByID({ collection: 'stadiums', id: stadium, depth: 0, overrideAccess: true })
      .catch(() => null)
    if (String(ph?.name ?? '').startsWith('Ground to be confirmed')) return true // placeholder ground: many matches share it
  }
  const t = new Date(String(v)).getTime()
  if (Number.isNaN(t)) return true
  const start = Math.floor(t / 60000) * 60000
  const and: any[] = [
    { stadium: { equals: stadium } },
    { kickoff: { greater_than_equal: new Date(start).toISOString() } },
    { kickoff: { less_than: new Date(start + 60000).toISOString() } },
    { status: { not_equals: 'postponed' } },
  ]
  if (id) and.push({ id: { not_equals: id } })
  const res: any = await (req.payload as Payload).find({
    collection: 'matches',
    where: { and } as any,
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const hit = res.docs?.[0]
  if (!hit) return true
  const st: any = await (req.payload as Payload)
    .findByID({ collection: 'stadiums', id: stadium, depth: 0, overrideAccess: true })
    .catch(() => null)
  const other = hit.label || `${hit.home ?? ''} v ${hit.away ?? ''}`.trim()
  return `${st?.name ?? 'This stadium'} already has a match at ${clock(String(v))} (${other}). A stadium cannot host two matches at the same kickoff time.`
}

/** League matches are not played at neutral venues. */
const neutralRule = async (v: unknown, { siblingData, req, id }: any): Promise<string | true> => {
  if (!v || req?.context?.skipStadiumCheck) return true
  let competition = idOf(siblingData?.competition)
  if (!competition && id) competition = idOf((await savedMatch(req, id))?.competition)
  if (!competition) return true
  const comp: any = await (req.payload as Payload)
    .findByID({ collection: 'competitions', id: competition, depth: 0, overrideAccess: true })
    .catch(() => null)
  return comp?.format === 'league'
    ? 'League matches are not played at neutral venues. Untick Neutral venue.'
    : true
}
// the stadium is the first gate field; the venue hire cost is placed right after it
const [stadiumField, ...gateRest] = gateDetailFieldsFor(true)

/** The ground a team uses as home (Stadium "Home teams"): the only one, else the one it last played at as home. */
async function homeGround(req: any, teamId: unknown): Promise<number | string | null> {
  const id = idOf(teamId)
  if (!id) return null
  const payload = req.payload as Payload
  const found: any = await payload
    .find({
      collection: 'stadiums',
      where: { and: [{ homeTeams: { equals: id } }, { active: { not_equals: false } }] } as any,
      sort: 'name',
      limit: 20,
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => null)
  const list: any[] = found?.docs ?? []
  if (!list.length) return null
  if (list.length === 1) return list[0].id
  const last: any = await payload
    .find({
      collection: 'matches',
      where: {
        and: [
          { homeTeam: { equals: id } },
          { stadium: { in: list.map((s) => s.id) } },
          { isNeutral: { not_equals: true } },
        ],
      } as any,
      sort: '-kickoff',
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => null)
  return idOf(last?.docs?.[0]?.stadium) ?? list[0].id
}

/** Free entry means no tickets are sold: hide the ticket platform and link on the form. */
const FREE_HIDES = new Set(['ticketPlatform', 'ticketUrl', 'saleChannel'])
function hideWhenFree(fields: any[]): any[] {
  return fields.map((f: any) => {
    let g = f
    if (f.name && FREE_HIDES.has(f.name)) {
      const prev = f.admin?.condition
      g = {
        ...f,
        admin: {
          ...(f.admin ?? {}),
          condition: (d: any, s: any, c: any) => !d?.freeEntry && (prev ? prev(d, s, c) : true),
        },
      }
    }
    if (Array.isArray(g.fields)) g = { ...g, fields: hideWhenFree(g.fields) }
    return g
  })
}

// the stadium stays required, but an empty one is filled from the home team's ground on save
const stadiumAuto: any = {
  ...(stadiumField as any),
  validate: async (v: unknown, args: any) => {
    if (v) return true
    const s = args?.siblingData
    if (!s?.isNeutral && !s?.apiFixtureId && (await homeGround(args.req, s?.homeTeam))) return true
    const base = (stadiumField as any).validate
    return base ? base(v, args) : 'Pick the stadium.'
  },
}

export const Matches: CollectionConfig = {
  slug: 'matches',
  labels: { singular: 'Match', plural: 'Matches' },
  admin: {
    useAsTitle: 'label',
    defaultColumns: ['label', 'competition', 'status', 'homeScore', 'awayScore', 'kickoff'],
    group: 'Scores',
    components: {
      beforeList: ['/components/admin/QuickFixtureImporter#QuickFixtureImporter'],
    },
  },
  access: {
    read: () => true,
    create: ({ req }) => isStaff(req.user),
    update: ({ req }): boolean | Where => {
      const u: any = req.user
      if (!isStaff(u)) return false
      if (isEditorOrAdmin(u)) return true
      // other staff: the matches they created, and older matches that have no creator
      return { or: [{ createdBy: { equals: u?.id } }, { createdBy: { exists: false } }] }
    },
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      async ({ data, originalDoc, req, operation }) => {
        if (!data) return data
        // who created the match (the creator ends it and enters the score when the API is not used)
        if (operation === 'create' && !idOf(data.createdBy) && (req.user as any)?.id)
          data.createdBy = (req.user as any).id
        // the sport of a match is the sport of its competition (read-only, for filtering lists)
        const compId = idOf(data.competition ?? originalDoc?.competition)
        if (compId) {
          const comp: any = await req.payload
            .findByID({ collection: 'competitions', id: compId, depth: 0, overrideAccess: true })
            .catch(() => null)
          const sid = idOf(comp?.sport)
          if (sid) data.sport = sid
        }
        // picked teams fill the home/away text that the rest of the site reads
        for (const [rel, text] of [
          ['homeTeam', 'home'],
          ['awayTeam', 'away'],
        ] as const) {
          const id = idOf(data[rel])
          if (!id) continue
          const t: any = await req.payload
            .findByID({ collection: 'teams', id, depth: 0, overrideAccess: true })
            .catch(() => null)
          if (t) data[text] = t.displayName || t.name
        }
        const home = data.home ?? originalDoc?.home
        const away = data.away ?? originalDoc?.away
        if (home && away) data.label = `${home} v ${away}`
        if (data.freeEntry) {
          data.tickets = [] // a free game has no price list
          data.ticketPlatform = null // and no ticket platform or link
          data.ticketUrl = null
        }
        if (data.gateCollectionInput !== undefined) {
          const typed = String(data.gateCollectionInput ?? '').trim()
          data.gateCollection = typed ? parseMoney(typed) : null
        }
        // a ticket offer with no price is no offer: clear the rest of it
        for (const k of ['earlyBird', 'flashSale'] as const) {
          const g = data[k]
          if (g && typeof g === 'object' && isBlank(g.price))
            data[k] = {
              price: null,
              appliesTo: null,
              opensAt: null,
              closesAt: null,
              quantity: null,
              sold: null,
            }
        }
        // the stadium's hire cost is copied onto the match
        if (
          !idOf(data.stadium ?? originalDoc?.stadium) &&
          !(data.isNeutral ?? originalDoc?.isNeutral) &&
          !data.apiFixtureId &&
          !originalDoc?.apiFixtureId
        ) {
          const g = await homeGround(req, data.homeTeam ?? originalDoc?.homeTeam)
          if (g) data.stadium = g
        }
        // un-ticking free use gives the stadium's rate back; the owner team at home, or free use, means no hire cost
        if (
          originalDoc?.freeVenueUse &&
          data.freeVenueUse === false &&
          Number(data.venueHireCost ?? originalDoc?.venueHireCost) === 0
        )
          data.venueHireCost = null
        await snapshotHire(data, originalDoc, req)
        {
          const free =
            data.freeVenueUse !== undefined ? data.freeVenueUse : originalDoc?.freeVenueUse
          const sid = idOf(data.stadium ?? originalDoc?.stadium)
          const homeId = idOf(data.homeTeam ?? originalDoc?.homeTeam)
          let owned = false
          if (!free && sid && homeId) {
            const st: any = await req.payload
              .findByID({ collection: 'stadiums', id: sid, depth: 0, overrideAccess: true })
              .catch(() => null)
            owned = [st?.ownerTeam, ...(st?.ownerTeams ?? [])]
              .map(idOf)
              .filter(Boolean)
              .some((o: any) => String(o) === String(homeId))
          }
          if (free || owned) data.venueHireCost = 0
        }
        // walkover: the side that did not show loses by the awarded scoreline (rugby 28-0 with 4 tries to the winner, football 2-0). Entered scores are never overwritten.
        {
          const d: any = data
          if ((d.resultType ?? originalDoc?.resultType) === 'walkover') {
            const absent = d.walkoverTeam ?? (originalDoc as any)?.walkoverTeam
            if (absent === 'home' || absent === 'away') {
              const cid = idOf(d.competition ?? originalDoc?.competition)
              const cmp: any = cid
                ? await req.payload
                    .findByID({
                      collection: 'competitions',
                      id: cid,
                      depth: 1,
                      overrideAccess: true,
                    })
                    .catch(() => null)
                : null
              const slug =
                cmp?.sport && typeof cmp.sport === 'object' ? String(cmp.sport.slug ?? '') : ''
              const isRugby = /rugby/i.test(slug)
              const award = isRugby ? 28 : 2
              const hsc = d.homeScore !== undefined ? d.homeScore : originalDoc?.homeScore
              const asc = d.awayScore !== undefined ? d.awayScore : originalDoc?.awayScore
              if ((isRugby || /^football/i.test(slug)) && isBlank(hsc) && isBlank(asc)) {
                const homeWins = absent === 'away'
                d.homeScore = homeWins ? award : 0
                d.awayScore = homeWins ? 0 : award
                if (isRugby && isBlank(d.homeTries ?? originalDoc?.homeTries))
                  d.homeTries = homeWins ? 4 : 0
                if (isRugby && isBlank(d.awayTries ?? originalDoc?.awayTries))
                  d.awayTries = homeWins ? 0 : 4
              }
            }
          }
        }
        return data
      },
    ],
    beforeChange: [
      // a team must be entered (and not eliminated) when the competition has entries; no entries = no restriction
      async ({ data, originalDoc, req }) => {
        if (req.context?.skipEntryCheck) return data
        const compId = idOf(data.competition ?? originalDoc?.competition)
        if (!compId) return data
        const compChanged =
          data.competition !== undefined &&
          String(idOf(data.competition)) !== String(idOf(originalDoc?.competition))
        const payload = req.payload as Payload
        let comp: any
        for (const [key, label] of [
          ['homeTeam', 'Home'],
          ['awayTeam', 'Away'],
        ] as const) {
          const teamChanged =
            data[key] !== undefined && String(idOf(data[key])) !== String(idOf(originalDoc?.[key]))
          if (!compChanged && !teamChanged) continue
          const tid = idOf(data[key] ?? originalDoc?.[key])
          if (!tid) continue
          if (comp === undefined)
            comp = await payload
              .findByID({ collection: 'competitions', id: compId, depth: 0, overrideAccess: true })
              .catch(() => null)
          const entered: any[] = enteredRows(comp)
          if (!entered.length) return data
          const row = entered.find((e) => String(idOf(e?.team)) === String(tid))
          if (row && !row.eliminated) continue
          const t: any = await payload
            .findByID({ collection: 'teams', id: tid, depth: 0, overrideAccess: true })
            .catch(() => null)
          throw new APIError(
            `${label} team ${t?.name ?? tid} is ${row ? 'eliminated from' : 'not entered in'} ${comp?.name ?? 'this competition'}.`,
            400,
          )
        }
        return data
      },
      // a finished match must have both scores (the same rule as on the score fields, kept here
      // so API and script writes cannot save a finished match with a missing score either)
      async ({ data, originalDoc, req }) => {
        if (req.context?.skipScoreCheck) return data
        const status = data.status !== undefined ? data.status : originalDoc?.status
        if (status !== 'finished') return data
        const home = data.homeScore !== undefined ? data.homeScore : originalDoc?.homeScore
        const away = data.awayScore !== undefined ? data.awayScore : originalDoc?.awayScore
        const missing = [isBlank(home) ? 'home' : '', isBlank(away) ? 'away' : ''].filter(Boolean)
        if (missing.length)
          throw new APIError(
            `A finished match needs both scores. Enter the ${missing.join(' and ')} score${missing.length > 1 ? 's' : ''} (0 if a side did not score).`,
            400,
          )
        return data
      },
      // in a league a team plays once per round and once per day (cups and 7s tournaments are exempt)
      async ({ data, originalDoc, req }) => {
        if (req.context?.skipClashCheck || data.apiFixtureId || originalDoc?.apiFixtureId)
          return data
        const payload = req.payload as Payload
        const compId = idOf(data.competition ?? originalDoc?.competition)
        const teams = [
          idOf(data.homeTeam ?? originalDoc?.homeTeam),
          idOf(data.awayTeam ?? originalDoc?.awayTeam),
        ].filter(Boolean)
        const kickoff = data.kickoff ?? originalDoc?.kickoff
        const status = data.status ?? originalDoc?.status
        if (!compId || !teams.length || !kickoff || status === 'postponed') return data
        const comp: any = await payload
          .findByID({ collection: 'competitions', id: compId, depth: 0, overrideAccess: true })
          .catch(() => null)
        if (comp?.format !== 'league') return data

        const base: any[] = [
          { competition: { equals: compId } },
          { status: { not_equals: 'postponed' } },
          { or: [{ homeTeam: { in: teams } }, { awayTeam: { in: teams } }] },
        ]
        if (originalDoc?.id) base.push({ id: { not_equals: originalDoc.id } })
        const find = (extra: any[]) =>
          payload.find({
            collection: 'matches',
            where: { and: [...base, ...extra] } as any,
            limit: 1,
            depth: 0,
            overrideAccess: true,
          })
        const name = (m: any) => m.label || `${m.home ?? ''} v ${m.away ?? ''}`.trim()

        const round = String(data.round ?? originalDoc?.round ?? '').trim()
        if (round) {
          const hit: any = (await find([{ round: { equals: round } }])).docs[0]
          if (hit)
            throw new APIError(
              `${round} already has ${name(hit)} with one of these teams. In a league a team plays once per round.`,
              400,
            )
        }
        const day = new Date(kickoff).toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' })
        const hit: any = (
          await find([
            { kickoff: { greater_than_equal: `${day}T00:00:00+03:00` } },
            { kickoff: { less_than_equal: `${day}T23:59:59.999+03:00` } },
          ])
        ).docs[0]
        if (hit)
          throw new APIError(
            `One of these teams already plays on ${day}: ${name(hit)}. In a league a team plays once per day.`,
            400,
          )
        return data
      },
      // a team can only play in competitions of its own sport and gender
      async ({ data, originalDoc, req }) => {
        if (req.context?.skipSportCheck) return data
        const payload = req.payload as Payload
        const compId = idOf(data.competition ?? originalDoc?.competition)
        if (!compId) return data
        const teamIds = [
          idOf(data.homeTeam ?? originalDoc?.homeTeam),
          idOf(data.awayTeam ?? originalDoc?.awayTeam),
        ].filter(Boolean)
        if (!teamIds.length) return data
        const comp: any = await payload
          .findByID({ collection: 'competitions', id: compId, depth: 1, overrideAccess: true })
          .catch(() => null)
        if (!comp) return data
        const compSport = idOf(comp.sport)
        const compGender = teamGenderOf(comp)
        for (const id of teamIds) {
          const t: any = await payload
            .findByID({ collection: 'teams', id, depth: 1, overrideAccess: true })
            .catch(() => null)
          if (!t) continue
          const teamSport = idOf(t.sport)
          if (compSport && teamSport && String(teamSport) !== String(compSport))
            throw new APIError(
              `${t.name} is a ${sportName(t.sport) || 'different-sport'} team, but ${comp.name} is a ${sportName(comp.sport) || 'different-sport'} competition. A team can only play in competitions of its own sport.`,
              400,
            )
          if (comp.lineupFormat && t.format && t.format !== comp.lineupFormat)
            throw new APIError(
              `${t.name} is a ${t.format} side, but ${comp.name} is played as ${comp.lineupFormat}. A team can only play in competitions of its own discipline.`,
              400,
            )
          if (compGender && (t.gender === 'men' || t.gender === 'women') && t.gender !== compGender)
            throw new APIError(
              `${t.name} is a ${GENDER_WORD(t.gender)} team, but ${comp.name} is a ${GENDER_WORD(compGender)} competition. A team can only play in competitions of its own gender.`,
              400,
            )
        }
        return data
      },
      async ({ data, originalDoc, req }) => {
        const rows: any[] = data?.events ?? []
        if (!rows.length) return data
        const payload = req.payload as Payload

        const homeTeam = data.homeTeam ?? originalDoc?.homeTeam
        const awayTeam = data.awayTeam ?? originalDoc?.awayTeam

        // fallback gender for a team that has none yet: the competition's gender
        const compId = idOf(data.competition ?? originalDoc?.competition)
        const comp: any = compId
          ? await payload
              .findByID({ collection: 'competitions', id: compId, depth: 0, overrideAccess: true })
              .catch(() => null)
          : null
        const compGender =
          comp?.gender === 'women' ? 'female' : comp?.gender === 'men' ? 'male' : undefined

        // 1) the team picked on each row sets the hidden home/away side
        for (const r of rows) {
          const team = idOf(r.teamRef)
          if (!team) continue
          if (same(team, homeTeam)) r.team = 'home'
          else if (same(team, awayTeam)) r.team = 'away'
          else throw new APIError('An event team must be one of the two teams of this match.', 400)
        }

        // 1b) the event types must suit the sport of the competition
        {
          const sportId = idOf(comp?.sport)
          const sportDoc: any = sportId
            ? await payload
                .findByID({ collection: 'sports', id: sportId, depth: 0, overrideAccess: true })
                .catch(() => null)
            : null
          if (sportDoc) {
            const allowed = EVENTS_FOR_SPORT[sportKind(String(sportDoc.slug ?? ''))]
            for (const r of rows) {
              if (!allowed.includes(String(r.type)) && !LEGACY_EVENT_TYPES.includes(String(r.type)))
                throw new APIError(
                  `"${r.type}" is not an event type for ${sportDoc.name ?? 'this sport'}. Remove or change that event.`,
                  400,
                )
            }
          }
        }

        // 2) a squad player picked on a row must belong to that row's team; fill in the name
        const refIds = rows.map((r) => idOf(r.playerRef)).filter(Boolean)
        const picked = new Map<string, any>()
        if (refIds.length) {
          const found = await payload.find({
            collection: 'squad-players',
            where: { id: { in: refIds } },
            limit: refIds.length,
            depth: 0,
            overrideAccess: true,
          })
          for (const p of found.docs as any[]) picked.set(String(p.id), p)
        }
        for (const r of rows) {
          const p = picked.get(String(idOf(r.playerRef)))
          if (!p) continue
          const team = idOf(r.teamRef)
          if (team && !same(p.team, team))
            throw new APIError(
              `${p.name} is not in the squad of the team chosen on that event.`,
              400,
            )
          if (!String(r.player ?? '').trim()) r.player = p.name
        }

        // 3) a typed name with no squad player: find it in the team squad, or add it there.
        //    A new player takes the team's gender (men's team = male, women's team = female).
        const squads = new Map<string, any[]>()
        const teamGender = new Map<string, string | undefined>()
        for (const r of rows) {
          const team = idOf(r.teamRef)
          const typed = String(r.player ?? '').trim()
          if (r.playerRef || !typed || !team) continue
          const key = String(team)
          if (!squads.has(key)) {
            const s = await payload.find({
              collection: 'squad-players',
              where: { team: { equals: team } },
              limit: 1000,
              depth: 0,
              overrideAccess: true,
            })
            squads.set(key, s.docs as any[])
          }
          const squad = squads.get(key)!
          const hit = squad.find((p) => String(p.name).trim().toLowerCase() === typed.toLowerCase())
          if (hit) r.playerRef = hit.id
          else {
            if (!teamGender.has(key)) {
              const t: any = await payload
                .findByID({ collection: 'teams', id: team, depth: 0, overrideAccess: true })
                .catch(() => null)
              teamGender.set(
                key,
                t?.gender === 'women' ? 'female' : t?.gender === 'men' ? 'male' : compGender,
              )
            }
            const gender = teamGender.get(key)
            const made: any = await payload.create({
              collection: 'squad-players',
              data: { name: typed, team, ...(gender ? { gender } : {}) } as any,
              overrideAccess: true,
            })
            squad.push(made)
            r.playerRef = made.id
          }
        }
        // cards: a second yellow needs an earlier yellow, once only, and never after a red
        const keyOf = (r: any) => `${idOf(r.teamRef)}|${idOf(r.playerRef)}`
        const nameOf = (r: any) => String(r.player ?? '').trim() || 'This player'
        const seenRed = new Set<string>()
        const seenSecond = new Set<string>()
        for (const r of rows) {
          if (!r.playerRef || !r.teamRef) continue
          const k = keyOf(r)
          if (r.type === 'red') seenRed.add(k)
          if (r.type === 'second-yellow') {
            const yellows = rows.filter((y) => y.type === 'yellow' && keyOf(y) === k)
            if (!yellows.length)
              throw new APIError(
                `${nameOf(r)} has no earlier yellow card in this match, so cannot get a second yellow. Add the yellow card first.`,
                400,
              )
            if (
              typeof r.minute === 'number' &&
              yellows.every((y) => typeof y.minute === 'number' && y.minute > r.minute)
            )
              throw new APIError(
                `${nameOf(r)}'s yellow card (minute ${yellows[0].minute}) is later than the second yellow (minute ${r.minute}).`,
                400,
              )
            if (seenSecond.has(k))
              throw new APIError(`${nameOf(r)} cannot get two second yellows in one match.`, 400)
            seenSecond.add(k)
          }
        }
        for (const r of rows)
          if (r.type === 'second-yellow' && r.playerRef && seenRed.has(keyOf(r)))
            throw new APIError(
              `${nameOf(r)} already has a red card in this match, so cannot also get a second yellow.`,
              400,
            )
        return data
      },
    ],
    afterChange: [
      async ({ doc, req }) => {
        // 1. Sync Gate Report (non-blocking catch to prevent statement timeouts from crashing the save)
        if (!req.context?.skipGateSync) {
          try {
            await syncGateReport(req.payload, doc)
          } catch (e) {
            req.payload.logger.error(`Gate report sync failed for match ${doc.id}: ${String(e)}`)
          }
        }

        // 2. Draft Lineups (non-blocking catch, respects skipDraftLineups context)
        if (!req.context?.skipDraftLineups) {
          try {
            await draftLineups(req.payload, doc)
          } catch (e) {
            req.payload.logger.error(`Draft lineup failed for match ${doc.id}: ${String(e)}`)
          }
        }

        return doc
      },
    ],
  },
  fields: [
    { name: 'label', type: 'text', admin: { hidden: true } },

    {
      name: 'resultType',
      type: 'select',
      defaultValue: 'normal',
      label: 'Result type',
      options: [
        { label: 'Normal', value: 'normal' },
        { label: 'Walkover (a team did not show up)', value: 'walkover' },
        { label: 'Abandoned (stopped before full time)', value: 'abandoned' },
      ],
      admin: {
        position: 'sidebar',
        condition: (d: any) => d?.status === 'finished',
        description:
          'For a walkover or an abandoned match, enter the scoreline awarded in the score fields.',
      },
    },
    {
      name: 'walkoverTeam',
      type: 'select',
      label: 'Team that did not show',
      options: [
        { label: 'Home team', value: 'home' },
        { label: 'Away team', value: 'away' },
      ],
      admin: {
        position: 'sidebar',
        condition: (d: any) => d?.status === 'finished' && d?.resultType === 'walkover',
        description:
          'When both scores are empty they fill in for the team that showed up: rugby 28-0 (with 4 tries), football 2-0. Other sports: enter the awarded scoreline yourself.',
      },
    },
    {
      name: 'abandonedAt',
      type: 'number',
      min: 0,
      max: 150,
      label: 'Minute it was abandoned',
      admin: {
        position: 'sidebar',
        condition: (d: any) => d?.status === 'finished' && d?.resultType === 'abandoned',
      },
    },
    {
      name: 'resultReason',
      type: 'text',
      label: 'Reason (walkover or abandoned)',
      admin: {
        position: 'sidebar',
        condition: (d: any) =>
          d?.status === 'finished' && d?.resultType && d.resultType !== 'normal',
        description: 'e.g. Team withdrew, floodlight failure, crowd trouble.',
      },
    },
    // sidebar: the live state of the match
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'scheduled',
      index: true, // <-- ADDED INDEX
      options: [
        { label: 'Scheduled', value: 'scheduled' },
        { label: 'Live', value: 'live' },
        { label: 'Half time / break', value: 'halftime' },
        { label: 'Finished', value: 'finished' },
        { label: 'Postponed / cancelled', value: 'postponed' },
      ],
      admin: {
        position: 'sidebar',
        description: 'A finished match needs both the home and the away score.',
      },
    },
    {
      name: 'homeScore',
      type: 'number',
      label: 'Home score',
      validate: scoreRule('home') as any,
      admin: { position: 'sidebar' },
    },
    {
      name: 'awayScore',
      type: 'number',
      label: 'Away score',
      validate: scoreRule('away') as any,
      admin: { position: 'sidebar' },
    },
    {
      name: 'homeTries',
      custom: { showWhen: 'rugby' },
      type: 'number',
      min: 0,
      label: 'Home tries',
      admin: {
        position: 'sidebar',
        components: { Field: '/components/admin/CompetitionAwareNumber' },
        description: 'Rugby only. Used for the 4-try bonus point.',
      },
    },
    {
      name: 'awayTries',
      custom: { showWhen: 'rugby' },
      type: 'number',
      min: 0,
      label: 'Away tries',
      admin: {
        position: 'sidebar',
        components: { Field: '/components/admin/CompetitionAwareNumber' },
      },
    },
    {
      name: 'homePens',
      custom: { showWhen: 'knockout' },
      type: 'number',
      min: 0,
      label: 'Home penalties or kicks won (shoot-out)',
      admin: {
        position: 'sidebar',
        components: { Field: '/components/admin/CompetitionAwareNumber' },
        description:
          'Knock-out matches only: penalty shoot-out or kicking competition. Leave empty otherwise.',
      },
    },
    {
      name: 'awayPens',
      custom: { showWhen: 'knockout' },
      type: 'number',
      min: 0,
      label: 'Away penalties or kicks won (shoot-out)',
      admin: {
        position: 'sidebar',
        components: { Field: '/components/admin/CompetitionAwareNumber' },
      },
    },
    {
      name: 'minute',
      type: 'text',
      admin: { position: 'sidebar', description: "Shown while live, e.g. 67' or Q3 or Set 2" },
    },
    {
      name: 'lockScore',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        position: 'sidebar',
        description: 'Tick to stop the API overwriting your manual edits to this match.',
      },
    },
    {
      name: 'eventsSynced',
      type: 'checkbox',
      defaultValue: false,
      label: 'Goals saved',
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'Set by the API job once the events were fetched.',
      },
    },
    {
      name: 'hidden',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar', description: 'Hide from the public livescore.' },
    },
    {
      name: 'apiFixtureId',
      type: 'number',
      unique: true,
      index: true,
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'sport',
      type: 'relationship',
      relationTo: 'sports',
      index: true,
      admin: {
        position: 'sidebar',
        readOnly: true,
        description:
          'Copied from the competition every time the match is saved. Use it in Filters to list the matches of one sport.',
      },
    },
    {
      name: 'createdBy',
      type: 'relationship',
      relationTo: 'users',
      index: true,
      access: { read: staffOnly.read, update: () => false },
      admin: {
        position: 'sidebar',
        readOnly: true,
        description:
          'Who created the match. Editors and admins can edit any match; other staff can edit the matches they created (and older matches that have no creator).',
      },
    },

    {
      type: 'tabs',
      tabs: [
        {
          label: 'Details',
          fields: [
            {
              name: 'competition',
              type: 'relationship',
              relationTo: 'competitions',
              required: true,
              index: true, // <-- ADDED INDEX
            },
            {
              name: 'group',
              type: 'text',
              admin: {
                description:
                  'Optional, for tournaments with groups, e.g. "Group A". Each group gets its own table.',
              },
            },
            {
              name: 'round',
              type: 'select',
              options: ROUND_OPTIONS,
              label: 'Round or gameweek (required for leagues, cups and tournaments)',
              admin: {
                description:
                  'e.g. "Gameweek 7", "Round of 16", "Quarter-final". Optional only for friendlies.',
              },
              validate: roundRule as any,
            },
            {
              name: 'homeTeam',
              type: 'relationship',
              relationTo: 'teams',
              label: 'Home team',
              index: true,
              filterOptions: sportTeams as any,
              admin: {
                description:
                  "Pick the competition first. Only teams of the competition's sport and gender are offered (men's teams for a men's competition, women's teams for a women's one). Use Create new to add a team.",
              },
              validate: (v: unknown, { siblingData }: { siblingData: Record<string, any> }) =>
                v || siblingData?.home ? true : 'Pick the home team.',
            },
            // fills the Stadium with the home team's ground as soon as the home team is picked
            {
              name: 'homeGroundAuto',
              type: 'ui',
              admin: { components: { Field: '/components/admin/HomeGroundAutofill' } },
            },
            {
              name: 'awayTeam',
              type: 'relationship',
              relationTo: 'teams',
              label: 'Away team',
              index: true,
              filterOptions: sportTeams as any,
              validate: (v: unknown, { siblingData }: { siblingData: Record<string, any> }) => {
                if (!v && !siblingData?.away) return 'Pick the away team.'
                if (v && same(v, siblingData?.homeTeam))
                  return 'Home and away cannot be the same team.'
                return true
              },
            },
            // filled from the teams above; the rest of the site reads these (API matches have only these)
            { name: 'home', type: 'text', index: true, admin: { hidden: true } },
            { name: 'away', type: 'text', index: true, admin: { hidden: true } },
            {
              name: 'kickoff',
              type: 'date',
              defaultValue: kickoffDefault,
              required: true,
              index: true, // <-- ADDED INDEX
              admin: {
                date: { pickerAppearance: 'dayAndTime' },
                description: 'A stadium cannot host two matches at the same kickoff time.',
              },
              validate: kickoffRule as any,
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'isNeutral',
                  type: 'checkbox',
                  validate: neutralRule as any,
                  defaultValue: false,
                  label: 'Neutral venue',
                  admin: {
                    description:
                      "Tick when the match is played at neither team's own ground. Home and away stay as listed. A neutral match counts as use of the stadium, but not as the home team's home ground.",
                  },
                },
                {
                  name: 'leg',
                  type: 'number',
                  label: 'Leg (two-legged ties)',
                  validate: (v: unknown) =>
                    v == null || v === '' || v === 1 || v === 2
                      ? true
                      : 'Enter 1 or 2, or leave it empty.',
                  admin: {
                    description: '1 or 2 for a two-legged tie. Leave empty for single matches.',
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'isDerby',
                  type: 'checkbox',
                  defaultValue: false,
                  label: 'Derby',
                  admin: {
                    description:
                      'Tick to mark this match as a derby. Shown on the calendar and Livescores.',
                  },
                },
                {
                  name: 'isRelegationBattle',
                  type: 'checkbox',
                  defaultValue: false,
                  label: 'Relegation battle',
                  admin: { description: 'Tick when both teams are fighting against relegation.' },
                },
              ],
            },
            {
              name: 'fixtureNote',
              type: 'text',
              maxLength: 200,
              label: 'Fixture note (shown until kickoff)',
              admin: {
                description:
                  'Information for fans before the match, e.g. "Gates open at 1pm. Bring a valid ID." It disappears from the fixture when the kickoff time is reached. Use the Note below for the result.',
              },
            },
            {
              name: 'note',
              type: 'text',
              label: 'Result note',
              admin: { description: 'Optional, e.g. "Pens 4-3" or "Sets 6-4, 3-6, 7-5"' },
            },
            {
              name: 'venue',
              type: 'text',
              admin: {
                readOnly: true,
                condition: (d) => Boolean(d?.venue),
                description:
                  'The venue name as given by the API or an older entry. Pick the Stadium on the Gate and tickets tab.',
              },
            },
          ],
        },
        {
          label: 'Gate and tickets',
          fields: [
            {
              name: 'freeEntry',
              type: 'checkbox',
              defaultValue: false,
              label: 'Free entry',
              admin: { description: 'Tick if there is no gate charge.' },
            },
            {
              name: 'tickets',
              type: 'array',
              admin: { hidden: true },
              fields: [
                { name: 'tier', type: 'text' },
                { name: 'customName', type: 'text' },
                { name: 'price', type: 'number' },
              ],
            }, // earlier price list, kept so old matches still show prices
            stadiumAuto, // mandatory; filled from the home team's ground when empty (API matches exempt)
            {
              name: 'venueHireCost',
              type: 'number',
              label: 'Venue hire cost for this match (KES, minimum spend)',
              validate: (v: unknown) =>
                isBlank(v) ||
                (Number.isInteger(Number(v)) && Number(v) >= 0 && Number(v) <= 100000000)
                  ? true
                  : 'Use a whole number of KES, 0 or more.',
              admin: {
                description:
                  "Copied from the stadium's hire cost when the match is saved; change it if this match cost something different. It is a MINIMUM spend: security, generator, ambulance and other provisions are not included. The home team is counted as paying it; a neutral match is not counted against any team.",
              },
            },
            {
              name: 'freeVenueUse',
              type: 'checkbox',
              defaultValue: false,
              label: 'Free use of this ground (no hire cost)',
              admin: {
                description:
                  'Tick when the home team uses this ground free of charge without owning it. The hire cost is then saved as 0. A ground owned by the home team (the stadium\u2019s Owner team) is free automatically.',
              },
            },
            ...hideWhenFree(gateRest as any[]),
            ...promoFields,
            {
              name: 'parkingFee',
              type: 'number',
              min: 0,
              label: 'Parking fee (KES, optional)',
              admin: { description: 'Leave empty if parking is free or not available.' },
            },
            {
              name: 'parkingPayment',
              type: 'select',
              label: 'Parking is paid',
              options: [
                { label: 'Online', value: 'online' },
                { label: 'At the venue', value: 'venue' },
                { label: 'Online or at the venue', value: 'both' },
              ],
              admin: { condition: (d: any) => Number(d?.parkingFee) > 0 },
            },
            {
              name: 'streamPlatform',
              type: 'relationship',
              relationTo: 'stream-platforms',
              index: true,
              label: 'Live stream platform (optional)',
              admin: {
                description: 'Pick one, or use Create new to add a platform (name and website).',
              },
            },
            {
              name: 'streamCost',
              type: 'number',
              min: 0,
              label: 'Cost to watch the stream (KES)',
              admin: {
                description: '0 means free to watch. Leave empty if unknown.',
                condition: (d: any) => Boolean(d?.streamPlatform),
              },
            },
            {
              name: 'streamUrl',
              type: 'text',
              label: 'Stream link',
              validate: ((v: unknown) =>
                !String(v ?? '').trim() || /^https?:\/\//i.test(String(v).trim())
                  ? true
                  : 'Use a full link starting with https://') as any,
              admin: { condition: (d: any) => Boolean(d?.streamPlatform) },
            },
            {
              name: 'gateCollectionInput',
              type: 'text',
              label: 'Total gate collection (KES), staff only',
              virtual: true,
              access: staffOnly,
              admin: {
                description:
                  'Type it with or without commas, e.g. 1,250,000. Never shown publicly. Saving a finished match with a collection creates its Gate report.',
              },
              hooks: {
                afterRead: [
                  ({ siblingData }) =>
                    siblingData?.gateCollection != null
                      ? formatMoney(siblingData.gateCollection)
                      : '',
                ],
              },
              validate: (v: unknown) =>
                !String(v ?? '').trim() || parseMoney(String(v)) != null
                  ? true
                  : 'Use digits only, with or without commas, e.g. 1,250,000.',
            },
            {
              name: 'gateCollection',
              type: 'number',
              min: 0,
              access: staffOnly,
              admin: { hidden: true },
            },
            {
              name: 'gateNote',
              type: 'text',
              label: 'Gate report note, staff only',
              access: staffOnly,
              admin: { description: 'e.g. "Reported by club treasurer, 25 Oct".' },
            },
          ],
        },
        {
          label: 'Line-up',
          fields: [
            {
              name: 'lineupsHere',
              type: 'join',
              collection: 'lineups',
              on: 'match',
              label: 'Line-ups',
              defaultLimit: 4,
              admin: {
                description:
                  'Save the match first, then add one line-up for each side: 11 starters (the first is the goalkeeper) and at least 1 substitute. Players can only be picked from that side\u2019s squad.',
              },
            },
          ],
        },
        {
          label: 'Events',
          fields: [
            {
              name: 'events',
              type: 'array',
              label: 'Goals, penalties and cards',
              admin: {
                description:
                  'Add a row per event. Pick the team, then the player from that squad, or type a new name to add the player to that squad.',
              },
              fields: [
                {
                  name: 'type',
                  type: 'select',
                  required: true,
                  defaultValue: 'goal',
                  options: EVENT_TYPES,
                  admin: { components: { Field: '/components/admin/EventTypeField' } },
                },
                {
                  name: 'teamRef',
                  type: 'relationship',
                  relationTo: 'teams',
                  label: "Player's team",
                  filterOptions: matchTeams as any,
                  admin: {
                    description:
                      'Only the two teams of this match are offered. The team the player plays for. For an own goal, the team of the player who scored it (the point goes to the other side).',
                  },
                  validate: (v: unknown, { siblingData }: { siblingData: Record<string, any> }) =>
                    v || siblingData?.team ? true : 'Pick the team.',
                },
                // set from the team above (API events carry this only)
                {
                  name: 'team',
                  type: 'select',
                  options: [
                    { label: 'Home', value: 'home' },
                    { label: 'Away', value: 'away' },
                  ],
                  admin: { hidden: true },
                },
                {
                  name: 'playerRef',
                  type: 'relationship',
                  relationTo: 'squad-players',
                  label: 'Player (from squad)',
                  filterOptions: teamSquad as any,
                  admin: {
                    description:
                      'Lists the squad of the team chosen above. For an own goal, the player who scored it.',
                  },
                },
                {
                  name: 'player',
                  type: 'text',
                  label: 'New player name (if not in the squad)',
                  admin: {
                    description: 'A new name is added to the chosen team squad automatically.',
                  },
                  validate: (v: unknown, { siblingData }: { siblingData: Record<string, any> }) =>
                    String(v ?? '').trim() || siblingData?.playerRef
                      ? true
                      : 'Pick a squad player or type a name.',
                },
                {
                  name: 'offRef',
                  type: 'relationship',
                  relationTo: 'squad-players',
                  label: 'Player coming off (substitution)',
                  filterOptions: teamSquad as any,
                  admin: {
                    condition: (_d: any, s: any) => s?.type === 'sub',
                    description:
                      'For a substitution: the player coming ON is "Player (from squad)" above, the player coming OFF is picked here. Both must be from the team chosen on this row.',
                  },
                  validate: (async (v: unknown, { siblingData, req }: any) => {
                    if (siblingData?.type !== 'sub') return true
                    if (!v)
                      return 'Substitution error: Please select the player coming OFF (the player being replaced).'
                    if (String(idOf(v)) === String(idOf(siblingData?.playerRef)))
                      return 'The player coming off cannot be the player coming on.'
                    if (
                      siblingData?.minute === undefined ||
                      siblingData?.minute === null ||
                      siblingData?.minute === ''
                    )
                      return 'Enter the minute of the substitution.'
                    const p: any = await req.payload
                      .findByID({
                        collection: 'squad-players',
                        id: idOf(v),
                        depth: 0,
                        overrideAccess: true,
                      })
                      .catch(() => null)
                    if (
                      p &&
                      siblingData?.teamRef &&
                      String(idOf(p.team)) !== String(idOf(siblingData.teamRef))
                    )
                      return `${p.name} is not in the squad of the team chosen on that event.`
                    return true
                  }) as any,
                },
                {
                  name: 'assistRef',
                  type: 'relationship',
                  relationTo: 'squad-players',
                  label: 'Assisted by (optional)',
                  filterOptions: teamSquad as any,
                  admin: {
                    condition: (_d: any, s: any) => ASSIST_TYPES.includes(String(s?.type)),
                    description:
                      'Optional. The player who set up the goal, try, field goal or three-pointer, from the same team. Leave empty when there was no assist.',
                  },
                  validate: (async (v: unknown, { siblingData, req }: any) => {
                    if (!v) return true
                    if (!ASSIST_TYPES.includes(String(siblingData?.type)))
                      return 'An assist can only go on a goal, try, field goal or three-pointer.'
                    if (String(idOf(v)) === String(idOf(siblingData?.playerRef)))
                      return 'The scorer cannot assist his own score.'
                    const p: any = await req.payload
                      .findByID({
                        collection: 'squad-players',
                        id: idOf(v),
                        depth: 0,
                        overrideAccess: true,
                      })
                      .catch(() => null)
                    if (
                      p &&
                      siblingData?.teamRef &&
                      String(idOf(p.team)) !== String(idOf(siblingData.teamRef))
                    )
                      return `${p.name} is not in the squad of the team chosen on that event.`
                    return true
                  }) as any,
                },
                { name: 'minute', type: 'number', min: 0, max: 150 },
              ],
            },
          ],
        },
        {
          label: 'Match stats',
          fields: [
            {
              name: 'periodScores',
              type: 'array',
              label: 'Points by period (basketball)',
              admin: {
                description: 'One row per quarter or overtime. The total is the match score.',
              },
              fields: [
                { name: 'label', type: 'select', required: true, options: PERIOD_OPTIONS },
                { name: 'home', type: 'number', required: true, min: 0 },
                { name: 'away', type: 'number', required: true, min: 0 },
              ],
            },
            {
              name: 'teamStats',
              type: 'array',
              label: 'Team stats',
              admin: {
                description:
                  'Whole-match figures. Only rows you add are shown on the match page. For made/attempted stats (field goals, passes, lineouts, scrums) put made in Home and Away, and attempted in the "out of" boxes. Pick only stats of this match sport.',
              },
              fields: [
                { name: 'key', type: 'select', required: true, options: STAT_OPTIONS },
                { name: 'home', type: 'number', min: 0 },
                { name: 'away', type: 'number', min: 0 },
                { name: 'homeOf', type: 'number', min: 0, label: 'Home: out of' },
                { name: 'awayOf', type: 'number', min: 0, label: 'Away: out of' },
              ],
            },
          ],
        },
        {
          label: 'Match officials',
          fields: [
            {
              name: 'officials',
              type: 'array',
              label: 'Match officials',
              admin: {
                description:
                  'As on the match roster: commissioner, referee, assistants, reserve. Use Create new in the picker to add a referee.',
              },
              fields: [
                { name: 'role', type: 'select', required: true, options: OFFICIAL_ROLES },
                { name: 'person', type: 'relationship', relationTo: 'referees', required: true },
              ],
            },
          ],
        },
      ],
    },
  ],
}
