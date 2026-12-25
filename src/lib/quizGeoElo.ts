/**
 * quizGeoElo.ts
 * Pure, dependency-light logic for:
 *  - IP/header-based geo-hint suggestion (never stores raw IPs; requires explicit user confirmation)
 *  - Kenya aggregate county leaderboard rollup (zero individual player identifiers emitted)
 *  - 1v1 Country-vs-Country lead calculation
 *  - Elo rating math + daily-active-player activation gate
 *  - Quest / Playlist progress calculation
 */
import { isKenya, matchCounty } from './counties'
import { matchCountry } from './countries'

export const ELO_DEFAULT_RATING = 1200
export const ELO_DEFAULT_K = 32
export const ELO_PROVISIONAL_MATCHES = 5
export const ELO_MIN_DAILY_ACTIVE = 20

export type GeoHintResult = {
  suggestedCountry: string | null
  suggestedCounty: string | null
  source: 'edge-header' | 'accept-language' | 'none'
  /** Always false: UI must display this as a suggestion requiring explicit confirmation. */
  confirmed: false
}

const ISO2_COUNTRY_NAMES: Record<string, string> = {
  KE: 'Kenya',
  UG: 'Uganda',
  TZ: 'Tanzania',
  RW: 'Rwanda',
  BI: 'Burundi',
  SS: 'South Sudan',
  ET: 'Ethiopia',
  SO: 'Somalia',
  CD: 'DR Congo',
  NG: 'Nigeria',
  GH: 'Ghana',
  ZA: 'South Africa',
  EG: 'Egypt',
  MA: 'Morocco',
  SN: 'Senegal',
  CM: 'Cameroon',
  ZM: 'Zambia',
  ZW: 'Zimbabwe',
  MW: 'Malawi',
  BW: 'Botswana',
  NA: 'Namibia',
  GB: 'England',
  US: 'United States',
  CA: 'Canada',
  DE: 'Germany',
  FR: 'France',
  ES: 'Spain',
  IT: 'Italy',
  NL: 'Netherlands',
  PT: 'Portugal',
  SE: 'Sweden',
  NO: 'Norway',
  DK: 'Denmark',
  BE: 'Belgium',
  CH: 'Switzerland',
  AU: 'Australia',
  NZ: 'New Zealand',
  IN: 'India',
  AE: 'United Arab Emirates',
  QA: 'Qatar',
  SA: 'Saudi Arabia',
  JP: 'Japan',
  KR: 'South Korea',
  BR: 'Brazil',
  AR: 'Argentina',
}

function readHeader(
  headers: Headers | Record<string, string | string[] | undefined>,
  name: string,
): string {
  if (typeof (headers as Headers).get === 'function') {
    return String((headers as Headers).get(name) ?? '').trim()
  }
  const map = headers as Record<string, string | string[] | undefined>
  const key = Object.keys(map).find((k) => k.toLowerCase() === name.toLowerCase())
  if (!key) return ''
  const v = map[key]
  return String(Array.isArray(v) ? (v[0] ?? '') : (v ?? '')).trim()
}

function decodeSafe(raw: string): string {
  if (!raw) return ''
  try {
    return decodeURIComponent(raw).trim()
  } catch {
    return raw.trim()
  }
}

/**
 * Parses trusted edge/CDN geo headers into a strictly allowlisted country/county suggestion.
 * Never reads or returns client IP addresses (x-forwarded-for, x-real-ip, cf-connecting-ip).
 */
export function parseGeoHintFromHeaders(
  headers: Headers | Record<string, string | string[] | undefined>,
): GeoHintResult {
  const rawCountry =
    readHeader(headers, 'x-vercel-ip-country') ||
    readHeader(headers, 'cf-ipcountry') ||
    readHeader(headers, 'x-appengine-country') ||
    readHeader(headers, 'x-country-code')

  let suggestedCountry: string | null = null
  let source: GeoHintResult['source'] = 'none'

  if (rawCountry && rawCountry.toUpperCase() !== 'XX' && rawCountry.toUpperCase() !== 'T1') {
    const upper = rawCountry.toUpperCase()
    suggestedCountry = matchCountry(ISO2_COUNTRY_NAMES[upper] ?? rawCountry)
    if (suggestedCountry) source = 'edge-header'
  }

  let suggestedCounty: string | null = null
  if (isKenya(suggestedCountry)) {
    const candidates = [
      decodeSafe(readHeader(headers, 'x-vercel-ip-country-region')),
      decodeSafe(readHeader(headers, 'x-vercel-ip-city')),
      decodeSafe(readHeader(headers, 'cf-ipcity')),
      decodeSafe(readHeader(headers, 'x-appengine-city')),
      decodeSafe(readHeader(headers, 'x-appengine-region')),
    ]
    for (const c of candidates) {
      if (!c) continue
      const hit = matchCounty(c)
      if (hit) {
        suggestedCounty = hit
        break
      }
      // Common city/alias mapping for Kenyan edge PoPs
      const lc = c.toLowerCase()
      if (lc === 'eldoret') {
        suggestedCounty = 'Uasin Gishu'
        break
      }
      if (lc === 'thika') {
        suggestedCounty = 'Kiambu'
        break
      }
      if (lc === 'malindi' || lc === 'watamu') {
        suggestedCounty = 'Kilifi'
        break
      }
      if (lc === 'naivasha') {
        suggestedCounty = 'Nakuru'
        break
      }
      if (lc === 'nyanyuki' || lc === 'nanyuki') {
        suggestedCounty = 'Laikipia'
        break
      }
    }
  }

  if (!suggestedCountry) {
    const lang = readHeader(headers, 'accept-language')
    const regionMatch = lang.match(/^[a-z]{2,3}-([A-Z]{2})\b/)
    if (regionMatch?.[1]) {
      const mapped = ISO2_COUNTRY_NAMES[regionMatch[1].toUpperCase()]
      const hit = mapped ? matchCountry(mapped) : null
      if (hit) {
        suggestedCountry = hit
        source = 'accept-language'
      }
    }
  }

  return {
    suggestedCountry,
    suggestedCounty,
    source,
    confirmed: false,
  }
}

export type EloDeltaResult = {
  ratingA: number
  ratingB: number
  deltaA: number
  deltaB: number
  expectedA: number
}

/**
 * Standard Elo update for a 1v1 match.
 * scoreA: 1 = A wins, 0.5 = draw, 0 = B wins.
 */
export function computeEloDelta(
  ratingA: number,
  ratingB: number,
  scoreA: 0 | 0.5 | 1,
  kFactor = ELO_DEFAULT_K,
): EloDeltaResult {
  const safeA = Number.isFinite(ratingA) ? ratingA : ELO_DEFAULT_RATING
  const safeB = Number.isFinite(ratingB) ? ratingB : ELO_DEFAULT_RATING
  const expectedA = 1 / (1 + Math.pow(10, (safeB - safeA) / 400))
  const expectedB = 1 - expectedA
  const scoreB = 1 - scoreA
  const deltaA = Math.round(kFactor * (scoreA - expectedA))
  const deltaB = Math.round(kFactor * (scoreB - expectedB))
  return {
    ratingA: Math.max(100, Math.round(safeA + deltaA)),
    ratingB: Math.max(100, Math.round(safeB + deltaB)),
    deltaA,
    deltaB,
    expectedA: Math.round(expectedA * 1000) / 1000,
  }
}

export function isEloActive(
  dailyActivePlayers: number,
  minThreshold = ELO_MIN_DAILY_ACTIVE,
  forceEnabled = false,
): boolean {
  if (forceEnabled) return true
  return Math.max(0, Math.floor(Number(dailyActivePlayers) || 0)) >= minThreshold
}

export function formatEloDisplay(
  rating: number | null | undefined,
  matches: number | null | undefined,
  eloActive: boolean,
): { label: string; provisional: boolean; active: boolean; numericRating: number } {
  const numericRating = Math.round(Number(rating) || ELO_DEFAULT_RATING)
  const played = Math.max(0, Math.floor(Number(matches) || 0))
  const provisional = played < ELO_PROVISIONAL_MATCHES
  if (!eloActive) {
    return {
      label: `Elo unlocks at ${ELO_MIN_DAILY_ACTIVE} daily players`,
      provisional,
      active: false,
      numericRating,
    }
  }
  return {
    label: provisional ? `${numericRating} (prov.)` : `${numericRating}`,
    provisional,
    active: true,
    numericRating,
  }
}

export type CountryLeadPlayer = {
  country?: string | null
  done: boolean
  score: number
  ms: number
}

export type CountryLeadRow = {
  country: string
  score: number
  ms: number
  finishedCount: number
  totalPlayers: number
}

export type Country1v1LeadResult = {
  rows: CountryLeadRow[]
  leadingCountry: string | null
  isTie: boolean
  distinctCountries: number
  hasFinished: boolean
}

/**
 * Aggregates scores by country for an individual 1v1 challenge.
 * Returns only country-level aggregates and whether one country leads or it's tied.
 */
export function computeCountry1v1Lead(players: CountryLeadPlayer[]): Country1v1LeadResult {
  const byCountry = new Map<string, CountryLeadRow>()
  for (const p of players) {
    const clean = matchCountry(p.country) ?? 'Kenya'
    const row = byCountry.get(clean) ?? {
      country: clean,
      score: 0,
      ms: 0,
      finishedCount: 0,
      totalPlayers: 0,
    }
    row.totalPlayers += 1
    if (p.done) {
      row.finishedCount += 1
      row.score += Number(p.score) || 0
      row.ms += Number(p.ms) || 0
    }
    byCountry.set(clean, row)
  }

  const rows = [...byCountry.values()].sort(
    (a, b) =>
      Number(b.finishedCount > 0) - Number(a.finishedCount > 0) ||
      b.score - a.score ||
      a.ms - b.ms ||
      a.country.localeCompare(b.country),
  )

  const finishedRows = rows.filter((r) => r.finishedCount > 0)
  const hasFinished = finishedRows.length > 0
  let leadingCountry: string | null = null
  let isTie = false

  if (finishedRows.length === 1) {
    leadingCountry = finishedRows[0].country
  } else if (finishedRows.length >= 2) {
    const [first, second] = finishedRows
    if (first.score === second.score && first.ms === second.ms) {
      isTie = true
    } else {
      leadingCountry = first.country
    }
  }

  return {
    rows,
    leadingCountry,
    isTie,
    distinctCountries: rows.length,
    hasFinished,
  }
}

export type CountyAttemptInput = {
  county?: string | null
  playerKey: string
  score: number
  ms: number
}

export type CountyLeaderboardRow = {
  county: string
  totalScore: number
  avgScore: number
  plays: number
  playerCount: number
  totalMs: number
}

/**
 * Rolls up attempts strictly by official Kenya county name.
 * Privacy guarantee: output never contains playerKey, username, email, or phone.
 */
export function aggregateCountyLeaderboard(
  entries: CountyAttemptInput[],
  options: { minPlayersPerCounty?: number } = {},
): CountyLeaderboardRow[] {
  const minPlayers = Math.max(1, Math.floor(options.minPlayersPerCounty ?? 1))
  const buckets = new Map<
    string,
    { county: string; totalScore: number; plays: number; totalMs: number; players: Set<string> }
  >()

  for (const e of entries) {
    const county = matchCounty(e.county)
    if (!county) continue
    const b = buckets.get(county) ?? {
      county,
      totalScore: 0,
      plays: 0,
      totalMs: 0,
      players: new Set<string>(),
    }
    b.totalScore += Number(e.score) || 0
    b.plays += 1
    b.totalMs += Math.max(0, Number(e.ms) || 0)
    if (e.playerKey) b.players.add(String(e.playerKey))
    buckets.set(county, b)
  }

  return [...buckets.values()]
    .filter((b) => b.players.size >= minPlayers)
    .map((b) => ({
      county: b.county,
      totalScore: b.totalScore,
      avgScore: b.plays > 0 ? Math.round((b.totalScore / b.plays) * 10) / 10 : 0,
      plays: b.plays,
      playerCount: b.players.size,
      totalMs: b.totalMs,
    }))
    .sort((a, b) => b.totalScore - a.totalScore || b.avgScore - a.avgScore || a.totalMs - b.totalMs || a.county.localeCompare(b.county))
}

export type QuestProgress = {
  completed: number
  total: number
  pct: number
  done: boolean
}

export function computeQuestProgress(
  questQuizIds: Array<string | number>,
  finishedQuizIds: Iterable<string | number>,
): QuestProgress {
  const uniqueQuest = [...new Set(questQuizIds.map((id) => String(id)).filter(Boolean))]
  const finished = new Set([...finishedQuizIds].map((id) => String(id)))
  const total = uniqueQuest.length
  const completed = uniqueQuest.filter((id) => finished.has(id)).length
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0
  return { completed, total, pct, done: total > 0 && completed === total }
}
