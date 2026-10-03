'use server'

import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { isEditorOrAdmin } from '@/access/roles'
import { parseCsv } from '@/lib/csv'

export type ImportState = { message?: string; errors?: string[] }

const DATE = /^\d{4}-\d{2}-\d{2}$/
const TIME = /^([01]?\d|2[0-3]):[0-5]\d$/
const MAX_ROWS = 2000
const TIERS = [
  { col: 'normal', tier: 'Normal' },
  { col: 'vip', tier: 'VIP' },
  { col: 'vvip', tier: 'VVIP' },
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
  const need = ['competition', 'date', 'time', 'home', 'away']
  const missing = need.filter((n) => col(n) === -1)
  if (missing.length)
    return { message: `Missing column(s): ${missing.join(', ')}. First row must be the header.` }

  const data = table.slice(1)
  if (data.length > MAX_ROWS) return { message: `Too many rows (max ${MAX_ROWS} per file).` }

  const payload = await getPayloadClient()

  // competitions by lower-case name
  const comps = await payload.find({
    collection: 'competitions',
    limit: 500,
    depth: 0,
    overrideAccess: true,
  })
  const byName = new Map(comps.docs.map((c) => [c.name.trim().toLowerCase(), c]))

  // existing matches, to skip duplicates
  const existing = await payload.find({
    collection: 'matches',
    limit: 10000,
    depth: 0,
    overrideAccess: true,
    pagination: false,
  })
  const seen = new Set(
    existing.docs.map((m) => {
      const compId =
        typeof m.competition === 'object' ? (m.competition as { id: number }).id : m.competition
      return `${compId}|${m.home.toLowerCase()}|${m.away.toLowerCase()}|${new Date(m.kickoff).getTime()}`
    }),
  )

  const errors: string[] = []
  let created = 0
  let duplicates = 0

  for (let i = 0; i < data.length; i++) {
    const r = data[i]
    const line = i + 2 // matches the row number in Excel
    const get = (n: string) => (col(n) === -1 ? '' : (r[col(n)] ?? '').trim())

    const comp = byName.get(get('competition').toLowerCase())
    const date = get('date')
    const time = get('time')
    const home = get('home')
    const away = get('away')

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

    // ticket prices: blank means that tier does not exist for this game
    const badTier = TIERS.find((t) => get(t.col) !== '' && Number.isNaN(Number(get(t.col))))
    if (badTier) {
      errors.push(`Row ${line}: ${badTier.col} price "${get(badTier.col)}" is not a number.`)
      continue
    }
    const freeEntry = ['yes', 'true', '1', 'y'].includes(get('free').toLowerCase())
    const tickets = freeEntry
      ? []
      : TIERS.filter((t) => get(t.col) !== '').map((t) => ({
          tier: t.tier,
          price: Number(get(t.col)),
        }))

    const kickoff = new Date(`${date}T${time.padStart(5, '0')}:00+03:00`)
    if (Number.isNaN(kickoff.getTime())) {
      errors.push(`Row ${line}: "${date} ${time}" is not a real date.`)
      continue
    }

    const key = `${comp.id}|${home.toLowerCase()}|${away.toLowerCase()}|${kickoff.getTime()}`
    if (seen.has(key)) {
      duplicates++
      continue
    }
    seen.add(key)

    if (!dryRun) {
      try {
        await payload.create({
          collection: 'matches',
          data: {
            competition: comp.id,
            home,
            away,
            kickoff: kickoff.toISOString(),
            status: 'scheduled',
            venue: get('venue'),
            freeEntry,
            tickets,
          },
          overrideAccess: true,
        })
      } catch (err) {
        errors.push(`Row ${line}: could not save (${String(err).slice(0, 80)}).`)
        continue
      }
    }
    created++
  }

  return {
    message: `${dryRun ? 'Dry run: ' : ''}${created} ${dryRun ? 'would be imported' : 'imported'}, ${duplicates} duplicate(s) skipped, ${errors.length} problem row(s).`,
    errors: errors.slice(0, 30),
  }
}
