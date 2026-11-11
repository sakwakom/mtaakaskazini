'use server'
/* eslint-disable @typescript-eslint/no-explicit-any */

import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { isEditorOrAdmin } from '@/access/roles'
import { parseCsv } from '@/lib/csv'
import type { Match } from '@/payload-types'

export type ImportState = { message?: string; errors?: string[] }

const DATE = /^\d{4}-\d{2}-\d{2}$/
const TIME = /^([01]?\d|2[0-3]):[0-5]\d$/
const MAX_ROWS = 2000
const clean = (s: string) => s.trim().replace(/\s+/g, ' ')
const key = (s: string) => clean(s).toLowerCase()
const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
// one stadium cannot host two matches in the same minute
const slotOf = (stadiumId: unknown, ms: number) => `${stadiumId}|${Math.floor(ms / 60000)}`
// ticket tiers: blank means that tier does not exist for this game ("normal" is the old name of "regular")
const TIERS = [
  { field: 'regular', cols: ['regular', 'normal'] },
  { field: 'vip', cols: ['vip'] },
  { field: 'vvip', cols: ['vvip'] },
] as const

export async function importFixtures(_prev: ImportState, form: FormData): Promise<ImportState> {
  const user = await getCurrentUser()
  if (!isEditorOrAdmin(user)) return { message: 'Only editors and admins can import fixtures.' }

  const file = form.get('file')
  if (!(file instanceof File) || file.size === 0) return { message: 'Choose a CSV file first.' }
  if (file.size > 900_000) return { message: 'File is too large. Split it into smaller files.' }
  const dryRun = form.get('dryRun') === 'on'

  const table = parseCsv(await file.text())
  if (table.length < 2) return { message: 'The file has no data rows.' }

  const header = table[0].map((h) => h.trim().toLowerCase())
  const col = (name: string) => header.indexOf(name)
  const need = ['competition', 'date', 'time', 'home', 'away', 'stadium']
  const missing = need.filter((n) => col(n) === -1)
  if (missing.length)
    return { message: `Missing column(s): ${missing.join(', ')}. First row must be the header.` }

  const data = table.slice(1)
  if (data.length > MAX_ROWS) return { message: `Too many rows (max ${MAX_ROWS} per file).` }

  const payload = await getPayloadClient()

  // the `round` field is a dropdown (Payload select); read its allowed values from the collection
  // config so CSV rows can be validated against the same list the admin UI uses.
  const matchesCollection = (payload as any).config?.collections?.find(
    (c: any) => c.slug === 'matches',
  )
  const roundField = matchesCollection?.fields?.find((f: any) => f?.name === 'round')
  const roundOptions = (roundField?.options ?? []) as Array<string | { value: string }>
  const allowedRounds = new Set(
    roundOptions.map((o) => (typeof o === 'string' ? o : o.value)).filter(Boolean),
  )

  // sports, competitions, stadiums and teams by lower-case name
  const sports = await payload.find({
    collection: 'sports',
    limit: 100,
    depth: 0,
    overrideAccess: true,
  })
  const sportById = new Map<string, string>(
    sports.docs.map((s) => [String(s.id), String(s.name)] as [string, string]),
  )
  const sportName = (v: unknown) => sportById.get(String(idOf(v))) ?? 'different-sport'
  const comps = await payload.find({
    collection: 'competitions',
    limit: 500,
    depth: 0,
    overrideAccess: true,
  })
  const byName = new Map(comps.docs.map((c) => [key(c.name), c]))
  const stadiums = await payload.find({
    collection: 'stadiums',
    limit: 5000,
    depth: 0,
    overrideAccess: true,
    pagination: false,
  })
  const stadiumByName = new Map(stadiums.docs.map((s) => [key(s.name), s]))
  const teams = await payload.find({
    collection: 'teams',
    limit: 10000,
    depth: 0,
    overrideAccess: true,
    pagination: false,
  })
  const teamByName = new Map(teams.docs.map((t) => [key(t.name), t]))

  // existing matches: to skip duplicates, and to find stadium and kickoff clashes
  const existing = await payload.find({
    collection: 'matches',
    select: {
      competition: true,
      home: true,
      away: true,
      kickoff: true,
      stadium: true,
      status: true,
      label: true,
    },
    limit: 20000,
    depth: 0,
    overrideAccess: true,
    pagination: false,
  })
  const seen = new Set<string>()
  const taken = new Map<string, string>() // stadium + minute -> the match already there
  for (const m of existing.docs as any[]) {
    const ms = new Date(m.kickoff).getTime()
    seen.add(
      `${idOf(m.competition)}|${key(String(m.home ?? ''))}|${key(String(m.away ?? ''))}|${ms}`,
    )
    const sid = idOf(m.stadium)
    if (sid && m.status !== 'postponed')
      taken.set(slotOf(sid, ms), String(m.label || `${m.home ?? ''} v ${m.away ?? ''}`).trim())
  }

  const errors: string[] = []
  const newTeams = new Set<string>()
  let created = 0
  let duplicates = 0

  for (let i = 0; i < data.length; i++) {
    const r = data[i]
    const line = i + 2 // matches the row number in Excel
    const get = (n: string) => (col(n) === -1 ? '' : (r[col(n)] ?? '').trim())

    const comp = byName.get(key(get('competition')))
    const date = get('date')
    const time = get('time')
    const home = clean(get('home'))
    const away = clean(get('away'))
    const round = clean(get('round'))

    if (!comp) {
      errors.push(`Row ${line}: competition "${get('competition')}" not found.`)
      continue
    }
    if (comp.source === 'api') {
      errors.push(`Row ${line}: "${comp.name}" is an API competition. Import is for manual ones.`)
      continue
    }
    if (!DATE.test(date)) {
      errors.push(`Row ${line}: date "${date}" must be YYYY-MM-DD.`)
      continue
    }
    if (!TIME.test(time)) {
      errors.push(`Row ${line}: time "${time}" must be HH:mm.`)
      continue
    }
    if (!home || !away) {
      errors.push(`Row ${line}: home and away are both required.`)
      continue
    }
    if (key(home) === key(away)) {
      errors.push(`Row ${line}: home and away are the same team.`)
      continue
    }

    // round or gameweek: required for leagues, cups and tournaments (friendlies are exempt)
    if (!round && comp.format !== 'friendly') {
      errors.push(
        `Row ${line}: round is required for league, cup and tournament matches (e.g. "Gameweek 7" or "Quarter-final").`,
      )
      continue
    }
    // `round` is a dropdown in Matches — the CSV must use one of its exact values
    if (round && allowedRounds.size > 0 && !allowedRounds.has(round)) {
      errors.push(
        `Row ${line}: round "${round}" is not one of the allowed values. It must match the dropdown in Matches (e.g. ${[...allowedRounds].slice(0, 3).join(', ')}).`,
      )
      continue
    }

    // the stadium must already exist (it is needed to track stadium usage)
    const stadium = stadiumByName.get(key(get('stadium')))
    if (!get('stadium')) {
      errors.push(`Row ${line}: stadium is required.`)
      continue
    }
    if (!stadium) {
      errors.push(`Row ${line}: stadium "${get('stadium')}" not found. Add it in Stadiums first.`)
      continue
    }

    // a team that does not exist yet is created as a men's or women's team, like the competition
    const gender = comp.gender === 'women' ? 'women' : comp.gender === 'men' ? 'men' : null
    const unknown = [home, away].filter((n) => !teamByName.has(key(n)))
    if (unknown.length && !gender) {
      errors.push(
        `Row ${line}: "${comp.name}" is a mixed competition, so new teams cannot be created. Add ${unknown.map((n) => `"${n}"`).join(' and ')} in Teams first.`,
      )
      continue
    }

    // a team can only play in competitions of its own sport; new teams take the competition's sport
    const compSport = idOf(comp.sport)
    const wrongSport: string[] = []
    for (const n of [home, away]) {
      const t: any = teamByName.get(key(n))
      const ts = idOf(t?.sport)
      if (t && ts && compSport && String(ts) !== String(compSport))
        wrongSport.push(`"${t.name}" is a ${sportName(ts)} team`)
    }
    if (wrongSport.length) {
      errors.push(
        `Row ${line}: ${wrongSport.join(' and ')}, but "${comp.name}" is a ${sportName(compSport)} competition. A team can only play in competitions of its own sport.`,
      )
      continue
    }

    // ticket prices: blank means that tier does not exist for this game
    const priceOf = (cols: readonly string[]) => cols.map((c) => get(c)).find((v) => v !== '') ?? ''
    const badTier = TIERS.find((t) => {
      const v = priceOf(t.cols)
      return v !== '' && Number.isNaN(Number(v))
    })
    if (badTier) {
      errors.push(`Row ${line}: ${badTier.field} price "${priceOf(badTier.cols)}" is not a number.`)
      continue
    }
    const freeEntry = ['yes', 'true', '1', 'y'].includes(get('free').toLowerCase())
    const prices: Partial<Record<'regular' | 'vip' | 'vvip', { price: number }>> = {}
    if (!freeEntry)
      for (const t of TIERS) {
        const v = priceOf(t.cols)
        if (v !== '') prices[t.field] = { price: Number(v) }
      }
    // optional columns: neutral venue, leg of a two-legged tie, hire cost for this match
    const isNeutral = ['yes', 'true', '1', 'y'].includes(get('neutral').toLowerCase())
    const legRaw = get('leg')
    if (legRaw !== '' && legRaw !== '1' && legRaw !== '2') {
      errors.push(`Row ${line}: leg "${legRaw}" must be 1 or 2, or blank.`)
      continue
    }
    const hireRaw = get('hire').replace(/,/g, '')
    if (
      hireRaw !== '' &&
      !(Number.isInteger(Number(hireRaw)) && Number(hireRaw) >= 0 && Number(hireRaw) <= 100000000)
    ) {
      errors.push(`Row ${line}: hire "${get('hire')}" must be a whole number of KES, 0 or more.`)
      continue
    }

    const kickoff = new Date(`${date}T${time.padStart(5, '0')}:00+03:00`)
    if (Number.isNaN(kickoff.getTime())) {
      errors.push(`Row ${line}: "${date} ${time}" is not a real date.`)
      continue
    }

    // an identical match that already exists is skipped, not an error
    const dupKey = `${comp.id}|${key(home)}|${key(away)}|${kickoff.getTime()}`
    if (seen.has(dupKey)) {
      duplicates++
      continue
    }

    // a stadium cannot host two matches at the same kickoff time
    const slot = slotOf(stadium.id, kickoff.getTime())
    const clash = taken.get(slot)
    if (clash) {
      errors.push(
        `Row ${line}: ${stadium.name} already has a match at ${date} ${time} (${clash}). A stadium cannot host two matches at the same kickoff time.`,
      )
      continue
    }

    for (const n of unknown) newTeams.add(key(n))

    if (!dryRun) {
      try {
        const teamId = async (name: string): Promise<number> => {
          const found = teamByName.get(key(name))
          if (found) return found.id
          const made = await payload.create({
            collection: 'teams',
            data: { name, gender: gender as 'men' | 'women', sport: compSport },
            overrideAccess: true,
          })
          teamByName.set(key(name), made)
          return made.id
        }
        await payload.create({
          collection: 'matches',
          data: {
            competition: comp.id,
            homeTeam: await teamId(home),
            awayTeam: await teamId(away),
            home,
            away,
            kickoff: kickoff.toISOString(),
            status: 'scheduled',
            stadium: stadium.id,
            // validated above against the dropdown options, so this cast is safe
            ...(round ? { round: round as Match['round'] } : {}),
            ...(get('group') ? { group: get('group') } : {}),
            freeEntry,
            ...(isNeutral ? { isNeutral: true } : {}),
            ...(legRaw ? { leg: Number(legRaw) } : {}),
            ...(hireRaw !== '' ? { venueHireCost: Number(hireRaw) } : {}),
            ...prices,
          },
          overrideAccess: true,
        })
      } catch (err) {
        errors.push(`Row ${line}: could not save (${String(err).slice(0, 120)}).`)
        continue
      }
    }
    // remember this row, so a later row in the same file cannot repeat or clash with it
    seen.add(dupKey)
    taken.set(slot, `${home} v ${away}`)
    created++
  }

  return {
    message: `${dryRun ? 'Dry run: ' : ''}${created} ${dryRun ? 'would be imported' : 'imported'}, ${duplicates} duplicate(s) skipped, ${errors.length} problem row(s). ${newTeams.size} new team(s) ${dryRun ? 'would be' : 'may have been'} created.`,
    errors: errors.slice(0, 30),
  }
}
