'use server'
/* eslint-disable @typescript-eslint/no-explicit-any */

import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { isEditorOrAdmin } from '@/access/roles'
import { parseCsv } from '@/lib/csv'
import type { Match } from '@/payload-types'

export type ImportState = { message?: string; errors?: string[] }

const TIME = /^([01]?\d|2[0-3]):[0-5]\d$/
const MAX_ROWS = 2000
const clean = (s: string) => s.trim().replace(/\s+/g, ' ')
const key = (s: string) => clean(s).toLowerCase()
const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const slotOf = (stadiumId: unknown, ms: number) => `${stadiumId}|${Math.floor(ms / 60000)}`

const TIERS = [
  { field: 'regular', cols: ['regular', 'normal'] },
  { field: 'vip', cols: ['vip'] },
  { field: 'vvip', cols: ['vvip'] },
] as const

function parseDate(d: string): string | null {
  const t = d.trim()
  if (t.toUpperCase() === 'TBC' || t === '') return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t
  const match = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (match) {
    const day = match[1].padStart(2, '0')
    const month = match[2].padStart(2, '0')
    const year = match[3]
    return `${year}-${month}-${day}`
  }
  return null
}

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
  
  const need = ['competition', 'home', 'away', 'stadium']
  const missing = need.filter((n) => col(n) === -1)
  if (missing.length)
    return { message: `Missing column(s): ${missing.join(', ')}. First row must be the header.` }

  const data = table.slice(1)
  if (data.length > MAX_ROWS) return { message: `Too many rows (max ${MAX_ROWS} per file).` }

  const payload = await getPayloadClient()

  // Pre-scan: find the most common date for each round to infer TBC dates
  const roundDates = new Map<string, Map<string, number>>()
  for (let i = 0; i < data.length; i++) {
    const r = data[i]
    const get = (n: string) => (col(n) === -1 ? '' : (r[col(n)] ?? '').trim())
    const round = clean(get('round'))
    const rawDate = get('date')
    if (round && rawDate.toUpperCase() !== 'TBC' && rawDate !== '') {
      const d = parseDate(rawDate)
      if (d) {
        if (!roundDates.has(round)) roundDates.set(round, new Map())
        const m = roundDates.get(round)!
        m.set(d, (m.get(d) || 0) + 1)
      }
    }
  }

  const matchesCollection = (payload as any).config?.collections?.find(
    (c: any) => c.slug === 'matches',
  )
  const roundField = matchesCollection?.fields?.find((f: any) => f?.name === 'round')
  const roundOptions = (roundField?.options ?? []) as Array<string | { value: string }>
  const allowedRounds = new Set(
    roundOptions.map((o) => (typeof o === 'string' ? o : o.value)).filter(Boolean),
  )

  const sports = await payload.find({ collection: 'sports', limit: 100, depth: 0, overrideAccess: true })
  const sportById = new Map<string, string>(sports.docs.map((s) => [String(s.id), String(s.name)] as [string, string]))
  const sportName = (v: unknown) => sportById.get(String(idOf(v))) ?? 'different-sport'
  
  const comps = await payload.find({ collection: 'competitions', limit: 500, depth: 0, overrideAccess: true })
  const byName = new Map(comps.docs.map((c) => [key(c.name), c]))
  
  const stadiums = await payload.find({ collection: 'stadiums', limit: 5000, depth: 0, overrideAccess: true, pagination: false })
  const stadiumByName = new Map(stadiums.docs.map((s) => [key(s.name), s]))
  
  const teams = await payload.find({ collection: 'teams', limit: 10000, depth: 0, overrideAccess: true, pagination: false })
  const teamByName = new Map(teams.docs.map((t) => [key(t.name), t]))

  const existing = await payload.find({
    collection: 'matches',
    select: { competition: true, home: true, away: true, kickoff: true, stadium: true, status: true, label: true },
    limit: 20000,
    depth: 0,
    overrideAccess: true,
    pagination: false,
  })
  
  const seen = new Set<string>()
  const seenTbc = new Set<string>()
  const taken = new Map<string, string>()
  
  for (const m of existing.docs as any[]) {
    if (!m.kickoff) continue
    const ms = new Date(m.kickoff).getTime()
    if (m.status === 'postponed') {
      seenTbc.add(`${idOf(m.competition)}|${key(String(m.home ?? ''))}|${key(String(m.away ?? ''))}|TBC|${m.round || ''}`)
    } else {
      seen.add(`${idOf(m.competition)}|${key(String(m.home ?? ''))}|${key(String(m.away ?? ''))}|${ms}`)
      const sid = idOf(m.stadium)
      if (sid) taken.set(slotOf(sid, ms), String(m.label || `${m.home ?? ''} v ${m.away ?? ''}`).trim())
    }
  }

  const errors: string[] = []
  const newTeams = new Set<string>()
  let created = 0
  let duplicates = 0

  for (let i = 0; i < data.length; i++) {
    const r = data[i]
    const line = i + 2
    const get = (n: string) => (col(n) === -1 ? '' : (r[col(n)] ?? '').trim())

    const comp = byName.get(key(get('competition')))
    const rawDate = get('date')
    const rawTime = get('time')
    const home = clean(get('home'))
    const away = clean(get('away'))
    const round = clean(get('round'))
    const rawStatus = get('status').toLowerCase()

    if (!comp) {
      errors.push(`Row ${line}: competition "${get('competition')}" not found.`)
      continue
    }
    if (comp.source === 'api') {
      errors.push(`Row ${line}: "${comp.name}" is an API competition. Import is for manual ones.`)
      continue
    }

    const isTbc = rawDate.toUpperCase() === 'TBC' || rawTime.toUpperCase() === 'TBC' || rawDate === '' || rawTime === ''
    let date = parseDate(rawDate)
    let time = rawTime
    let status = 'scheduled'

    if (rawStatus === 'postponed') status = 'postponed'

    if (isTbc) {
      status = 'postponed'
      
      // Infer date from other matches in the same round
      if (!date) {
        const datesForRound = roundDates.get(round)
        if (datesForRound && datesForRound.size > 0) {
          date = [...datesForRound.entries()].sort((a, b) => b[1] - a[1])[0][0]
        } else {
          date = '2099-12-31' // Fallback if the whole round is TBC
        }
      }
      
      if (!TIME.test(time)) {
        time = '12:00' // Default time for postponed matches
      }
    } else {
      if (!date) {
        errors.push(`Row ${line}: date "${rawDate}" must be YYYY-MM-DD or DD/MM/YYYY or TBC.`)
        continue
      }
      if (!TIME.test(time)) {
        errors.push(`Row ${line}: time "${rawTime}" must be HH:mm or TBC.`)
        continue
      }
    }

    if (!home || !away) {
      errors.push(`Row ${line}: home and away are both required.`)
      continue
    }
    if (key(home) === key(away)) {
      errors.push(`Row ${line}: home and away are the same team.`)
      continue
    }

    if (!round && comp.format !== 'friendly') {
      errors.push(`Row ${line}: round is required for league, cup and tournament matches.`)
      continue
    }
    if (round && allowedRounds.size > 0 && !allowedRounds.has(round)) {
      errors.push(`Row ${line}: round "${round}" is not one of the allowed values.`)
      continue
    }

    // --- STRICT STADIUM CHECK (No auto-creation) ---
    const stadium = stadiumByName.get(key(get('stadium')))
    if (!get('stadium')) {
      errors.push(`Row ${line}: stadium is required.`)
      continue
    }
    if (!stadium) {
      errors.push(`Row ${line}: stadium "${get('stadium')}" not found in the database. Add it in Stadiums first.`)
      continue
    }

    const gender = comp.gender === 'women' ? 'women' : comp.gender === 'men' ? 'men' : null
    const unknown = [home, away].filter((n) => !teamByName.has(key(n)))
    if (unknown.length && !gender) {
      errors.push(`Row ${line}: "${comp.name}" is a mixed competition, so new teams cannot be created. Add ${unknown.map((n) => `"${n}"`).join(' and ')} in Teams first.`)
      continue
    }

    const compSport = idOf(comp.sport)
    const wrongSport: string[] = []
    for (const n of [home, away]) {
      const t: any = teamByName.get(key(n))
      const ts = idOf(t?.sport)
      if (t && ts && compSport && String(ts) !== String(compSport))
        wrongSport.push(`"${t.name}" is a ${sportName(ts)} team`)
    }
    if (wrongSport.length) {
      errors.push(`Row ${line}: ${wrongSport.join(' and ')}, but "${comp.name}" is a ${sportName(compSport)} competition. A team can only play in competitions of its own sport.`)
      continue
    }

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
    
    const isNeutral = ['yes', 'true', '1', 'y'].includes(get('neutral').toLowerCase())
    const legRaw = get('leg')
    if (legRaw !== '' && legRaw !== '1' && legRaw !== '2') {
      errors.push(`Row ${line}: leg "${legRaw}" must be 1 or 2, or blank.`)
      continue
    }
    
    const hireRaw = get('hire').replace(/,/g, '')
    if (hireRaw !== '' && !(Number.isInteger(Number(hireRaw)) && Number(hireRaw) >= 0 && Number(hireRaw) <= 100000000)) {
      errors.push(`Row ${line}: hire "${get('hire')}" must be a whole number of KES, 0 or more.`)
      continue
    }

    const kickoff = new Date(`${date}T${time.padStart(5, '0')}:00+03:00`)
    if (Number.isNaN(kickoff.getTime())) {
      errors.push(`Row ${line}: "${date} ${time}" is not a real date.`)
      continue
    }

    const dupKey = `${comp.id}|${key(home)}|${key(away)}|${kickoff.getTime()}`
    const tbcKey = `${comp.id}|${key(home)}|${key(away)}|TBC|${round}`

    if (status === 'postponed') {
      if (seenTbc.has(tbcKey)) {
        duplicates++
        continue
      }
    } else {
      if (seen.has(dupKey)) {
        duplicates++
        continue
      }
      const slot = slotOf(stadium.id, kickoff.getTime())
      const clash = taken.get(slot)
      if (clash) {
        errors.push(`Row ${line}: ${stadium.name} already has a match at ${date} ${time} (${clash}). A stadium cannot host two matches at the same kickoff time.`)
        continue
      }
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
            status: status as 'scheduled' | 'postponed',
            stadium: stadium.id,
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
    
    if (status === 'postponed') {
      seenTbc.add(tbcKey)
    } else {
      seen.add(dupKey)
      taken.set(slotOf(stadium.id, kickoff.getTime()), `${home} v ${away}`)
    }
    created++
  }

  return {
    message: `${dryRun ? 'Dry run: ' : ''}${created} ${dryRun ? 'would be imported' : 'imported'}, ${duplicates} duplicate(s) skipped, ${errors.length} problem row(s). ${newTeams.size} new team(s) ${dryRun ? 'would be' : 'may have been'} created.`,
    errors: errors.slice(0, 30),
  }
}