/**
 * import-raises/actions.ts
 * Server action behind the CSV import for startup raises (editors and admins only).
 * Required columns: startup, niche, date (YYYY-MM-DD), amount, round, source.
 * Optional: investors, source_url, country, website, notes.
 * Checks every row and reports problems by row number, skips raises that already exist
 * (same startup, niche, date, round and amount), and supports a dry run that saves nothing.
 */
'use server'

import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { isEditorOrAdmin } from '@/access/roles'
import { parseCsv } from '@/lib/csv'
import { matchRound, parseAmount, parseInvestors, safeUrl } from '@/lib/raises'

export type ImportState = { message?: string; errors?: string[] }

const DATE = /^\d{4}-\d{2}-\d{2}$/
const MAX_ROWS = 2000

export async function importRaises(_prev: ImportState, form: FormData): Promise<ImportState> {
  const user = await getCurrentUser()
  if (!isEditorOrAdmin(user)) return { message: 'Only editors and admins can import raises.' }

  const file = form.get('file')
  if (!(file instanceof File) || file.size === 0) return { message: 'Choose a CSV file first.' }
  if (file.size > 900_000) return { message: 'File is too large. Split it into smaller files.' }
  const dryRun = form.get('dryRun') === 'on'

  const table = parseCsv(await file.text())
  if (table.length < 2) return { message: 'The file has no data rows.' }

  const header = table[0].map((h) => h.trim().toLowerCase())
  const col = (name: string) => header.indexOf(name)
  const missing = ['startup', 'niche', 'date', 'amount', 'round', 'source'].filter(
    (n) => col(n) === -1,
  )
  if (missing.length)
    return {
      message: `Missing column(s): ${missing.join(', ')}. The first row must be the header.`,
    }

  const data = table.slice(1)
  if (data.length > MAX_ROWS) return { message: `Too many rows (max ${MAX_ROWS} per file).` }

  const payload = await getPayloadClient()

  const niches = await payload.find({
    collection: 'startup-niches',
    limit: 200,
    depth: 0,
    overrideAccess: true,
  })
  const byNiche = new Map<string, number>()
  for (const n of niches.docs) {
    byNiche.set(n.title.trim().toLowerCase(), n.id)
    if (n.slug) byNiche.set(n.slug.toLowerCase(), n.id)
  }

  const existing = await payload.find({
    collection: 'startup-raises',
    limit: 10000,
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })
  const keyOf = (s: string, n: number, d: string, r: string, a: number) =>
    `${s.toLowerCase()}|${n}|${d}|${r}|${a}`
  const seen = new Set(
    existing.docs.map((r) =>
      keyOf(
        r.startup,
        typeof r.niche === 'object' ? (r.niche as { id: number }).id : r.niche,
        new Date(r.date).toISOString().slice(0, 10),
        r.round,
        r.amount,
      ),
    ),
  )

  const errors: string[] = []
  let created = 0
  let duplicates = 0

  for (let i = 0; i < data.length; i++) {
    const r = data[i]
    const line = i + 2 // matches the row number in Excel
    const get = (n: string) => (col(n) === -1 ? '' : (r[col(n)] ?? '').trim())

    const startup = get('startup')
    const nicheId = byNiche.get(get('niche').toLowerCase())
    const date = get('date')
    const amount = parseAmount(get('amount'))
    const round = matchRound(get('round'))
    const source = get('source')

    if (!startup) {
      errors.push(`Row ${line}: startup name is empty.`)
      continue
    }
    if (!nicheId) {
      errors.push(
        `Row ${line}: niche "${get('niche')}" not found. Create it under Admin > Startups > Startup niches first.`,
      )
      continue
    }
    if (!DATE.test(date) || new Date(`${date}T12:00:00Z`).toISOString().slice(0, 10) !== date) {
      errors.push(`Row ${line}: date "${date}" must be a real date as YYYY-MM-DD.`)
      continue
    }
    if (Number.isNaN(amount)) {
      errors.push(
        `Row ${line}: amount "${get('amount')}" is not a number (examples: 500000, 2.5M, 750K).`,
      )
      continue
    }
    if (!round) {
      errors.push(
        `Row ${line}: round "${get('round')}" not recognised (Pre-seed, Seed, Series A, Series B, Series C, Series D+, Bridge, Debt, Grant, Other).`,
      )
      continue
    }
    if (!source) {
      errors.push(`Row ${line}: source is required.`)
      continue
    }

    const sourceUrl = get('source_url')
    if (sourceUrl && !safeUrl(sourceUrl)) {
      errors.push(`Row ${line}: source_url must start with https://`)
      continue
    }
    const website = get('website')
    if (website && !safeUrl(website)) {
      errors.push(`Row ${line}: website must start with https://`)
      continue
    }

    const inv = parseInvestors(get('investors'))
    if (!inv.ok) {
      errors.push(`Row ${line}: ${inv.error}`)
      continue
    }
    const sum = inv.investors.reduce((a, x) => a + (x.amount ?? 0), 0)
    if (sum > amount + 1) {
      errors.push(
        `Row ${line}: investor amounts (${sum}) add up to more than the raise (${amount}).`,
      )
      continue
    }

    const key = keyOf(startup, nicheId, date, round, amount)
    if (seen.has(key)) {
      duplicates++
      continue
    }
    seen.add(key)

    if (!dryRun) {
      try {
        await payload.create({
          collection: 'startup-raises',
          data: {
            startup,
            niche: nicheId,
            date: `${date}T12:00:00.000Z`,
            amount,
            round: round as any,
            investors: inv.investors,
            sourceLabel: source,
            sourceUrl: sourceUrl || undefined,
            country: get('country') || undefined,
            website: website || undefined,
            notes: get('notes') || undefined,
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
