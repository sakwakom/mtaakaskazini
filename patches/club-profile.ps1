# club-profile.ps1  - installs the club profile page (/sports/teams/[id]).
# Run from anywhere:  powershell -ExecutionPolicy Bypass -File .\patches\club-profile.ps1
# Writes 7 NEW files and makes ONE small edit to src\app\(frontend)\sports\teams\page.tsx (team names become links).
# It refuses to overwrite a file that already exists with different content, and it writes nothing unless
# every check passes. A backup of the edited file is kept next to it (.bak-club).
& {
  Set-StrictMode -Version Latest
  $ErrorActionPreference = 'Stop'
  Set-Location C:\Projects\mtaakaskazini
  $root = (Get-Location).Path
  $u8 = [System.Text.UTF8Encoding]::new($false)
  $sha = [System.Security.Cryptography.SHA256]::Create()
  function Get-Lf([string]$text) { return ($text -replace "`r`n", "`n") }
  function Get-Hash([string]$text) { return ([BitConverter]::ToString($sha.ComputeHash($u8.GetBytes((Get-Lf $text)))) -replace '-', '').ToLower() }

  $files = New-Object System.Collections.ArrayList
  $c0 = @'
/**
 * flags.ts
 * Flag images for nationalities. flagFor("Kenyan") or flagFor("Kenya") gives { code, url, country }.
 * Squad players store a nationality word (Kenyan); countries.ts maps each word to its country, and
 * this file maps each country to its ISO code. Images come from flagcdn.com (a plain <img>, so no
 * Next image config is needed). Unknown values return null and the page simply shows no flag.
 */
import { COUNTRIES } from './countries'

const ISO: Record<string, string> = {
  Algeria: 'dz', Angola: 'ao', Benin: 'bj', Botswana: 'bw', 'Burkina Faso': 'bf', Burundi: 'bi',
  Cameroon: 'cm', 'Cape Verde': 'cv', 'Central African Republic': 'cf', Chad: 'td', Comoros: 'km',
  Congo: 'cg', 'DR Congo': 'cd', "C\u00f4te d'Ivoire": 'ci', Djibouti: 'dj', Egypt: 'eg',
  'Equatorial Guinea': 'gq', Eritrea: 'er', Eswatini: 'sz', Ethiopia: 'et', Gabon: 'ga',
  Gambia: 'gm', Ghana: 'gh', Guinea: 'gn', 'Guinea-Bissau': 'gw', Kenya: 'ke', Lesotho: 'ls',
  Liberia: 'lr', Libya: 'ly', Madagascar: 'mg', Malawi: 'mw', Mali: 'ml', Mauritania: 'mr',
  Mauritius: 'mu', Morocco: 'ma', Mozambique: 'mz', Namibia: 'na', Niger: 'ne', Nigeria: 'ng',
  Rwanda: 'rw', 'Sao Tome and Principe': 'st', Senegal: 'sn', Seychelles: 'sc',
  'Sierra Leone': 'sl', Somalia: 'so', 'South Africa': 'za', 'South Sudan': 'ss', Sudan: 'sd',
  Tanzania: 'tz', Togo: 'tg', Tunisia: 'tn', Uganda: 'ug', Zambia: 'zm', Zimbabwe: 'zw',
  Albania: 'al', Andorra: 'ad', Armenia: 'am', Austria: 'at', Azerbaijan: 'az', Belarus: 'by',
  Belgium: 'be', 'Bosnia and Herzegovina': 'ba', Bulgaria: 'bg', Croatia: 'hr', Cyprus: 'cy',
  'Czech Republic': 'cz', Denmark: 'dk', England: 'gb-eng', Estonia: 'ee', Finland: 'fi',
  France: 'fr', Georgia: 'ge', Germany: 'de', Greece: 'gr', Hungary: 'hu', Iceland: 'is',
  Ireland: 'ie', Italy: 'it', Kosovo: 'xk', Latvia: 'lv', Liechtenstein: 'li', Lithuania: 'lt',
  Luxembourg: 'lu', Malta: 'mt', Moldova: 'md', Monaco: 'mc', Montenegro: 'me',
  Netherlands: 'nl', 'North Macedonia': 'mk', 'Northern Ireland': 'gb-nir', Norway: 'no',
  Poland: 'pl', Portugal: 'pt', Romania: 'ro', Russia: 'ru', 'San Marino': 'sm',
  Scotland: 'gb-sct', Serbia: 'rs', Slovakia: 'sk', Slovenia: 'si', Spain: 'es', Sweden: 'se',
  Switzerland: 'ch', Turkey: 'tr', Ukraine: 'ua', Wales: 'gb-wls', Afghanistan: 'af',
  Bahrain: 'bh', Bangladesh: 'bd', Bhutan: 'bt', Brunei: 'bn', Cambodia: 'kh', China: 'cn',
  India: 'in', Indonesia: 'id', Iran: 'ir', Iraq: 'iq', Israel: 'il', Japan: 'jp', Jordan: 'jo',
  Kazakhstan: 'kz', Kuwait: 'kw', Kyrgyzstan: 'kg', Laos: 'la', Lebanon: 'lb', Malaysia: 'my',
  Maldives: 'mv', Mongolia: 'mn', Myanmar: 'mm', Nepal: 'np', 'North Korea': 'kp', Oman: 'om',
  Pakistan: 'pk', Palestine: 'ps', Philippines: 'ph', Qatar: 'qa', 'Saudi Arabia': 'sa',
  Singapore: 'sg', 'South Korea': 'kr', 'Sri Lanka': 'lk', Syria: 'sy', Tajikistan: 'tj',
  Thailand: 'th', 'Timor-Leste': 'tl', Turkmenistan: 'tm', 'United Arab Emirates': 'ae',
  Uzbekistan: 'uz', Vietnam: 'vn', Yemen: 'ye', 'Antigua and Barbuda': 'ag', Argentina: 'ar',
  Bahamas: 'bs', Barbados: 'bb', Belize: 'bz', Bolivia: 'bo', Brazil: 'br', Canada: 'ca',
  Chile: 'cl', Colombia: 'co', 'Costa Rica': 'cr', Cuba: 'cu', 'Dominican Republic': 'do',
  Ecuador: 'ec', 'El Salvador': 'sv', Grenada: 'gd', Guatemala: 'gt', Guyana: 'gy', Haiti: 'ht',
  Honduras: 'hn', Jamaica: 'jm', Mexico: 'mx', Nicaragua: 'ni', Panama: 'pa', Paraguay: 'py',
  Peru: 'pe', 'Saint Lucia': 'lc', Suriname: 'sr', 'Trinidad and Tobago': 'tt',
  'United States': 'us', Uruguay: 'uy', Venezuela: 've', Australia: 'au', Fiji: 'fj',
  Kiribati: 'ki', 'Marshall Islands': 'mh', Micronesia: 'fm', Nauru: 'nr', 'New Zealand': 'nz',
  Palau: 'pw', 'Papua New Guinea': 'pg', Samoa: 'ws', 'Solomon Islands': 'sb', Tonga: 'to',
  Tuvalu: 'tv', Vanuatu: 'vu',
}

const norm = (s: unknown) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/[^a-z]/g, '')

const BY_WORD = new Map<string, string>()
for (const c of COUNTRIES) {
  BY_WORD.set(norm(c.name), c.name)
  BY_WORD.set(norm(c.demonym), c.name)
}

export type Flag = { code: string; url: string; country: string }

/** Flag for a nationality word ("Kenyan") or a country name ("Kenya"); null when not recognised. */
export function flagFor(value: unknown): Flag | null {
  const country = BY_WORD.get(norm(value))
  const code = country ? ISO[country] : undefined
  if (!country || !code) return null
  return { code, country, url: `https://flagcdn.com/w40/${code}.png` }
}

export const FLAG_COUNTRIES = Object.keys(ISO)
'@
  [void]$files.Add(@{ Path = 'src\lib\flags.ts'; Text = ($c0 + "`n"); Hash = '7268ea705d847835c917d17ca07f4300c11b861e1bdad13717cd341a2db2f1ed' })

  $c1 = @'
/**
 * clubStats.ts
 * Pure maths for the club profile (no database, no imports from the app except seasonOf). Everything
 * the page shows is worked out here from rows the loader fetched:
 *   seasons      seasonKey() names a match's season, startYear() sorts them, seasonRange() gives its dates
 *   league       yearsInLeague() counts consecutive seasons in one series; tablePosition() finds the club
 *                in a table
 *   results      sideOf(), resultOf(), recent(), nextUp()
 *   players      playerStats() gives goals, assists, cards, appearances, minutes and clean sheets per
 *                player; goalsByCompetition() builds the scorers-by-competition table; top() ranks a stat
 *   squad        groupSquad() groups players by position; overlaps() tests a club-history spell
 *   call-ups     calledUp() counts the club's players named in national team call-ups
 * Own goals never count for the scorer. Rugby counts tries in place of goals. A match with no line-up
 * gives no appearances or clean sheets (nothing is guessed).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { seasonOf } from './season'

export const idOf = (v: any): any => (v && typeof v === 'object' ? (v.id ?? v.value) : v)
export const asList = (v: any): any[] => (Array.isArray(v) ? v : [])
const key = (s: unknown) => String(s ?? '').trim().toLowerCase()

/* ---------- seasons ---------- */
export const seasonKey = (comp: any, kickoff: string): string =>
  String(comp?.season ?? '').trim() || seasonOf(kickoff)

export const startYear = (season: string): number => {
  const m = /(\d{4})/.exec(String(season))
  return m ? Number(m[1]) : 0
}

export const sortSeasons = (list: string[]): string[] =>
  [...new Set(list.filter(Boolean))].sort((a, b) => startYear(b) - startYear(a) || b.localeCompare(a))

/** Start and end of a season ("2025/26" is 1 Jul 2025 to 30 Jun 2026; "2026" is the calendar year). */
export function seasonRange(season: string): { from: Date; to: Date } {
  const y = startYear(season)
  if (!y) return { from: new Date(0), to: new Date(8.64e15) }
  return /\d{4}\s*[/-]\s*\d{2,4}/.test(season)
    ? { from: new Date(Date.UTC(y, 6, 1)), to: new Date(Date.UTC(y + 1, 5, 30, 23, 59, 59)) }
    : { from: new Date(Date.UTC(y, 0, 1)), to: new Date(Date.UTC(y, 11, 31, 23, 59, 59)) }
}

/** Consecutive seasons ending at `current` (or the latest season before it) in which the club played. */
export function yearsInLeague(played: string[], current: string): { years: number; since: string } {
  const years = [...new Set(played.map(startYear).filter(Boolean))].sort((a, b) => b - a)
  const label = new Map(played.map((s) => [startYear(s), s]))
  let at = startYear(current)
  if (!years.includes(at)) at = years.find((y) => y <= at) ?? 0
  if (!at) return { years: 0, since: '' }
  let n = 0
  while (years.includes(at - n)) n++
  return { years: n, since: label.get(at - n + 1) ?? '' }
}

/* ---------- sides and results ---------- */
export type Side = 'home' | 'away'

export function sideOf(m: any, teamId: any, teamName: string): Side | null {
  if (idOf(m.homeTeam) != null && String(idOf(m.homeTeam)) === String(teamId)) return 'home'
  if (idOf(m.awayTeam) != null && String(idOf(m.awayTeam)) === String(teamId)) return 'away'
  if (key(m.home) === key(teamName)) return 'home'
  if (key(m.away) === key(teamName)) return 'away'
  return null
}

const finished = (m: any) =>
  m.status === 'finished' && m.homeScore != null && m.awayScore != null

export function resultOf(m: any, side: Side): 'W' | 'D' | 'L' | null {
  if (!finished(m)) return null
  const f = Number(side === 'home' ? m.homeScore : m.awayScore)
  const a = Number(side === 'home' ? m.awayScore : m.homeScore)
  return f > a ? 'W' : f === a ? 'D' : 'L'
}

export const byKickoff = (a: any, b: any) => String(a.kickoff).localeCompare(String(b.kickoff))

/** The latest n finished matches, newest first. */
export const recent = (matches: any[], n: number): any[] =>
  matches.filter(finished).sort((a, b) => byKickoff(b, a)).slice(0, n)

/** The live match, else the next scheduled one. */
export function nextUp(matches: any[], now = Date.now()): any | null {
  const live = matches.find((m) => m.status === 'live' || m.status === 'halftime')
  if (live) return live
  return (
    matches
      .filter((m) => m.status === 'scheduled' && Date.parse(m.kickoff) >= now - 3 * 3_600_000)
      .sort(byKickoff)[0] ?? null
  )
}

export const formString = (matches: any[], teamId: any, teamName: string, n = 5): string =>
  recent(matches, n)
    .reverse()
    .map((m) => resultOf(m, sideOf(m, teamId, teamName) ?? 'home') ?? '')
    .join('')

/* ---------- league table ---------- */
export type TablePos = { group: string; pos: number; total: number; row: any; rows: any[] }

export function tablePosition(tables: { group: string; rows: any[] }[], names: string[]): TablePos | null {
  const want = new Set(names.map(key).filter(Boolean))
  for (const t of tables) {
    const i = t.rows.findIndex((r) => want.has(key(r.team)))
    if (i >= 0) return { group: t.group, pos: i + 1, total: t.rows.length, row: t.rows[i], rows: t.rows }
  }
  return null
}

/** Rows to show in a mini table: the top rows plus a window around the club. */
export function windowRows(rows: any[], pos: number, top = 3, around = 2): { row: any; pos: number }[] {
  const keep = new Set<number>()
  for (let i = 1; i <= Math.min(top, rows.length); i++) keep.add(i)
  for (let i = pos - around; i <= pos + around; i++) if (i >= 1 && i <= rows.length) keep.add(i)
  if (rows.length <= 12) for (let i = 1; i <= rows.length; i++) keep.add(i)
  return [...keep].sort((a, b) => a - b).map((p) => ({ row: rows[p - 1], pos: p }))
}

/* ---------- player stats ---------- */
export type PStat = {
  key: string
  id: string | null
  name: string
  goals: number
  assists: number
  yellow: number
  red: number
  apps: number
  starts: number
  minutes: number
  cleanSheets: number
}
export type StatKey = 'goals' | 'assists' | 'minutes' | 'apps' | 'yellow' | 'red' | 'cleanSheets'

export const FOOTBALL_STATS: { key: StatKey; label: string; short: string }[] = [
  { key: 'goals', label: 'Goals', short: 'G' },
  { key: 'assists', label: 'Assists', short: 'A' },
  { key: 'cleanSheets', label: 'Clean sheets', short: 'CS' },
  { key: 'apps', label: 'Appearances', short: 'Apps' },
  { key: 'minutes', label: 'Minutes played', short: 'Min' },
  { key: 'yellow', label: 'Yellow cards', short: 'YC' },
  { key: 'red', label: 'Red cards', short: 'RC' },
]
export const RUGBY_STATS: { key: StatKey; label: string; short: string }[] = [
  { key: 'goals', label: 'Tries', short: 'T' },
  { key: 'apps', label: 'Appearances', short: 'Apps' },
  { key: 'minutes', label: 'Minutes played', short: 'Min' },
  { key: 'yellow', label: 'Yellow cards', short: 'YC' },
  { key: 'red', label: 'Red cards', short: 'RC' },
]

const SCORING = (rugby: boolean) => (rugby ? ['try'] : ['goal', 'penalty'])

/**
 * Per-player totals for this club from finished matches.
 * `pm` is the output of playerMinutes(): a Map keyed by squad id with apps, starts and minutes.
 * `names` maps squad ids to names. `lineups` give each match's goalkeeper for clean sheets.
 */
export function playerStats(
  matches: any[],
  teamId: any,
  teamName: string,
  opts: { rugby: boolean; names: Map<string, string>; pm?: Map<string, any>; lineups?: any[] },
): Map<string, PStat> {
  const out = new Map<string, PStat>()
  const get = (id: string | null, typed: string): PStat => {
    const k = id ? `ref:${id}` : `txt:${key(typed)}`
    let r = out.get(k)
    if (!r) {
      r = {
        key: k, id, name: (id && opts.names.get(id)) || typed || 'Unknown',
        goals: 0, assists: 0, yellow: 0, red: 0, apps: 0, starts: 0, minutes: 0, cleanSheets: 0,
      }
      out.set(k, r)
    }
    return r
  }
  const scoring = SCORING(opts.rugby)
  for (const m of matches.filter(finished)) {
    const side = sideOf(m, teamId, teamName)
    if (!side) continue
    for (const e of asList(m.events)) {
      const ref = idOf(e.playerRef)
      const typed = String(e.player ?? '').trim()
      const mine = e.team === side
      if (mine && (ref != null || typed)) {
        const p = () => get(ref != null ? String(ref) : null, typed)
        if (scoring.includes(e.type)) p().goals++
        else if (e.type === 'assist') p().assists++
        else if (e.type === 'yellow') p().yellow++
        else if (e.type === 'red' || e.type === 'second-yellow') p().red++
      }
      const a = idOf(e.assistRef)
      if (mine && a != null && scoring.includes(e.type)) get(String(a), '').assists++
    }
  }
  for (const [id, v] of opts.pm ?? []) {
    if (!opts.names.has(String(id)) && !out.has(`ref:${id}`)) continue
    const r = get(String(id), '')
    r.apps = v.apps
    r.starts = v.starts
    r.minutes = v.minutes
  }
  const done = new Map(matches.filter(finished).map((m) => [String(m.id), m]))
  for (const l of opts.lineups ?? []) {
    const m = done.get(String(idOf(l.match)))
    const side = m ? sideOf(m, teamId, teamName) : null
    if (!m || !side || l.side !== side) continue
    const conceded = Number(side === 'home' ? m.awayScore : m.homeScore)
    const gk = idOf(l.goalkeeper)
    if (conceded === 0 && gk != null) get(String(gk), '').cleanSheets++
  }
  return out
}

export type TopRow = { rank: number; stat: PStat; value: number }

export function top(stats: Map<string, PStat>, by: StatKey, n = 3): TopRow[] {
  return [...stats.values()]
    .filter((p) => p[by] > 0)
    .sort((a, b) => b[by] - a[by] || b.apps - a.apps || a.name.localeCompare(b.name))
    .slice(0, n)
    .map((stat, i) => ({ rank: i + 1, stat, value: stat[by] }))
}

/** Scorers across competitions: one row per player, one column per competition, then the total. */
export function goalsByCompetition(
  matches: any[],
  teamId: any,
  teamName: string,
  rugby: boolean,
  names: Map<string, string>,
  compName: (id: any) => string,
) {
  const scoring = SCORING(rugby)
  const rows = new Map<string, { key: string; id: string | null; name: string; by: Record<string, number>; total: number }>()
  const comps = new Map<string, string>()
  for (const m of matches.filter(finished)) {
    const side = sideOf(m, teamId, teamName)
    if (!side) continue
    const cid = String(idOf(m.competition))
    for (const e of asList(m.events)) {
      if (e.team !== side || !scoring.includes(e.type)) continue
      const ref = idOf(e.playerRef)
      const typed = String(e.player ?? '').trim()
      if (ref == null && !typed) continue
      const k = ref != null ? `ref:${ref}` : `txt:${key(typed)}`
      const r = rows.get(k) ?? {
        key: k, id: ref != null ? String(ref) : null,
        name: (ref != null && names.get(String(ref))) || typed || 'Unknown', by: {}, total: 0,
      }
      r.by[cid] = (r.by[cid] ?? 0) + 1
      r.total++
      rows.set(k, r)
      comps.set(cid, compName(m.competition))
    }
  }
  const order = [...comps.entries()]
    .map(([id, name]) => ({ id, name, total: [...rows.values()].reduce((n, r) => n + (r.by[id] ?? 0), 0) }))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name))
  return {
    comps: order,
    rows: [...rows.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name)),
  }
}

/* ---------- squad ---------- */
export const POSITION_GROUPS: { label: string; codes: string[] }[] = [
  { label: 'Goalkeepers', codes: ['GK'] },
  { label: 'Defenders', codes: ['RB', 'CB', 'LB'] },
  { label: 'Midfielders', codes: ['MID'] },
  { label: 'Forwards', codes: ['LW', 'RW', 'S'] },
]

export function groupSquad<T extends { position?: string | null; shirtNumber?: number | null; name?: string }>(
  players: T[],
): { label: string; players: T[] }[] {
  const known = new Set(POSITION_GROUPS.flatMap((g) => g.codes))
  const sort = (l: T[]) =>
    [...l].sort(
      (a, b) =>
        (a.shirtNumber ?? 999) - (b.shirtNumber ?? 999) || String(a.name).localeCompare(String(b.name)),
    )
  const groups = POSITION_GROUPS.map((g) => ({
    label: g.label,
    players: sort(players.filter((p) => g.codes.includes(String(p.position)))),
  }))
  const rest = players.filter((p) => !known.has(String(p.position)))
  if (rest.length) groups.push({ label: groups.some((g) => g.players.length) ? 'Other' : 'Players', players: sort(rest) })
  return groups.filter((g) => g.players.length)
}

/** Does a club-history spell overlap a date range? An empty "to" means still there. */
export function overlaps(spell: { fromDate?: string | null; toDate?: string | null }, r: { from: Date; to: Date }): boolean {
  const from = spell.fromDate ? new Date(spell.fromDate) : new Date(0)
  const to = spell.toDate ? new Date(spell.toDate) : new Date(8.64e15)
  return from <= r.to && to >= r.from
}

/* ---------- national team call-ups ---------- */
/**
 * Club players named (status "called") in call-ups dated inside `range`.
 * `canon` maps any squad record id to the id that stands for the person (samePerson links), so a
 * player called on a national record still counts for his club.
 */
export function calledUp(
  callUps: any[],
  clubPlayerIds: string[],
  canon: (id: string) => string,
  range: { from: Date; to: Date },
): { count: number; byTeam: Map<string, number>; ids: Set<string> } {
  const mine = new Set(clubPlayerIds.map((id) => canon(String(id))))
  const ids = new Set<string>()
  const per = new Map<string, Set<string>>()
  for (const c of callUps) {
    const d = new Date(c.date)
    if (!(d >= range.from && d <= range.to)) continue
    for (const r of asList(c.players)) {
      if ((r.status ?? 'called') !== 'called') continue
      const pid = idOf(r.player)
      if (pid == null) continue
      const who = canon(String(pid))
      if (!mine.has(who)) continue
      ids.add(who)
      const t = String(idOf(c.team))
      per.set(t, (per.get(t) ?? new Set()).add(who))
    }
  }
  return { count: ids.size, byTeam: new Map([...per].map(([t, s]) => [t, s.size])), ids }
}

/* ---------- misc ---------- */
export const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

export function compact(list: (string | null | undefined | false)[]): string[] {
  return list.filter(Boolean) as string[]
}
'@
  [void]$files.Add(@{ Path = 'src\lib\clubStats.ts'; Text = ($c1 + "`n"); Hash = '73c326c91a00ee86a3a82680ca5a617845f20df5d5d90e695dbe853d4cddb6cc' })

  $c2 = @'
/**
 * clubData.ts (server only)
 * Loads everything the club profile page (/sports/teams/[id]) needs, in as few queries as the tab allows.
 * Only the tab being shown loads its own extras: standings need the league tables, squad and stats need
 * line-ups, News needs the tag's stories. Nothing is written. The maths lives in clubStats.ts.
 *   season      ?season= or the club's latest season; ?comp= narrows fixtures, results and stats to one competition
 *   league      the club's league in the chosen season (format "league", most recent match) with its table
 *   squad       players on the books now, plus (for other seasons) everyone in a line-up that season and
 *               anyone whose club history shows a spell at the club in that season
 *   call-ups    club players named in national team call-ups during the CURRENT season, linked through
 *               "Same person as" so a national record counts for his club
 *   stadium     a ground that lists the club under Home teams, else the ground most used for home matches
 *   news        stories carrying the tag whose title (or slug) is the club's name
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Where } from 'payload'
import { getPayloadClient, publishedWhere } from './articles'
import { loadCompetition } from './competitionData'
import { playerMinutes } from './minutes'
import * as S from './clubStats'

export type Tab = 'overview' | 'fixtures' | 'results' | 'standings' | 'squad' | 'stats' | 'news'
export const TABS: [Tab, string][] = [
  ['overview', 'Overview'],
  ['fixtures', 'Fixtures'],
  ['results', 'Results'],
  ['standings', 'Standings'],
  ['squad', 'Squad'],
  ['stats', 'Player stats'],
  ['news', 'News'],
]
export type Params = { tab?: string; season?: string; comp?: string; stat?: string; view?: string }

const url = (v: any): string | null => (v && typeof v === 'object' && v.url ? String(v.url) : null)
const uniq = <T,>(a: T[]) => [...new Set(a)]
const chunk = <T,>(a: T[], n = 200): T[][] => {
  const out: T[][] = []
  for (let i = 0; i < a.length; i += n) out.push(a.slice(i, i + n))
  return out
}

export async function loadTeamHead(id: number) {
  const payload = await getPayloadClient()
  return (await payload.findByID({ collection: 'teams', id, depth: 1 }).catch(() => null)) as any
}

export async function loadClub(id: number, sp: Params) {
  const payload = await getPayloadClient()
  const team = await loadTeamHead(id)
  if (!team) return null
  const name = String(team.name)
  const tab: Tab = (TABS.find(([k]) => k === sp.tab)?.[0] ?? 'overview') as Tab
  const sportSlug = String(team.sport?.slug ?? '')

  /* ---- every match of the club ---- */
  const raw = (
    await payload.find({
      collection: 'matches',
      where: {
        and: [
          { hidden: { not_equals: true } },
          { or: [{ homeTeam: { equals: id } }, { awayTeam: { equals: id } }] },
        ],
      } as Where,
      select: {
        kickoff: true, status: true, homeScore: true, awayScore: true, home: true, away: true,
        homeTeam: true, awayTeam: true, competition: true, round: true, group: true, events: true,
        isNeutral: true, minute: true, venue: true, note: true,
      } as any,
      sort: '-kickoff',
      limit: 3000,
      pagination: false,
      depth: 0,
    })
  ).docs as any[]

  const compIds = uniq(raw.map((m) => S.idOf(m.competition)).filter(Boolean))
  const comps = compIds.length
    ? ((
        await payload.find({
          collection: 'competitions',
          where: { id: { in: compIds } } as Where,
          depth: 1,
          limit: 500,
          pagination: false,
        })
      ).docs as any[])
    : []
  const compById = new Map<string, any>(comps.map((c) => [String(c.id), c]))
  const compOf = (m: any) => compById.get(String(S.idOf(m.competition)))
  const seasonOfMatch = (m: any) => S.seasonKey(compOf(m), m.kickoff)

  const seasons = S.sortSeasons(raw.map(seasonOfMatch))
  const currentSeason = seasons[0] ?? ''
  const season = sp.season && seasons.includes(sp.season) ? sp.season : currentSeason
  const inSeason = raw.filter((m) => seasonOfMatch(m) === season)
  const seasonComps = uniq(inSeason.map((m) => String(S.idOf(m.competition)))).map((cid) => ({
    id: cid,
    name: String(compById.get(cid)?.name ?? 'Competition'),
  }))
  const compId = seasonComps.some((c) => c.id === sp.comp) ? String(sp.comp) : ''
  const matches = compId ? inSeason.filter((m) => String(S.idOf(m.competition)) === compId) : inSeason
  const rugby = /rugby/i.test(sportSlug) || /rugby/i.test(String(compOf(matches[0] ?? raw[0])?.sport?.slug ?? ''))

  /* ---- opponents' crests ---- */
  const teamIds = uniq(
    raw.flatMap((m) => [S.idOf(m.homeTeam), S.idOf(m.awayTeam)]).filter(Boolean).map(String),
  )
  const teamDocs = (
    await Promise.all(
      chunk(teamIds).map((ids) =>
        payload.find({
          collection: 'teams',
          where: { id: { in: ids } } as Where,
          select: { name: true, logo: true } as any,
          depth: 1,
          limit: ids.length,
          pagination: false,
        }),
      ),
    )
  ).flatMap((r) => r.docs as any[])
  const crests: Record<string, string | null> = {}
  for (const t of teamDocs) crests[String(t.id)] = url(t.logo)
  crests[String(id)] = url(team.logo)

  /* ---- league in the chosen season ---- */
  const leagues = seasonComps
    .map((c) => ({ c, comp: compById.get(c.id) }))
    .filter((x) => x.comp?.format === 'league')
    .map((x) => ({
      ...x,
      last: inSeason.filter((m) => String(S.idOf(m.competition)) === x.c.id).map((m) => m.kickoff).sort().pop() ?? '',
    }))
    .sort((a, b) => String(b.last).localeCompare(String(a.last)))
  const leagueComp = leagues[0]?.comp ?? null
  const series = String(leagueComp?.series ?? '').trim()
  const playedSeasons = series
    ? raw.filter((m) => String(compOf(m)?.series ?? '').trim() === series).map(seasonOfMatch)
    : leagueComp
      ? raw.filter((m) => String(S.idOf(m.competition)) === String(leagueComp.id)).map(seasonOfMatch)
      : []
  const inLeague = S.yearsInLeague(playedSeasons, season)

  let table: S.TablePos | null = null
  let views: any = null
  let teamLinks: Record<string, { id: string; logo: string | null }> = {}
  if (leagueComp && (tab === 'overview' || tab === 'standings')) {
    const data: any = await loadCompetition(Number(leagueComp.id)).catch(() => null)
    views = data?.precomputed?.tables ?? null
    table = views ? S.tablePosition(views.league, [name, team.displayName]) : null
    const names = uniq(
      ((views?.league ?? []) as any[]).flatMap((t: any) => t.rows.map((r: any) => String(r.team))),
    )
    if (names.length) {
      const found = (
        await payload.find({
          collection: 'teams',
          where: { name: { in: names } } as Where,
          select: { name: true, logo: true } as any,
          depth: 1,
          limit: names.length + 5,
          pagination: false,
        })
      ).docs as any[]
      for (const t of found) teamLinks[String(t.name).trim().toLowerCase()] = { id: String(t.id), logo: url(t.logo) }
      for (const [k, v] of Object.entries(data?.logos ?? {})) {
        teamLinks[k] = teamLinks[k] ?? { id: '', logo: String(v) }
      }
    }
  }

  /* ---- squad on the books now ---- */
  const current = (
    await payload.find({
      collection: 'squad-players',
      where: { team: { equals: id } } as Where,
      select: { name: true, shirtNumber: true, position: true, nationality: true, samePerson: true, dateOfBirth: true } as any,
      depth: 0,
      limit: 500,
      pagination: false,
      sort: 'shirtNumber',
    })
  ).docs as any[]

  /* ---- line-ups (squad and stats tabs) ---- */
  let lineups: any[] = []
  if (tab === 'squad' || tab === 'stats') {
    const ids = matches.filter((m) => m.status === 'finished').map((m) => m.id)
    const all = ids.length
      ? ((
          await payload.find({
            collection: 'lineups',
            where: { match: { in: ids } } as Where,
            depth: 0,
            limit: 5000,
            pagination: false,
          })
        ).docs as any[])
      : []
    const bySide = new Map(matches.map((m) => [String(m.id), S.sideOf(m, id, name)]))
    lineups = all.filter((l) => bySide.get(String(S.idOf(l.match))) === l.side)
  }
  const lineupIds = uniq(
    lineups.flatMap((l) =>
      [
        S.idOf(l.goalkeeper),
        ...S.asList(l.starting).map((r) => S.idOf(r.player)),
        ...S.asList(l.startingMore).map((r) => S.idOf(r.player)),
        ...S.asList(l.substitutes).map((r) => S.idOf(r.player)),
      ].filter(Boolean).map(String),
    ),
  )

  /* ---- names for scorers and line-ups ---- */
  const eventIds = uniq(
    matches.flatMap((m) =>
      S.asList(m.events).flatMap((e) => [S.idOf(e.playerRef), S.idOf(e.assistRef)]).filter(Boolean).map(String),
    ),
  )
  const known = new Map<string, any>(current.map((p) => [String(p.id), p]))
  const need = uniq([...eventIds, ...lineupIds]).filter((x) => !known.has(x))
  if (need.length && (tab === 'overview' || tab === 'stats' || tab === 'squad')) {
    const more = (
      await Promise.all(
        chunk(need).map((ids) =>
          payload.find({
            collection: 'squad-players',
            where: { id: { in: ids } } as Where,
            select: { name: true, shirtNumber: true, position: true, nationality: true, samePerson: true } as any,
            depth: 0,
            limit: ids.length,
            pagination: false,
          }),
        ),
      )
    ).flatMap((r) => r.docs as any[])
    for (const p of more) known.set(String(p.id), p)
  }
  const names = new Map<string, string>([...known].map(([k, p]) => [k, String(p.name)]))

  /* ---- player stats ---- */
  const done = matches.filter((m) => m.status === 'finished')
  const pm = tab === 'stats' && lineups.length ? playerMinutes(done, lineups).players : undefined
  const stats = S.playerStats(done, id, name, { rugby, names, pm, lineups })
  const scorers = S.goalsByCompetition(done, id, name, rugby, names, (c: any) =>
    String(compById.get(String(S.idOf(c)))?.name ?? 'Competition'),
  )

  /* ---- squad for the chosen season ---- */
  const range = S.seasonRange(season)
  let squad: any[] = []
  if (tab === 'squad') {
    const mine = new Map<string, any>()
    if (season === currentSeason) for (const p of current) mine.set(String(p.id), p)
    for (const pid of lineupIds) if (known.has(pid)) mine.set(pid, known.get(pid))
    const spells = (
      await payload.find({
        collection: 'squad-players',
        where: { 'clubHistory.team': { equals: id } } as any,
        select: { name: true, shirtNumber: true, position: true, nationality: true, clubHistory: true } as any,
        depth: 0,
        limit: 500,
        pagination: false,
      })
    ).docs as any[]
    for (const p of spells) {
      const hit = S.asList(p.clubHistory).some(
        (h) => String(S.idOf(h.team)) === String(id) && S.overlaps(h, range),
      )
      if (hit) mine.set(String(p.id), p)
    }
    squad = [...mine.values()]
  }

  /* ---- coach ---- */
  let coaches: any[] = []
  if (tab === 'squad') {
    const stints = (
      await payload.find({
        collection: 'coach-stints',
        where: { and: [{ team: { equals: id } }, { role: { equals: 'head-coach' } }] } as Where,
        depth: 1,
        limit: 100,
        pagination: false,
        sort: '-startDate',
      })
    ).docs as any[]
    coaches = stints
      .filter((s) => S.overlaps({ fromDate: s.startDate, toDate: s.endDate }, range))
      .map((s) => s.coach)
      .filter((c) => c && typeof c === 'object')
  }

  /* ---- national team call-ups this season ---- */
  const cur = S.seasonRange(currentSeason)
  let callUps = { count: 0, topTeam: '' }
  if (currentSeason && current.length) {
    const cu = (
      await payload.find({
        collection: 'call-ups',
        where: {
          and: [
            { date: { greater_than_equal: cur.from.toISOString() } },
            { date: { less_than_equal: cur.to.toISOString() } },
          ],
        } as Where,
        depth: 0,
        limit: 500,
        pagination: false,
      })
    ).docs as any[]
    const calledIds = uniq(cu.flatMap((c) => S.asList(c.players).map((r) => String(S.idOf(r.player))).filter(Boolean)))
    const links = new Map<string, string>(current.map((p) => [String(p.id), String(S.idOf(p.samePerson) ?? p.id)]))
    const missing = calledIds.filter((x) => !links.has(x))
    for (const ids of chunk(missing)) {
      const r = (
        await payload.find({
          collection: 'squad-players',
          where: { id: { in: ids } } as Where,
          select: { samePerson: true } as any,
          depth: 0,
          limit: ids.length,
          pagination: false,
        })
      ).docs as any[]
      for (const p of r) links.set(String(p.id), String(S.idOf(p.samePerson) ?? p.id))
    }
    const res = S.calledUp(cu, current.map((p) => String(p.id)), (x) => links.get(x) ?? x, cur)
    const best = [...res.byTeam].sort((a, b) => b[1] - a[1])[0]
    callUps = { count: res.count, topTeam: best?.[0] ?? '' }
  }

  /* ---- home ground ---- */
  let stadium: { id: any; name: string; capacity: number | null; designated: boolean } | null = null
  const owned = (
    await payload.find({
      collection: 'stadiums',
      where: { or: [{ homeTeams: { equals: id } }, { ownerTeam: { equals: id } }] } as Where,
      select: { name: true, capacity: true } as any,
      sort: '-capacity',
      depth: 0,
      limit: 5,
      pagination: false,
    })
  ).docs as any[]
  if (owned[0]) stadium = { id: owned[0].id, name: String(owned[0].name), capacity: owned[0].capacity ?? null, designated: true }
  else {
    const tally = new Map<string, number>()
    for (const m of raw)
      if (S.sideOf(m, id, name) === 'home' && !m.isNeutral && m.venue) {
        const v = typeof m.venue === 'object' ? String(m.venue.id ?? '') : String(m.venue)
        if (v) tally.set(v, (tally.get(v) ?? 0) + 1)
      }
    const bestV = [...tally].sort((a, b) => b[1] - a[1])[0]?.[0]
    if (bestV) {
      const asId = /^\d+$/.test(bestV)
      const g = (
        await payload.find({
          collection: 'stadiums',
          where: (asId ? { id: { equals: Number(bestV) } } : { name: { equals: bestV } }) as Where,
          select: { name: true, capacity: true } as any,
          depth: 0,
          limit: 1,
        })
      ).docs[0] as any
      stadium = g
        ? { id: g.id, name: String(g.name), capacity: g.capacity ?? null, designated: false }
        : asId ? null : { id: null, name: bestV, capacity: null, designated: false }
    }
  }

  /* ---- stories ---- */
  let stories: any[] = []
  let tagTitle = name
  {
    const tag = (
      await payload.find({
        collection: 'tags',
        where: { or: [{ title: { equals: name } }, { slug: { equals: S.slugify(name) } }] } as Where,
        depth: 0,
        limit: 1,
      })
    ).docs[0] as any
    if (tag) {
      tagTitle = String(tag.title)
      stories = (
        await payload.find({
          collection: 'articles',
          where: publishedWhere([{ tags: { in: [tag.id] } }]),
          sort: '-publishedAt',
          limit: tab === 'news' ? 30 : 3,
          depth: 1,
        })
      ).docs as any[]
    }
  }

  return {
    id, team, name, tab, sportSlug, rugby, logo: url(team.logo), crests,
    seasons, currentSeason, season, seasonComps, compId, matches, form: S.formString(inSeason, id, name),
    compName: (m: any) => String(compOf(m)?.name ?? ''),
    league: leagueComp ? { id: leagueComp.id, name: String(leagueComp.name) } : null,
    inLeague, table, views, teamLinks,
    current, squadSize: current.length, squad, coaches, known,
    stats, scorers, callUps, stadium, stories, tagTitle,
    honours: S.asList(team.honours),
  }
}

export type ClubData = NonNullable<Awaited<ReturnType<typeof loadClub>>>
'@
  [void]$files.Add(@{ Path = 'src\lib\clubData.ts'; Text = ($c2 + "`n"); Hash = '248edb42b0d0e9ccf48ae58735a9eeaca7ad0e851317a2836153de563a0217bf' })

  $c3 = @'
/**
 * ClubKit.tsx
 * Small building blocks for the club profile, all server components. Design rules used everywhere here:
 *   TYPE     four sizes only, the app's own classes: type-display 38, type-title 18, type-body 14,
 *            type-mono 11. No other font size is used on the club page.
 *   RADIUS   one rule for nested corners: inner radius = outer radius - padding. A panel is 12px with
 *            8px padding, so anything with its own background inside it is 4px. Rows that run edge to
 *            edge are clipped by the panel, and chips inside a tile are square (4 - 8 is below zero).
 *   SHADOW   two levels: shadow-card for panels, shadow-float for anything that floats (none on this page).
 *   COLOUR   the live palette: bg #101a14, text white (60% for secondary, never less), lime #83c68e for
 *            accents. Lime fills always carry dark text (#101a14); win/draw/loss use lime, grey, #ff6b61.
 */
/* eslint-disable @typescript-eslint/no-explicit-any, @next/next/no-img-element */
import Link from 'next/link'
import type { ReactNode } from 'react'
import { flagFor } from '@/lib/flags'

export const PANEL = 'rounded-[12px] border border-white/[0.13] bg-white/[0.03] p-[8px] shadow-card'
export const TILE = 'rounded-[4px] bg-white/[0.06] p-[8px]'
export const ROW_HOVER = 'transition-colors hover:bg-accent/10 motion-reduce:transition-none'
export const TH = 'type-mono px-[8px] py-[8px] text-right font-normal text-white/60 whitespace-nowrap'
export const TD = 'type-body px-[8px] py-[8px] text-right tabular-nums whitespace-nowrap'

export const day = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Africa/Nairobi' })
export const dayYear = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Nairobi' })
export const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Nairobi' })
export const ordinal = (n: number) => `${n}${['th', 'st', 'nd', 'rd'][(n % 100 >> 3) ^ 1 && n % 10] || 'th'}`

export function Crest({ src, name, size = 24 }: { src?: string | null; name: string; size?: number }) {
  const box = { width: size, height: size }
  return src ? (
    <img src={src} alt="" style={box} className="shrink-0 object-contain" loading="lazy" />
  ) : (
    <span
      aria-hidden="true"
      style={box}
      className="type-mono grid shrink-0 place-items-center rounded-[4px] bg-white/10 text-white/60"
    >
      {name.slice(0, 1)}
    </span>
  )
}

export function Flag({ nationality, withName = false }: { nationality?: string | null; withName?: boolean }) {
  const f = flagFor(nationality)
  if (!f) return withName && nationality ? <span>{nationality}</span> : null
  return (
    <span className="inline-flex items-center gap-[4px]">
      <img
        src={f.url}
        alt={f.country}
        title={f.country}
        width={16}
        height={12}
        loading="lazy"
        className="h-[12px] w-[16px] border border-white/20 object-cover"
      />
      {withName && <span>{f.country}</span>}
    </span>
  )
}

export function PanelHead({ title, sub, href, label }: { title: string; sub?: string; href?: string; label?: string }) {
  return (
    <div className="flex items-start justify-between gap-[8px] px-[8px] pb-[8px] pt-[8px]">
      <div className="min-w-0">
        <h2 className="type-title text-white">{title}</h2>
        {sub && <p className="type-mono text-white/60">{sub}</p>}
      </div>
      {href && (
        <Link
          href={href}
          aria-label={label ?? title}
          className="type-body grid h-[32px] w-[32px] shrink-0 place-items-center rounded-[4px] bg-white/[0.06] text-white transition-colors hover:bg-accent/10 hover:text-accent motion-reduce:transition-none"
        >
          &rarr;
        </Link>
      )}
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="type-body px-[8px] py-[16px] text-white/60">{children}</p>
}

export function Tile({ label, value, sub, href }: { label: string; value: ReactNode; sub?: ReactNode; href?: string }) {
  return (
    <div className={`${TILE} ki-card ${href ? ROW_HOVER : ''}`}>
      <p className="type-mono text-accent">{label}</p>
      <p className="type-title text-white">
        {href ? (
          <Link href={href} className="ki-card-main">
            {value}
          </Link>
        ) : (
          value
        )}
      </p>
      {sub && <p className="type-mono text-white/60">{sub}</p>}
    </div>
  )
}

/** One match row: date and status, home side, score, away side. The whole row opens the match. */
export function MatchRow({ m, club, crests }: { m: any; club: { id: any; name: string }; crests: Record<string, string | null> }) {
  const mine = String(m.homeTeam?.id ?? m.homeTeam) === String(club.id) ? 'home' : String(m.awayTeam?.id ?? m.awayTeam) === String(club.id) ? 'away' : null
  const res =
    m.status === 'finished' && m.homeScore != null
      ? (() => {
          const f = Number(mine === 'away' ? m.awayScore : m.homeScore)
          const a = Number(mine === 'away' ? m.homeScore : m.awayScore)
          return f > a ? 'W' : f === a ? 'D' : 'L'
        })()
      : null
  const bar = res === 'W' ? 'border-l-accent' : res === 'D' ? 'border-l-white/40' : res === 'L' ? 'border-l-[#ff6b61]' : 'border-l-transparent'
  const status =
    m.status === 'finished' ? 'FT' : m.status === 'live' ? (m.minute ? `${m.minute}` : 'Live') : m.status === 'halftime' ? 'HT' : m.status === 'postponed' ? 'PP' : clock(m.kickoff)
  const live = m.status === 'live' || m.status === 'halftime'
  const showScore = m.homeScore != null && m.awayScore != null && m.status !== 'scheduled'
  const hid = String(m.homeTeam?.id ?? m.homeTeam ?? '')
  const aid = String(m.awayTeam?.id ?? m.awayTeam ?? '')
  return (
    <li className={`ki-card rounded-[4px] border-l-4 ${bar} bg-white/[0.03] ${ROW_HOVER}`}>
      <Link
        href={`/match/${m.id}`}
        className="ki-card-main grid grid-cols-[52px_minmax(0,1fr)_24px_56px_24px_minmax(0,1fr)] items-center gap-[8px] px-[8px] py-[12px]"
      >
        <span className="type-mono text-white/60">
          {day(m.kickoff)}
          <br />
          <span className={live ? 'text-[#ff6b61]' : 'text-white'}>{status}</span>
        </span>
        <span className={`type-body truncate text-right ${mine === 'home' ? 'font-bold text-white' : 'text-white/80'}`}>{m.home}</span>
        <Crest src={crests[hid]} name={String(m.home)} />
        <span className="type-title text-center tabular-nums text-white">{showScore ? `${m.homeScore} - ${m.awayScore}` : 'v'}</span>
        <Crest src={crests[aid]} name={String(m.away)} />
        <span className={`type-body truncate ${mine === 'away' ? 'font-bold text-white' : 'text-white/80'}`}>{m.away}</span>
      </Link>
    </li>
  )
}

export function FormChips({ form }: { form: string }) {
  if (!form) return null
  const cls: Record<string, string> = {
    W: 'bg-accent text-[#101a14]',
    D: 'bg-white/20 text-white',
    L: 'bg-[#ff6b61] text-[#101a14]',
  }
  return (
    <span className="inline-flex gap-[4px]" aria-label={`Last ${form.length}: ${form}`}>
      {form.split('').map((c, i) => (
        <span key={i} className={`type-mono grid h-[20px] w-[20px] place-items-center ${cls[c] ?? ''}`}>
          {c}
        </span>
      ))}
    </span>
  )
}

export function StoryCard({ a }: { a: any }) {
  const img = typeof a.heroImage === 'object' && a.heroImage ? (a.heroImage.url ?? null) : null
  const cat = typeof a.category === 'object' && a.category ? a.category.title : ''
  return (
    <article className={`${PANEL} ki-card ${ROW_HOVER}`}>
      {img && <img src={img} alt="" loading="lazy" className="mb-[8px] aspect-[16/9] w-full rounded-[4px] object-cover" />}
      <div className="px-[8px] pb-[8px]">
        {cat && <p className="type-mono text-accent">{cat}</p>}
        <h3 className="type-title text-white">
          <Link href={`/article/${a.slug}`} className="ki-card-main hover:underline">
            {a.title}
          </Link>
        </h3>
        {a.excerpt && <p className="type-body mt-[4px] line-clamp-2 text-white/60">{a.excerpt}</p>}
        {a.publishedAt && <p className="type-mono mt-[8px] text-white/60">{dayYear(a.publishedAt)}</p>}
      </div>
    </article>
  )
}
'@
  [void]$files.Add(@{ Path = 'src\components\club\ClubKit.tsx'; Text = ($c3 + "`n"); Hash = 'c61110b642a0bc73d080e9056f93a2b2aebddd0c509d71880a48ed99f2abbdec' })

  $c4 = @'
/**
 * ClubViews.tsx
 * The club profile header, tab bar and the seven tab views (Overview, Fixtures, Results, Standings,
 * Squad, Player stats, News). Server components that only draw what clubData.ts loaded. Whole rows and
 * cards are links (the ki-card pattern); names turn lime on hover. See ClubKit.tsx for the design rules.
 */
/* eslint-disable @typescript-eslint/no-explicit-any, @next/next/no-img-element */
import { Fragment } from 'react'
import Link from 'next/link'
import { shortComp } from '@/lib/abbrev'
import * as S from '@/lib/clubStats'
import { TABS, type ClubData } from '@/lib/clubData'
import {
  Crest, Empty, Flag, FormChips, MatchRow, PANEL, PanelHead, ROW_HOVER, StoryCard, TD, TH, TILE, Tile,
  clock, day, ordinal,
} from './ClubKit'

export const base = (c: ClubData) => `/sports/teams/${c.id}`

/** A link to this club with the current season and competition kept. */
export function hrefFor(c: ClubData, o: { tab?: string; stat?: string; view?: string; keepComp?: boolean } = {}) {
  const u = new URLSearchParams()
  if (o.tab && o.tab !== 'overview') u.set('tab', o.tab)
  if (c.season && c.season !== c.currentSeason) u.set('season', c.season)
  if (c.compId && o.keepComp !== false) u.set('comp', c.compId)
  if (o.stat) u.set('stat', o.stat)
  if (o.view) u.set('view', o.view)
  const q = u.toString()
  return q ? `${base(c)}?${q}` : base(c)
}

/* ------------------------------------------------------------------ header */
export function ClubHeader({ c }: { c: ClubData }) {
  const t: any = c.team
  const meta = [t.country, t.gender === 'women' ? "Women's team" : t.gender === 'men' ? "Men's team" : '', t.sport?.name].filter(Boolean).join(' \u00b7 ')
  const pos = c.table
  const cu = c.callUps
  return (
    <>
      <header className={`${PANEL} bg-[linear-gradient(90deg,rgba(131,198,142,0.15),transparent)]`}>
        <div className="flex items-center gap-[16px] p-[8px]">
          <div className={`${TILE} shrink-0`}>
            <Crest src={c.logo} name={c.name} size={80} />
          </div>
          <div className="min-w-0">
            <h1 className="type-display text-white">{c.name}</h1>
            {meta && <p className="type-mono text-white/60">{meta}</p>}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-[8px] md:grid-cols-3 lg:grid-cols-5">
          <Tile label="Squad size" value={c.squadSize || '-'} sub="players registered" href={c.squadSize ? hrefFor(c, { tab: 'squad' }) : undefined} />
          <Tile
            label="League position"
            value={pos ? `${ordinal(pos.pos)} of ${pos.total}` : '-'}
            sub={pos ? `${c.league?.name} \u00b7 ${pos.row.points} pts` : 'No league table yet'}
            href={pos ? hrefFor(c, { tab: 'standings' }) : undefined}
          />
          <Tile
            label="In this league"
            value={c.inLeague.years ? `${c.inLeague.years} season${c.inLeague.years === 1 ? '' : 's'}` : '-'}
            sub={c.inLeague.since ? `since ${c.inLeague.since}` : undefined}
          />
          <Tile
            label="National team call-ups"
            value={cu.count ? `${cu.count} player${cu.count === 1 ? '' : 's'}` : 'None'}
            sub={c.currentSeason ? `${c.currentSeason} \u00b7 see call-ups` : undefined}
            href={`/sports/national-teams/callups${cu.topTeam ? `?team=${cu.topTeam}` : ''}`}
          />
          <Tile
            label="Stadium"
            value={c.stadium ? c.stadium.name : '-'}
            sub={c.stadium ? (c.stadium.capacity ? `${c.stadium.capacity.toLocaleString('en-GB')} seats` : c.stadium.designated ? 'Home ground' : 'Most used ground') : 'Not recorded'}
            href={c.stadium ? `/sports/stadiums?team=${encodeURIComponent(c.name)}` : undefined}
          />
        </div>
      </header>
      {c.honours.length > 0 && (
        <section className={`${PANEL} mt-[16px]`} aria-label="Trophy history">
          <PanelHead title="Trophy history" />
          <ul className="flex flex-wrap gap-[8px]">
            {c.honours.map((h: any, i: number) => (
              <li key={i} className={TILE}>
                <p className="type-body text-white">{h.trophy}</p>
                <p className="type-title text-accent">
                  {h.titles ? `x${h.titles}` : ''}
                </p>
                {h.years && <p className="type-mono text-white/60">{h.years}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

/* ---------------------------------------------------------------- tab bar */
export function TabBar({ c }: { c: ClubData }) {
  return (
    <nav className="my-[16px] flex gap-[4px] overflow-x-auto border-b border-white/[0.13] pb-px" aria-label="Club pages">
      {TABS.map(([k, label]) => (
        <Link
          key={k}
          href={hrefFor(c, { tab: k })}
          aria-current={c.tab === k ? 'page' : undefined}
          className={`type-mono whitespace-nowrap px-[16px] py-[12px] transition-colors motion-reduce:transition-none ${
            c.tab === k ? '' : 'text-white/60 hover:bg-accent/10 hover:text-white'
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}

/** Season (and optionally competition) picker. A plain GET form, so it works without scripts. */
export function Filters({ c, withComp }: { c: ClubData; withComp?: boolean }) {
  return (
    <form action={base(c)} className="mb-[16px] flex flex-wrap items-center gap-[8px]">
      {c.tab !== 'overview' && <input type="hidden" name="tab" value={c.tab} />}
      <select name="season" defaultValue={c.season} aria-label="Season">
        {c.seasons.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      {withComp && (
        <select name="comp" defaultValue={c.compId} aria-label="Competition">
          <option value="">All competitions</option>
          {c.seasonComps.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
      )}
      <button className="btn-cta">Apply</button>
    </form>
  )
}

/* --------------------------------------------------------------- overview */
function MiniTable({ c }: { c: ClubData }) {
  const pos = c.table
  if (!pos) return null
  const rows = S.windowRows(pos.rows, pos.pos)
  const link = (team: string) => c.teamLinks[team.trim().toLowerCase()]
  return (
    <section className={PANEL}>
      <PanelHead title="League standings" sub={`${c.league?.name} \u00b7 ${c.season}`} href={hrefFor(c, { tab: 'standings' })} label="Full standings" />
      <table className="w-full">
        <thead>
          <tr>
            <th className={`${TH} text-left`}>#</th>
            <th className={`${TH} text-left`}>Team</th>
            <th className={TH}>P</th>
            <th className={TH}>GD</th>
            <th className={TH}>Pts</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ row, pos: p }, i) => {
            const me = p === pos.pos
            const l = link(row.team)
            return (
              <Fragment key={p}>
                {i > 0 && p - rows[i - 1].pos > 1 && (
                  <tr key={`gap${p}`} aria-hidden="true">
                    <td colSpan={5} className="type-mono px-[8px] text-center text-white/60">...</td>
                  </tr>
                )}
                <tr className={`border-t border-white/[0.13] ${me ? 'border-l-4 border-l-accent bg-accent/15' : ROW_HOVER}`}>
                  <td className={`${TD} text-left ${me ? 'font-bold' : ''}`}>{p}</td>
                  <td className="type-body px-[8px] py-[8px]">
                    <span className="flex items-center gap-[8px]">
                      <Crest src={l?.logo} name={row.team} />
                      {l?.id && !me ? (
                        <Link href={`/sports/teams/${l.id}`} className="truncate hover:text-accent hover:underline">{row.team}</Link>
                      ) : (
                        <span className={`truncate ${me ? 'font-bold' : ''}`}>{row.team}</span>
                      )}
                    </span>
                  </td>
                  <td className={TD}>{row.played}</td>
                  <td className={TD}>{row.gd > 0 ? `+${row.gd}` : row.gd}</td>
                  <td className={`${TD} font-bold`}>{row.points}</td>
                </tr>
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </section>
  )
}

function ScorersByCompetition({ c }: { c: ClubData }) {
  const label = c.rugby ? 'Tries' : 'Goals'
  const cols = c.scorers.comps.slice(0, 4)
  const rows = c.scorers.rows.slice(0, 8)
  return (
    <section className={PANEL}>
      <PanelHead title={label} sub={`${c.season} \u00b7 by competition`} href={hrefFor(c, { tab: 'stats' })} label="Player stats" />
      {rows.length === 0 ? (
        <Empty>No {label.toLowerCase()} recorded for {c.season} yet.</Empty>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className={`${TH} text-left`}>#</th>
                <th className={`${TH} text-left`}>Player</th>
                {cols.map((x) => (
                  <th key={x.id} className={TH} title={x.name}>
                    {shortComp(x.name)}
                  </th>
                ))}
                <th className={TH}>Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.key} className={`ki-card border-t border-white/[0.13] ${ROW_HOVER}`}>
                  <td className={`${TD} text-left`}>{i + 1}</td>
                  <td className="type-body px-[8px] py-[8px]">
                    {r.id ? (
                      <Link href={`/sports/players/${r.id}`} className="ki-card-main font-semibold text-white hover:text-accent">{r.name}</Link>
                    ) : (
                      <span className="font-semibold">{r.name}</span>
                    )}
                  </td>
                  {cols.map((x) => (
                    <td key={x.id} className={TD}>{r.by[x.id] ?? '-'}</td>
                  ))}
                  <td className={`${TD} font-bold`}>{r.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export function Overview({ c }: { c: ClubData }) {
  const next = S.nextUp(c.matches)
  const last = S.recent(c.matches, 5)
  const club = { id: c.id, name: c.name }
  const oppIsHome = next && String(next.homeTeam) !== String(c.id)
  return (
    <div className="grid gap-[16px]">
      <section className={PANEL}>
        <PanelHead title="Upcoming fixture" href={hrefFor(c, { tab: 'fixtures' })} label="All fixtures" />
        {next ? (
          <div className={`${TILE} ki-card ${ROW_HOVER}`}>
            <Link href={`/match/${next.id}`} className="ki-card-main grid grid-cols-[1fr_auto_1fr] items-center gap-[16px] p-[8px]">
              <span className="flex flex-col items-center gap-[8px] text-center">
                <Crest src={c.crests[String(next.homeTeam)]} name={String(next.home)} size={48} />
                <span className="type-body font-semibold text-white">{next.home}</span>
              </span>
              <span className="text-center">
                <span className="type-title block tabular-nums text-white">
                  {next.status === 'live' || next.status === 'halftime' ? `${next.homeScore ?? 0} - ${next.awayScore ?? 0}` : clock(next.kickoff)}
                </span>
                <span className="type-mono block text-white/60">
                  {next.status === 'live' ? 'Live' : next.status === 'halftime' ? 'Half time' : day(next.kickoff)}
                </span>
              </span>
              <span className="flex flex-col items-center gap-[8px] text-center">
                <Crest src={c.crests[String(next.awayTeam)]} name={String(next.away)} size={48} />
                <span className="type-body font-semibold text-white">{next.away}</span>
              </span>
            </Link>
            <p className="type-mono px-[8px] pb-[8px] text-center text-white/60">
              {[shortComp(c.compName(next)), next.round, oppIsHome ? 'Away' : 'Home'].filter(Boolean).join(' \u00b7 ')}
            </p>
          </div>
        ) : (
          <Empty>No upcoming fixture for {c.season}.</Empty>
        )}
      </section>

      <section className={PANEL}>
        <PanelHead title="Results" sub={`Latest ${c.name} matches`} />
        {c.form && (
          <div className="px-[8px] pb-[8px]">
            <FormChips form={c.form} />
          </div>
        )}
        {last.length ? (
          <ul className="grid gap-[4px]">
            {last.map((m) => (
              <MatchRow key={m.id} m={m} club={club} crests={c.crests} />
            ))}
          </ul>
        ) : (
          <Empty>No finished matches in {c.season}.</Empty>
        )}
        {last.length > 0 && (
          <Link href={hrefFor(c, { tab: 'results' })} className="type-mono mt-[8px] block rounded-[4px] bg-white/[0.06] px-[16px] py-[12px] text-center text-white transition-colors hover:bg-accent/10 hover:text-accent motion-reduce:transition-none">
            View all results
          </Link>
        )}
      </section>

      <ScorersByCompetition c={c} />
      <MiniTable c={c} />
    </div>
  )
}

/* --------------------------------------------------- fixtures and results */
function MatchList({ c, list, empty }: { c: ClubData; list: any[]; empty: string }) {
  const club = { id: c.id, name: c.name }
  if (!list.length) return <section className={PANEL}><Empty>{empty}</Empty></section>
  const groups = new Map<string, any[]>()
  for (const m of list) {
    const k = c.compName(m) || 'Competition'
    groups.set(k, [...(groups.get(k) ?? []), m])
  }
  return (
    <div className="grid gap-[16px]">
      {[...groups].map(([name, ms]) => (
        <section key={name} className={PANEL}>
          <PanelHead title={name} sub={`${ms.length} match${ms.length === 1 ? '' : 'es'}`} />
          <ul className="grid gap-[4px]">
            {ms.map((m) => (
              <MatchRow key={m.id} m={m} club={club} crests={c.crests} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

export function Fixtures({ c }: { c: ClubData }) {
  const list = c.matches
    .filter((m) => m.status !== 'finished')
    .sort(S.byKickoff)
  return (
    <>
      <Filters c={c} withComp />
      <MatchList c={c} list={list} empty={`No upcoming fixtures for ${c.season}.`} />
    </>
  )
}

export function Results({ c }: { c: ClubData }) {
  const list = c.matches.filter((m) => m.status === 'finished').sort((a, b) => S.byKickoff(b, a))
  return (
    <>
      <Filters c={c} withComp />
      <MatchList c={c} list={list} empty={`No finished matches for ${c.season}.`} />
    </>
  )
}

/* -------------------------------------------------------------- standings */
const VIEWS: [string, string][] = [['league', 'League'], ['home', 'Home'], ['away', 'Away'], ['form', 'Form (last 5)']]

export function Standings({ c, view }: { c: ClubData; view?: string }) {
  const v = VIEWS.some(([k]) => k === view) ? String(view) : 'league'
  const tables: { group: string; rows: any[] }[] = c.views?.[v] ?? []
  const me = new Set([c.name.trim().toLowerCase()])
  return (
    <>
      <Filters c={c} />
      {!c.league || !tables.length ? (
        <section className={PANEL}><Empty>No league table for {c.season}.</Empty></section>
      ) : (
        <>
          <p className="type-mono mb-[8px] text-white/60">{c.league.name} &middot; {c.season}</p>
          <nav className="mb-[16px] flex flex-wrap gap-[4px]" aria-label="Table view">
            {VIEWS.map(([k, label]) => (
              <Link
                key={k}
                href={hrefFor(c, { tab: 'standings', view: k === 'league' ? undefined : k })}
                aria-current={v === k ? 'page' : undefined}
                className={`type-mono px-[12px] py-[8px] ${v === k ? '' : 'bg-white/[0.06] text-white hover:bg-accent/10 hover:text-accent'}`}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="grid gap-[16px]">
            {tables.map((t) => (
              <section key={t.group} className={PANEL}>
                {t.group && <PanelHead title={t.group} />}
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr>
                        <th className={`${TH} text-left`}>#</th>
                        <th className={`${TH} text-left`}>Team</th>
                        {['P', 'W', 'D', 'L', 'GF', 'GA', 'GD', 'Pts'].map((h) => (
                          <th key={h} className={TH}>{h}</th>
                        ))}
                        {v === 'form' && <th className={TH}>Form</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {t.rows.map((r, i) => {
                        const mine = me.has(String(r.team).trim().toLowerCase())
                        const l = c.teamLinks[String(r.team).trim().toLowerCase()]
                        return (
                          <tr key={r.team} className={`border-t border-white/[0.13] ${mine ? 'border-l-4 border-l-accent bg-accent/15' : ROW_HOVER}`}>
                            <td className={`${TD} text-left ${mine ? 'font-bold' : ''}`}>{i + 1}</td>
                            <td className="type-body px-[8px] py-[8px]">
                              <span className="flex items-center gap-[8px]">
                                <Crest src={l?.logo} name={r.team} />
                                {l?.id && !mine ? (
                                  <Link href={`/sports/teams/${l.id}`} className="hover:text-accent hover:underline">{r.team}</Link>
                                ) : (
                                  <span className={mine ? 'font-bold' : ''}>{r.team}</span>
                                )}
                              </span>
                            </td>
                            <td className={TD}>{r.played}</td>
                            <td className={TD}>{r.won}</td>
                            <td className={TD}>{r.drawn}</td>
                            <td className={TD}>{r.lost}</td>
                            <td className={TD}>{r.gf}</td>
                            <td className={TD}>{r.ga}</td>
                            <td className={TD}>{r.gd > 0 ? `+${r.gd}` : r.gd}</td>
                            <td className={`${TD} font-bold`}>{r.points}</td>
                            {v === 'form' && <td className={TD}><FormChips form={String(r.form ?? '')} /></td>}
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </>
  )
}

/* ------------------------------------------------------------------ squad */
export function Squad({ c }: { c: ClubData }) {
  const groups = S.groupSquad(c.squad)
  return (
    <>
      <Filters c={c} />
      {c.coaches.length > 0 && (
        <section className={`${PANEL} mb-[16px]`}>
          <PanelHead title="Coach" />
          <ul>
            {c.coaches.map((k: any) => (
              <li key={k.id} className="px-[8px] py-[12px]">
                <p className="type-body font-semibold text-white">{k.name}</p>
                {k.nationality && (
                  <p className="type-mono text-white/60"><Flag nationality={k.nationality} withName /></p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      {groups.length === 0 ? (
        <section className={PANEL}>
          <Empty>
            {c.season === c.currentSeason
              ? 'No players are registered to this club yet.'
              : `No squad can be built for ${c.season}: no line-ups or club history are recorded for it.`}
          </Empty>
        </section>
      ) : (
        <div className="grid gap-[16px]">
          {groups.map((g) => (
            <section key={g.label} className={PANEL}>
              <PanelHead title={g.label} sub={`${g.players.length}`} />
              <ul>
                {g.players.map((p: any) => (
                  <li key={p.id} className={`group ki-card border-t border-white/[0.13] ${ROW_HOVER}`}>
                    <Link href={`/sports/players/${p.id}`} className="ki-card-main block px-[8px] py-[12px]">
                      <span className="type-body block font-semibold text-white transition-colors group-hover:text-accent motion-reduce:transition-none">
                        {p.name}
                      </span>
                      <span className="type-mono flex items-center gap-[8px] text-white/60">
                        {p.shirtNumber != null && <span className="tabular-nums">#{p.shirtNumber}</span>}
                        <Flag nationality={p.nationality} withName />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  )
}

/* ----------------------------------------------------------- player stats */
export function Stats({ c, stat }: { c: ClubData; stat?: string }) {
  const defs = c.rugby ? S.RUGBY_STATS : S.FOOTBALL_STATS
  const full = defs.find((d) => d.key === stat)
  const posOf = (id: string | null) => (id ? String(c.known.get(id)?.position ?? '') : '')
  const nameCell = (s: S.PStat) =>
    s.id ? (
      <Link href={`/sports/players/${s.id}`} className="ki-card-main font-semibold text-white group-hover:text-accent">{s.name}</Link>
    ) : (
      <span className="font-semibold">{s.name}</span>
    )
  return (
    <>
      <Filters c={c} withComp />
      {full ? (
        <section className={PANEL}>
          <PanelHead title={full.label} sub={`${c.season}${c.compId ? ` \u00b7 ${c.seasonComps.find((x) => x.id === c.compId)?.name}` : ' \u00b7 all competitions'}`} href={hrefFor(c, { tab: 'stats' })} label="Back to all stats" />
          {(() => {
            const rows = S.top(c.stats, full.key, 200)
            return rows.length ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className={`${TH} text-left`}>#</th>
                      <th className={`${TH} text-left`}>Player</th>
                      <th className={TH}>Pos</th>
                      <th className={TH}>Apps</th>
                      <th className={TH}>{full.short}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.stat.key} className={`group ki-card border-t border-white/[0.13] ${ROW_HOVER}`}>
                        <td className={`${TD} text-left`}>{r.rank}</td>
                        <td className="type-body px-[8px] py-[8px]">{nameCell(r.stat)}</td>
                        <td className={TD}>{posOf(r.stat.id) || '-'}</td>
                        <td className={TD}>{r.stat.apps || '-'}</td>
                        <td className={`${TD} font-bold`}>{r.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty>Nothing recorded for this statistic yet.</Empty>
            )
          })()}
        </section>
      ) : (
        <div className="grid gap-[16px] md:grid-cols-2">
          {defs.map((d) => {
            const rows = S.top(c.stats, d.key, 3)
            if (!rows.length) return null
            return (
              <section key={d.key} className={PANEL}>
                <PanelHead title={d.label} href={hrefFor(c, { tab: 'stats', stat: d.key })} label={`All ${d.label.toLowerCase()}`} />
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className={`${TH} text-left`}>#</th>
                      <th className={`${TH} text-left`}>Player</th>
                      <th className={TH}>Apps</th>
                      <th className={TH}>{d.short}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.stat.key} className={`group ki-card border-t border-white/[0.13] ${ROW_HOVER}`}>
                        <td className={`${TD} text-left`}>{r.rank}</td>
                        <td className="type-body px-[8px] py-[8px]">
                          {nameCell(r.stat)}
                          {posOf(r.stat.id) && <span className="type-mono block text-white/60">{posOf(r.stat.id)}</span>}
                        </td>
                        <td className={TD}>{r.stat.apps || '-'}</td>
                        <td className={`${TD} font-bold`}>{r.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )
          })}
          {!defs.some((d) => S.top(c.stats, d.key, 1).length) && (
            <section className={PANEL}><Empty>No player statistics for {c.season} yet.</Empty></section>
          )}
        </div>
      )}
      <p className="type-mono mt-[16px] text-white/60">
        Only finished matches count. Appearances, minutes and clean sheets need a line-up; a dash means none was entered.
      </p>
    </>
  )
}

/* ------------------------------------------------------------------- news */
export function News({ c }: { c: ClubData }) {
  return c.stories.length ? (
    <div className="grid gap-[16px] md:grid-cols-2">
      {c.stories.map((a) => (
        <StoryCard key={a.id} a={a} />
      ))}
    </div>
  ) : (
    <section className={PANEL}>
      <Empty>No stories are tagged &ldquo;{c.tagTitle}&rdquo; yet. Add the tag to an article in the admin and it appears here.</Empty>
    </section>
  )
}

export function LatestStories({ c }: { c: ClubData }) {
  if (!c.stories.length) return null
  return (
    <section className="mt-[32px]" aria-label={`Latest ${c.name} stories`}>
      <div className="mb-[8px] flex items-end justify-between gap-[8px]">
        <h2 className="type-title text-white">Latest {c.name} stories</h2>
        <Link href={hrefFor(c, { tab: 'news' })} className="type-mono text-accent hover:underline">
          All news
        </Link>
      </div>
      <div className="grid gap-[16px] md:grid-cols-3">
        {c.stories.slice(0, 3).map((a) => (
          <StoryCard key={a.id} a={a} />
        ))}
      </div>
    </section>
  )
}

'@
  [void]$files.Add(@{ Path = 'src\components\club\ClubViews.tsx'; Text = ($c4 + "`n"); Hash = '63105ddda810ed7d861f6e79ec044007a5e72bba6b09dcd9bf0cfe0d0b06b947' })

  $c5 = @'
/**
 * sports/teams/[id]/page.tsx
 * The club profile: a header with squad size, league position, years in the league, national team
 * call-ups, stadium and trophy history, then seven tabs (?tab=): Overview, Fixtures, Results, Standings,
 * Squad (?season=), Player stats (?season=, ?comp=, ?stat=) and News (stories tagged with the club's
 * name). The latest three tagged stories close every other tab. Everything is read from existing data,
 * see lib/clubData.ts; only the trophy history is entered on the team in the admin.
 */
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ClubHeader, Fixtures, LatestStories, News, Overview, Results, Squad, Standings, Stats, TabBar } from '@/components/club/ClubViews'
import { loadClub, loadTeamHead, type Params } from '@/lib/clubData'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const n = Number((await params).id)
  const t = Number.isInteger(n) ? await loadTeamHead(n) : null
  return pageMeta({
    title: t ? `${t.name}: fixtures, results, squad and stats` : 'Club',
    description: t ? `${t.name} on Kaskazini Intel: results, standings, squad, player stats and the latest news.` : 'Club profile',
    path: `/sports/teams/${n}`,
  })
}

export default async function ClubPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<Params>
}) {
  const n = Number((await params).id)
  if (!Number.isInteger(n)) notFound()
  const sp = await searchParams
  const c = await loadClub(n, sp)
  if (!c) notFound()

  return (
    <div>
      <nav className="type-mono mb-[16px] flex flex-wrap gap-[8px] text-white/60" aria-label="Breadcrumb">
        <Link href="/sports" className="hover:text-accent hover:underline">Sports</Link>
        <span aria-hidden="true">/</span>
        <Link href="/sports/teams" className="hover:text-accent hover:underline">Teams</Link>
        <span aria-hidden="true">/</span>
        <span className="text-white">{c.name}</span>
      </nav>
      <ClubHeader c={c} />
      <TabBar c={c} />
      {c.tab === 'overview' && <Overview c={c} />}
      {c.tab === 'fixtures' && <Fixtures c={c} />}
      {c.tab === 'results' && <Results c={c} />}
      {c.tab === 'standings' && <Standings c={c} view={sp.view} />}
      {c.tab === 'squad' && <Squad c={c} />}
      {c.tab === 'stats' && <Stats c={c} stat={sp.stat} />}
      {c.tab === 'news' && <News c={c} />}
      {c.tab !== 'news' && <LatestStories c={c} />}
    </div>
  )
}
'@
  [void]$files.Add(@{ Path = 'src\app\(frontend)\sports\teams\[id]\page.tsx'; Text = ($c5 + "`n"); Hash = '7b4911c3b4131fca4e2d480bab94acf88ec6402d8881b67568392cf94ccb831d' })

  $c6 = @'
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading club">
      <div className="mb-[16px] h-[160px] animate-pulse rounded-[12px] bg-white/[0.06] motion-reduce:animate-none" />
      <div className="mb-[16px] h-[48px] animate-pulse rounded-[4px] bg-white/[0.06] motion-reduce:animate-none" />
      <div className="h-[320px] animate-pulse rounded-[12px] bg-white/[0.06] motion-reduce:animate-none" />
    </div>
  )
}
'@
  [void]$files.Add(@{ Path = 'src\app\(frontend)\sports\teams\[id]\loading.tsx'; Text = ($c6 + "`n"); Hash = '9234a201a949e328dce7f930f40037e43cb4efb713a8f85fc92eedc00fc89b6e' })


  # ---- 1. checks (nothing is written yet) ----
  $problems = @()
  foreach ($f in $files) {
    $full = Join-Path $root $f.Path
    if (Test-Path -LiteralPath $full) {
      $have = [IO.File]::ReadAllText($full)
      if ((Get-Hash $have) -ne $f.Hash) { $problems += "EXISTS with different content: $($f.Path)" }
    }
  }
  $teamsPage = Join-Path $root 'src\app\(frontend)\sports\teams\page.tsx'
  if (-not (Test-Path -LiteralPath $teamsPage)) { $problems += 'missing: src\app\(frontend)\sports\teams\page.tsx' }
  $anchorOld = '<td className="py-2 pr-3 font-bold">{t.name}</td>'
  $anchorNew = '<td className="py-2 pr-3 font-bold"><Link href={`/sports/teams/${t.id}`} className="hover:text-accent hover:underline">{t.name}</Link></td>'
  $pageText = ''
  $already = $false
  if (Test-Path -LiteralPath $teamsPage) {
    $pageText = [IO.File]::ReadAllText($teamsPage)
    $hits = ([regex]::Matches($pageText, [regex]::Escape($anchorOld))).Count
    $already = $pageText.Contains($anchorNew)
    if (-not $already -and $hits -ne 1) { $problems += "teams page anchor found $hits times (need exactly 1)" }
    if (-not $pageText.Contains("import Link from 'next/link'")) { $problems += "teams page has no Link import" }
  }
  foreach ($need in @('src\lib\countries.ts', 'src\lib\season.ts', 'src\lib\minutes.ts', 'src\lib\abbrev.ts', 'src\lib\competitionData.ts', 'src\lib\articles.ts', 'src\lib\seo.ts')) {
    if (-not (Test-Path -LiteralPath (Join-Path $root $need))) { $problems += "needed file missing: $need" }
  }
  if ($problems.Count -gt 0) {
    $problems | ForEach-Object { Write-Host "STOP: $_" -ForegroundColor Red }
    Write-Host 'Nothing was written.' -ForegroundColor Red
    return
  }

  # ---- 2. write ----
  foreach ($f in $files) {
    $full = Join-Path $root $f.Path
    [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($full))
    [IO.File]::WriteAllText($full, (Get-Lf $f.Text), $u8)
    $back = [IO.File]::ReadAllText($full)
    if ((Get-Hash $back) -ne $f.Hash) { throw "verify failed: $($f.Path)" }
    Write-Host "wrote  $($f.Path)" -ForegroundColor Green
  }
  if (-not $already) {
    Copy-Item -LiteralPath $teamsPage -Destination ($teamsPage + '.bak-club') -Force
    $patched = $pageText.Replace($anchorOld, $anchorNew)
    if ($patched.Length -le $pageText.Length) { throw 'patched teams page is not longer: refusing to write' }
    [IO.File]::WriteAllText($teamsPage, $patched, $u8)
    Write-Host 'edited src\app\(frontend)\sports\teams\page.tsx (backup: page.tsx.bak-club)' -ForegroundColor Green
  } else {
    Write-Host 'teams page already links to clubs: left as it was' -ForegroundColor Yellow
  }
  Write-Host ''
  Write-Host 'Done. Now run these one at a time:  npx tsc --noEmit   then   npm run dev   and open /sports/teams, click a club.' -ForegroundColor Cyan
}
