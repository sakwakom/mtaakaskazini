'use server'

import { getPayload } from 'payload'
import config from '@payload-config'
import { isStaff } from '@/access/roles'
import { inferInstrument, parseAmount, parseInvestors } from '@/lib/raises'

export type ImportRaiseInput = {
  startup: string
  niche: string
  date: string
  amount: string
  instrument?: string
  round: string
  investors?: string
  sourceLabel: string
  sourceUrl?: string
  country?: string
  website?: string
  notes?: string
}

export type ImportRaiseResult =
  | { ok: true; id: number | string; startup: string; amount: number }
  | { ok: false; error: string }

export type ImportRaisesFormState = {
  message?: string
  errors?: string[]
}

function cleanUrl(v?: string): string | undefined {
  const s = String(v ?? '').trim()
  if (!s) return undefined
  try {
    const u = new URL(s)
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : undefined
  } catch {
    return undefined
  }
}

export async function createRaiseAction(raw: ImportRaiseInput): Promise<ImportRaiseResult> {
  try {
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: new Headers() })
    if (!user || !isStaff(user)) {
      return { ok: false, error: 'Staff sign-in is required to import raises.' }
    }

    const startup = String(raw.startup ?? '').trim()
    if (!startup) return { ok: false, error: 'Startup name is required.' }

    const nicheSlug = String(raw.niche ?? '').trim()
    const nicheRes = await payload.find({
      collection: 'startup-niches',
      where: {
        or: [{ slug: { equals: nicheSlug } }, { title: { equals: nicheSlug } }],
      },
      limit: 1,
      overrideAccess: true,
    })
    const nicheDoc = nicheRes.docs[0]
    if (!nicheDoc) {
      return { ok: false, error: `Unknown niche "${nicheSlug}".` }
    }

    const dateStr = String(raw.date ?? '').trim()
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || Number.isNaN(Date.parse(dateStr))) {
      return { ok: false, error: 'Date must be a valid YYYY-MM-DD value.' }
    }

    const amount = parseAmount(String(raw.amount ?? '0'))
    if (Number.isNaN(amount) || amount < 0) {
      return { ok: false, error: 'Amount must be a valid number (e.g. 2.5M, 500K, or 1,000,000).' }
    }

    const round = String(raw.round ?? 'seed').trim() || 'seed'
    const instrument = inferInstrument(round, raw.instrument)

    const parsedInvestors = parseInvestors(String(raw.investors ?? ''))
    if (!parsedInvestors.ok) {
      return { ok: false, error: parsedInvestors.error }
    }

    const sourceLabel = String(raw.sourceLabel ?? '').trim()
    if (!sourceLabel) {
      return { ok: false, error: 'Source label is required.' }
    }

    const created = await payload.create({
      collection: 'startup-raises',
      overrideAccess: true,
      data: {
        startup,
        niche: Number(nicheDoc.id),
        date: dateStr,
        amount,
        hideAmount: amount === 0,
        instrument,
        round: round as never,
        investors: parsedInvestors.investors.map((inv, idx) => ({
          name: inv.name,
          amount: inv.amount,
          lead: idx === 0,
        })),
        sourceLabel,
        sourceUrl: cleanUrl(raw.sourceUrl),
        country: String(raw.country ?? '').trim() || undefined,
        website: cleanUrl(raw.website),
        notes: String(raw.notes ?? '').trim() || undefined,
      },
    })

    return {
      ok: true,
      id: created.id,
      startup,
      amount,
    }
  } catch (err: unknown) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to create startup raise.',
    }
  }
}

export async function importRaises(
  _prevState: ImportRaisesFormState,
  formData: FormData,
): Promise<ImportRaisesFormState> {
  const csvText = String(formData.get('csv') ?? '').trim()
  if (!csvText) {
    return { errors: ['Paste at least one CSV row before importing raises.'] }
  }

  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

  const errors: string[] = []
  let imported = 0

  for (let i = 0; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim())
    const [
      startup,
      niche,
      date,
      amount,
      round,
      investors,
      sourceLabel,
      sourceUrl,
      country,
      website,
      notes,
    ] = cols
    const res = await createRaiseAction({
      startup: startup ?? '',
      niche: niche ?? '',
      date: date ?? '',
      amount: amount ?? '0',
      round: round ?? 'seed',
      investors,
      sourceLabel: sourceLabel || 'CSV import',
      sourceUrl,
      country,
      website,
      notes,
    })
    if (res.ok) imported++
    else errors.push(`Row ${i + 1}: ${res.error}`)
  }

  return {
    message: imported > 0 ? `Imported ${imported} raise${imported === 1 ? '' : 's'}.` : undefined,
    errors: errors.length > 0 ? errors : undefined,
  }
}
