/**
 * groundInsights.ts
 * Pure maths (no database) for the school-ground and constituency charts. rowsOf() turns played
 * matches (finished or live, with a stadium) into one row each. A ground's KIND: public school
 * (authority type "public school"), private school (private ground whose owner type is School),
 * other public, other private, or ownership not set. ownerPlays is true when the stadium's owner
 * team is the home or away team of the match. Every match counts once as use of its ground, in
 * any role, neutral matches included. HOME TEAMS of a constituency are the distinct home teams of
 * its non-neutral matches (teams have no constituency of their own).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { matchCounty } from './counties'

export const NO_CONSTITUENCY = 'Constituency not set'
export const NO_COUNTY = 'County not set'
const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const clean = (s: unknown) =>
  String(s ?? '')
    .trim()
    .replace(/\s+/g, ' ')

export type Kind = 'public-school' | 'private-school' | 'public-other' | 'private-other' | 'unknown'
export const KIND_LABEL: Record<Kind, string> = {
  'public-school': 'Public school grounds',
  'private-school': 'Private school grounds',
  'public-other': 'Other public grounds',
  'private-other': 'Other private grounds',
  unknown: 'Ownership not set',
}
export const PRIVATE_TYPES: Record<string, string> = {
  individual: 'Individual',
  corporate: 'Corporate',
  church: 'Church',
  school: 'School',
  'sports-club': 'Sports club',
  other: 'Other',
}

export type GRow = {
  matchId: number
  stadiumId: number
  stadium: string
  constituency: string
  county: string
  kind: Kind
  isSchool: boolean
  ownership: 'public' | 'private' | null
  privateType: string
  sport: string
  neutral: boolean
  ownerSet: boolean
  ownerPlays: boolean
  homeKey: string
  home: string
}

export function rowsOf(matches: any[]): GRow[] {
  const out: GRow[] = []
  for (const m of matches) {
    const st = m.stadium && typeof m.stadium === 'object' ? m.stadium : null
    if (!st) continue
    if (String(st.name ?? '').startsWith('Ground to be confirmed')) continue
    const own: 'public' | 'private' | null =
      st.ownership === 'public' || st.ownership === 'private' ? st.ownership : null
    const priv = own === 'private' ? clean(st.privateOwnerType) : ''
    const kind: Kind =
      own === 'public'
        ? st.authorityType === 'public-school'
          ? 'public-school'
          : 'public-other'
        : own === 'private'
          ? priv === 'school'
            ? 'private-school'
            : 'private-other'
          : 'unknown'
    const owners = [st.ownerTeam, ...(Array.isArray(st.ownerTeams) ? st.ownerTeams : [])].map(idOf).filter((x: any) => x != null)
    const h = idOf(m.homeTeam)
    const a = idOf(m.awayTeam)
    const home = clean(m.homeTeam && typeof m.homeTeam === 'object' ? m.homeTeam.name : m.home)
    out.push({
      matchId: m.id,
      stadiumId: st.id,
      stadium: String(st.name ?? ''),
      constituency: clean(st.constituency) || NO_CONSTITUENCY,
      county: matchCounty(st.county) ?? (clean(st.county) || NO_COUNTY),
      kind,
      isSchool: kind === 'public-school' || kind === 'private-school',
      ownership: own,
      privateType: priv,
      sport: m.sport && typeof m.sport === 'object' ? String(m.sport.name ?? '') : '',
      neutral: m.isNeutral === true,
      ownerSet: owners.length > 0,
      ownerPlays: owners.some((o: any) => String(o) === String(h) || String(o) === String(a)),
      homeKey: home.toLowerCase(),
      home,
    })
  }
  return out
}

export type Count = { label: string; n: number }

/** Counts rows by a label, most first. */
export function tally(rows: GRow[], key: (r: GRow) => string): Count[] {
  const map = new Map<string, number>()
  for (const r of rows) {
    const k = key(r)
    if (k) map.set(k, (map.get(k) ?? 0) + 1)
  }
  return [...map.entries()]
    .map(([label, n]) => ({ label, n }))
    .sort((a, b) => b.n - a.n || a.label.localeCompare(b.label))
}

export type Area = {
  name: string
  county: string
  matches: number
  grounds: number
  homeTeams: number
}

/** Matches, distinct grounds and distinct home teams per constituency (and county). */
export function areas(rows: GRow[], by: 'constituency' | 'county'): Area[] {
  const g = new Map<string, GRow[]>()
  for (const r of rows)
    g.set(by === 'county' ? r.county : `${r.constituency}|${r.county}`, [
      ...(g.get(by === 'county' ? r.county : `${r.constituency}|${r.county}`) ?? []),
      r,
    ])
  return [...g.values()]
    .map((list) => ({
      name: by === 'county' ? list[0].county : list[0].constituency,
      county: list[0].county,
      matches: list.length,
      grounds: new Set(list.map((r) => r.stadiumId)).size,
      homeTeams: new Set(list.filter((r) => !r.neutral && r.homeKey).map((r) => r.homeKey)).size,
    }))
    .sort((a, b) => b.matches - a.matches || a.name.localeCompare(b.name))
}

/** The constituency with the most matches in each sport. */
export function leaderBySport(
  rows: GRow[],
): { sport: string; name: string; county: string; n: number }[] {
  const sports = [...new Set(rows.map((r) => r.sport).filter(Boolean))].sort()
  return sports
    .map((sport) => {
      const top = areas(
        rows.filter((r) => r.sport === sport && r.constituency !== NO_CONSTITUENCY),
        'constituency',
      )[0]
      return top ? { sport, name: top.name, county: top.county, n: top.matches } : null
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
}

