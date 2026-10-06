/**
 * jobs.ts
 * Shared helpers for the jobs board: the option lists (work mode, level, employment type,
 * currency, pay period, pay bands), the approximate currency rates used to place a salary in
 * a monthly KES pay band (UPDATE THE RATES NOW AND THEN), pay and location text, the
 * JobRow shape used by the pages, and a mapper from the database record. It has no
 * imports from the app, so the admin config can use it too.
 */
export type Opt = { value: string; label: string }
export const labelOf = (list: Opt[], v?: string | null) =>
  list.find((o) => o.value === v)?.label ?? ''

export const WORK_MODES: Opt[] = [
  { value: 'remote', label: 'Remote' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'onsite', label: 'On-site' },
]
export const LEVELS: Opt[] = [
  { value: 'internship', label: 'Internship' },
  { value: 'entry', label: 'Entry level' },
  { value: 'mid', label: 'Mid level' },
  { value: 'senior', label: 'Senior' },
  { value: 'lead', label: 'Lead or manager' },
  { value: 'executive', label: 'Executive' },
]
export const EMPLOYMENT: Opt[] = [
  { value: 'full-time', label: 'Full-time' },
  { value: 'part-time', label: 'Part-time' },
  { value: 'contract', label: 'Contract' },
  { value: 'temporary', label: 'Temporary' },
  { value: 'volunteer', label: 'Volunteer' },
]
export const PERIODS: Opt[] = [
  { value: 'month', label: 'per month' },
  { value: 'year', label: 'per year' },
  { value: 'week', label: 'per week' },
  { value: 'hour', label: 'per hour' },
]
export const SECTORS: Opt[] = [
  { value: 'tech', label: 'Tech' },
  { value: 'sports', label: 'Sports' },
  { value: 'other', label: 'Other' },
]

// Approximate value of one unit in Kenyan shillings. Only used to sort pay into bands.
export const RATES_TO_KES: Record<string, number> = {
  KES: 1,
  USD: 129,
  EUR: 140,
  GBP: 165,
  UGX: 0.035,
  TZS: 0.05,
  RWF: 0.09,
  NGN: 0.085,
  ZAR: 7,
}
export const CURRENCIES: Opt[] = Object.keys(RATES_TO_KES).map((c) => ({ value: c, label: c }))
const PER_MONTH: Record<string, number> = { month: 1, year: 1 / 12, week: 4.33, hour: 160 }

export const PAY_BANDS: Opt[] = [
  { value: 'undisclosed', label: 'Pay not shown' },
  { value: 'unpaid', label: 'Unpaid or volunteer' },
  { value: 'under-50k', label: 'Under KES 50,000 a month' },
  { value: '50-100k', label: 'KES 50,000 to 100,000' },
  { value: '100-200k', label: 'KES 100,000 to 200,000' },
  { value: '200-400k', label: 'KES 200,000 to 400,000' },
  { value: '400k-plus', label: 'KES 400,000 or more' },
]

type PayInput = {
  payMin?: number | null
  payMax?: number | null
  payCurrency?: string | null
  payPeriod?: string | null
}

export function monthlyKes(j: PayInput): number | null {
  const lo = j.payMin ?? null
  const hi = j.payMax ?? null
  const v = lo != null && hi != null ? (lo + hi) / 2 : (lo ?? hi)
  if (v == null) return null
  const rate = RATES_TO_KES[j.payCurrency || 'KES']
  if (!rate) return null
  return v * rate * (PER_MONTH[j.payPeriod || 'month'] ?? 1)
}

export function bandFor(j: PayInput, employment?: string | null): string {
  if (employment === 'volunteer') return 'unpaid'
  const m = monthlyKes(j)
  if (m == null) return 'undisclosed'
  return m < 50_000
    ? 'under-50k'
    : m < 100_000
      ? '50-100k'
      : m < 200_000
        ? '100-200k'
        : m < 400_000
          ? '200-400k'
          : '400k-plus'
}

export function formatPay(j: PayInput): string | null {
  const lo = j.payMin ?? null
  const hi = j.payMax ?? null
  if (lo == null && hi == null) return null
  const n = (x: number) => x.toLocaleString('en-US')
  const range =
    lo != null && hi != null && lo !== hi ? `${n(lo)} to ${n(hi)}` : n((lo ?? hi) as number)
  return `${j.payCurrency || 'KES'} ${range} ${labelOf(PERIODS, j.payPeriod || 'month')}`
}

export const newSlug = (title: string) => {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 60)
  return `${base || 'job'}-${Math.random().toString(36).slice(2, 6)}`
}

export const safeHttp = (v: unknown): string | null => {
  try {
    const u = new URL(String(v ?? '').trim())
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null
  } catch {
    return null
  }
}

export function ago(iso?: string | null): string {
  if (!iso) return ''
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
  if (d <= 0) return 'Today'
  if (d === 1) return 'Yesterday'
  if (d < 30) return `${d} days ago`
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Africa/Nairobi',
  })
}

export type JobRow = {
  id: number
  slug: string
  title: string
  company: string
  logo: string | null
  companyUrl: string | null
  niche: string
  sector: string
  mode: string
  level: string
  employment: string
  city: string | null
  country: string | null
  remoteRegion: string | null
  tzNote: string | null
  pay: string | null
  payBand: string
  overview: string
  responsibilities: string[]
  requirements: string[]
  applyHref: string | null
  postedAt: string | null
  closesAt: string | null
  featured: boolean
  status: string
}

export const locationText = (j: Pick<JobRow, 'mode' | 'city' | 'country' | 'remoteRegion'>) =>
  j.mode === 'remote'
    ? `Remote · ${j.remoteRegion || 'Global'}`
    : [j.city, j.country].filter(Boolean).join(', ')

/* eslint-disable @typescript-eslint/no-explicit-any */
export function toJob(d: any): JobRow {
  const niche = d.niche && typeof d.niche === 'object' ? d.niche : null
  const logo =
    d.companyLogo && typeof d.companyLogo === 'object' ? (d.companyLogo.url ?? null) : null
  return {
    id: d.id,
    slug: d.slug,
    title: d.title,
    company: d.companyName,
    logo,
    companyUrl: safeHttp(d.companyUrl),
    niche: niche?.title ?? '',
    sector: niche?.sector ?? 'other',
    mode: d.workMode,
    level: d.level,
    employment: d.employment,
    city: d.city ?? null,
    country: d.country ?? null,
    remoteRegion: d.remoteRegion ?? null,
    tzNote: d.timezoneNote ?? null,
    pay: formatPay(d),
    payBand: d.payBand ?? 'undisclosed',
    overview: d.overview ?? '',
    responsibilities: (d.responsibilities ?? []).map((x: any) => x.text).filter(Boolean),
    requirements: (d.requirements ?? []).map((x: any) => x.text).filter(Boolean),
    applyHref: safeHttp(d.applyUrl) ?? (d.applyEmail ? `mailto:${d.applyEmail}` : null),
    postedAt: d.postedAt ?? null,
    closesAt: d.closesAt ?? null,
    featured: !!d.featured,
    status: d.status,
  }
}
