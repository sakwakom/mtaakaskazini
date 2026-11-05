/**
 * ticketPromos.ts
 * Pure maths (no database) for ticket offers: the EARLY BIRD and FLASH SALE of a match. rowsOf()
 * turns matches into one row each, with the offers' prices, tier, duration (open to close, in
 * hours) and quantity, the match's tier prices, attendance, gate collection (0 for free entry,
 * null when not recorded), the opponent and whether it is a same-county fixture. Only finished,
 * non-neutral matches with a stadium enter the comparisons. withOrWithout() compares attendance
 * and gate collection between matches with and without an offer; a group needs MIN_GROUP matches
 * that have the figure, and the comparison needs both groups. seasonPrices() compares offer prices
 * with the regular, VIP and VVIP prices, per season, once a season has MIN_GROUP offers.
 * positionAt() works out a team's league position at a given day from the competition's finished
 * matches before that day, using the competition's own win and draw points, then goal difference,
 * then goals scored; it returns null for a competition that is not a league or has fewer than
 * MIN_TEAMS teams in the table. derbyTable() counts offers in same-county fixtures against others,
 * and positionBands() groups the offers by the opponent's position. These describe different
 * groups of matches: they do not show that an offer caused anything.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { seasonOf } from './season'
import { shortComp } from './abbrev'

export const MIN_GROUP = 3
export const MIN_TEAMS = 3
/** Set to false to hide every attendance and gate collection figure from the public page. */
export const SHOW_ATTENDANCE_GATE_PUBLICLY = true

export type Kind = 'earlyBird' | 'flashSale'
export const KINDS: { key: Kind; label: string }[] = [
  { key: 'earlyBird', label: 'Early bird' },
  { key: 'flashSale', label: 'Flash sale' },
]
const TIERS = ['regular', 'vip', 'vvip'] as const
type Tier = (typeof TIERS)[number]

const nairobiDay = (iso: string) =>
  new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' })
const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const clean = (s: unknown) =>
  String(s ?? '')
    .trim()
    .replace(/\s+/g, ' ')
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const ms = (v: unknown) => {
  const t = new Date(String(v)).getTime()
  return Number.isNaN(t) ? null : t
}
const mean = (a: number[]) => a.reduce((p, c) => p + c, 0) / a.length
const r1 = (x: number) => Math.round(x * 10) / 10

export type Offer = {
  price: number
  tier: Tier
  hours: number // how long it was open
  quantity: number | null
  sold: number | null
}

export type PromoRow = {
  matchId: number
  competition: string
  compId: number | null
  season: string
  date: string
  kickoffMs: number
  home: string
  away: string
  homeKey: string
  awayKey: string
  sameCounty: boolean | null // null when a county is not known for both teams
  tiers: Record<Tier, number | null>
  earlyBird: Offer | null
  flashSale: Offer | null
  attendance: number | null
  collection: number | null // 0 for free entry, null when not recorded
  clicks: number
}

function offerOf(o: any, tiers: Record<Tier, number | null>, kickoff: number): Offer | null {
  const price = num(o?.price)
  const open = ms(o?.opensAt)
  const close = ms(o?.closesAt)
  if (price === null || price <= 0 || open === null || close === null || close <= open) return null
  if (close > kickoff) return null // an offer cannot run past kickoff: ignore stray data
  const tier: Tier = TIERS.includes(o?.appliesTo) ? o.appliesTo : 'regular'
  return {
    price,
    tier,
    hours: Math.round(((close - open) / 3600000) * 10) / 10,
    quantity: num(o?.quantity),
    sold: num(o?.sold),
  }
}

const countyKey = (t: any) => clean(t?.county).toLowerCase()

/** Rows from matches read at depth 1; clicks maps a match id to its number of counted clicks. */
export function rowsOf(matches: any[], clicks: Map<number, number>): PromoRow[] {
  const out: PromoRow[] = []
  for (const m of matches) {
    if (m.status !== 'finished' || m.isNeutral === true) continue
    if (!(m.stadium && typeof m.stadium === 'object') || !m.kickoff) continue
    const k = ms(m.kickoff)
    if (k === null) continue
    const tiers: Record<Tier, number | null> = {
      regular: num(m.regular?.price),
      vip: num(m.vip?.price),
      vvip: num(m.vvip?.price),
    }
    const c = m.competition && typeof m.competition === 'object' ? m.competition : null
    const ht = m.homeTeam && typeof m.homeTeam === 'object' ? m.homeTeam : null
    const at = m.awayTeam && typeof m.awayTeam === 'object' ? m.awayTeam : null
    const home = clean(ht?.name ?? m.home)
    const away = clean(at?.name ?? m.away)
    if (!home || !away) continue
    const hc = countyKey(ht)
    const ac = countyKey(at)
    out.push({
      matchId: m.id,
      competition: c?.name ? shortComp(c.name, c.shortName) : '',
      compId: c?.id ?? null,
      season: c?.season || seasonOf(m.kickoff),
      date: nairobiDay(m.kickoff),
      kickoffMs: k,
      home,
      away,
      homeKey: home.toLowerCase(),
      awayKey: away.toLowerCase(),
      sameCounty: hc && ac ? hc === ac : null,
      tiers,
      earlyBird: offerOf(m.earlyBird, tiers, k),
      flashSale: offerOf(m.flashSale, tiers, k),
      attendance: num(m.totalAttendance),
      collection: m.freeEntry === true ? 0 : num(m.gateCollection),
      clicks: clicks.get(m.id) ?? 0,
    })
  }
  return out
}

export const hasOffer = (r: PromoRow, kind?: Kind) =>
  kind ? r[kind] !== null : r.earlyBird !== null || r.flashSale !== null

export type Group = {
  label: string
  matches: number // matches in the group
  withAttendance: number
  avgAttendance: number | null // only once the group has MIN_GROUP matches with attendance
  withCollection: number
  avgCollection: number | null // only once the group has MIN_GROUP matches with a collection
}

function group(label: string, list: PromoRow[]): Group {
  const att = list.map((r) => r.attendance).filter((v): v is number => v !== null)
  const col = list.map((r) => r.collection).filter((v): v is number => v !== null)
  return {
    label,
    matches: list.length,
    withAttendance: att.length,
    avgAttendance: att.length >= MIN_GROUP ? Math.round(mean(att)) : null,
    withCollection: col.length,
    avgCollection: col.length >= MIN_GROUP ? Math.round(mean(col)) : null,
  }
}

/** Matches with an early bird, with a flash sale, with either, and with no offer at all. */
export function withOrWithout(rows: PromoRow[]): Group[] {
  return [
    group(
      'Early bird',
      rows.filter((r) => r.earlyBird),
    ),
    group(
      'Flash sale',
      rows.filter((r) => r.flashSale),
    ),
    group(
      'Any offer',
      rows.filter((r) => hasOffer(r)),
    ),
    group(
      'No offer',
      rows.filter((r) => !hasOffer(r)),
    ),
  ]
}

export type SeasonPrice = {
  season: string
  kind: Kind
  label: string
  matches: number // matches with this offer in the season
  avgOffer: number
  avgTier: Record<Tier, number | null> // mean tier price on those same matches
  avgDiscountPct: number | null // mean of (tier - offer) / tier, against the tier the offer is for
}

/** Season by season: the offer price against the tier prices of the same matches. */
export function seasonPrices(rows: PromoRow[]): SeasonPrice[] {
  const out: SeasonPrice[] = []
  const seasons = [...new Set(rows.map((r) => r.season))].sort()
  for (const season of seasons)
    for (const { key, label } of KINDS) {
      const list = rows.filter((r) => r.season === season && r[key])
      if (list.length < MIN_GROUP) continue
      const tierMean = (t: Tier) => {
        const v = list.map((r) => r.tiers[t]).filter((x): x is number => x !== null)
        return v.length ? Math.round(mean(v)) : null
      }
      const disc = list
        .map((r) => {
          const o = r[key] as Offer
          const base = r.tiers[o.tier]
          return base && base > o.price ? ((base - o.price) / base) * 100 : null
        })
        .filter((x): x is number => x !== null)
      out.push({
        season,
        kind: key,
        label,
        matches: list.length,
        avgOffer: Math.round(mean(list.map((r) => (r[key] as Offer).price))),
        avgTier: { regular: tierMean('regular'), vip: tierMean('vip'), vvip: tierMean('vvip') },
        avgDiscountPct: disc.length ? r1(mean(disc)) : null,
      })
    }
  return out
}

/**
 * A team's league position on a given day (the table up to the day before). Null for a
 * competition that is not a league, a day with no earlier matches, a table of fewer than
 * MIN_TEAMS teams, or a team not in the table. Ties: points, goal difference, goals scored, name.
 */
export function positionAt(
  matches: any[],
  compId: number,
  teamKey: string,
  beforeMs: number,
  win: number,
  draw: number,
): { pos: number; of: number } | null {
  type T = { key: string; pts: number; gf: number; ga: number }
  const t = new Map<string, T>()
  const get = (k: string) => {
    let r = t.get(k)
    if (!r) {
      r = { key: k, pts: 0, gf: 0, ga: 0 }
      t.set(k, r)
    }
    return r
  }
  for (const m of matches) {
    if (m.status !== 'finished' || idOf(m.competition) !== compId) continue
    const k = ms(m.kickoff)
    const h = num(m.homeScore)
    const a = num(m.awayScore)
    if (k === null || k >= beforeMs || h === null || a === null) continue
    const hk = clean(m.home).toLowerCase()
    const ak = clean(m.away).toLowerCase()
    if (!hk || !ak) continue
    const H = get(hk)
    const A = get(ak)
    H.gf += h
    H.ga += a
    A.gf += a
    A.ga += h
    if (h > a) H.pts += win
    else if (h < a) A.pts += win
    else {
      H.pts += draw
      A.pts += draw
    }
  }
  if (t.size < MIN_TEAMS || !t.has(teamKey)) return null
  const table = [...t.values()].sort(
    (x, y) =>
      y.pts - x.pts || y.gf - y.ga - (x.gf - x.ga) || y.gf - x.gf || x.key.localeCompare(y.key),
  )
  return { pos: table.findIndex((r) => r.key === teamKey) + 1, of: table.length }
}

export type OfferedGame = {
  matchId: number
  date: string
  competition: string
  home: string
  away: string
  sameCounty: boolean | null
  kinds: string // e.g. "Early bird, Flash sale"
  daysOffered: string // e.g. "Early bird 168h, Flash sale 24h"
  attendance: number | null
  collection: number | null
  clicks: number
  oppPos: { pos: number; of: number } | null
}

/** One row per match with an offer, with the opponent's position at kickoff. */
export function offeredGames(
  rows: PromoRow[],
  matches: any[],
  comps: Map<number, any>,
): OfferedGame[] {
  return rows
    .filter((r) => hasOffer(r))
    .map((r) => {
      const c = r.compId !== null ? comps.get(r.compId) : null
      const isLeague = c?.format === 'league'
      const kinds = KINDS.filter((k) => r[k.key]).map((k) => k.label)
      const hours = KINDS.filter((k) => r[k.key]).map(
        (k) => `${k.label} ${(r[k.key] as Offer).hours}h`,
      )
      return {
        matchId: r.matchId,
        date: r.date,
        competition: r.competition,
        home: r.home,
        away: r.away,
        sameCounty: r.sameCounty,
        kinds: kinds.join(', '),
        daysOffered: hours.join(', '),
        attendance: r.attendance,
        collection: r.collection,
        clicks: r.clicks,
        oppPos:
          isLeague && r.compId !== null
            ? positionAt(
                matches,
                r.compId,
                r.awayKey,
                r.kickoffMs,
                c?.pointsWin ?? 3,
                c?.pointsDraw ?? 1,
              )
            : null,
      }
    })
    .sort((a, b) => b.date.localeCompare(a.date) || a.home.localeCompare(b.home))
}

/** Offers in same-county fixtures against others, and against fixtures whose county is not known. */
export function derbyTable(rows: PromoRow[]) {
  const row = (label: string, list: PromoRow[]) => ({
    label,
    fixtures: list.length,
    withOffer: list.filter((r) => hasOffer(r)).length,
    pct: list.length ? r1((list.filter((r) => hasOffer(r)).length / list.length) * 100) : null,
  })
  return [
    row(
      'Same-county fixtures',
      rows.filter((r) => r.sameCounty === true),
    ),
    row(
      'Different-county fixtures',
      rows.filter((r) => r.sameCounty === false),
    ),
    row(
      'County not known for both teams',
      rows.filter((r) => r.sameCounty === null),
    ),
  ]
}

export const BANDS = [
  { label: 'Top 3', min: 1, max: 3 },
  { label: '4th to 6th', min: 4, max: 6 },
  { label: '7th to 10th', min: 7, max: 10 },
  { label: '11th and below', min: 11, max: 999 },
]

/** The offered games grouped by the opponent's league position at kickoff. */
export function positionBands(games: OfferedGame[]) {
  const rowsOut = BANDS.map((b) => ({
    label: b.label,
    games: games.filter((g) => g.oppPos && g.oppPos.pos >= b.min && g.oppPos.pos <= b.max).length,
  }))
  return {
    bands: rowsOut,
    unknown: games.filter((g) => !g.oppPos).length,
  }
}

/** Total offers and how many were early birds and flash sales, and the clicks on offered games. */
export function totals(rows: PromoRow[]) {
  const offered = rows.filter((r) => hasOffer(r))
  return {
    finished: rows.length,
    withOffer: offered.length,
    early: rows.filter((r) => r.earlyBird).length,
    flash: rows.filter((r) => r.flashSale).length,
    both: rows.filter((r) => r.earlyBird && r.flashSale).length,
    clicksOffered: offered.reduce((n, r) => n + r.clicks, 0),
    clicksOther: rows.filter((r) => !hasOffer(r)).reduce((n, r) => n + r.clicks, 0),
  }
}
