/**
 * jobs/page.tsx
 * The jobs board at /jobs. Filters (all optional): search, sector (Tech, Sports, Other),
 * niche, work condition (Remote, Hybrid, On-site), experience level, employment type and
 * pay band. Shows only live jobs that have not closed. Featured jobs first, then newest.
 */
import Link from 'next/link'
import type { Where } from 'payload'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { isEditorOrAdmin } from '@/access/roles'
import { EMPLOYMENT, LEVELS, PAY_BANDS, SECTORS, WORK_MODES, toJob } from '@/lib/jobs'
import { JobCard } from '@/components/JobCard'
import { AdSlot } from '@/components/AdSlot'
import { FlashNotice } from '@/components/FlashNotice'
import type { Metadata } from 'next'
import { pageMeta } from '@/lib/seo'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const j: any = (
    await (
      await getPayloadClient()
    ).find({
      collection: 'jobs',
      where: { and: [{ slug: { equals: slug } }, { status: { in: ['live', 'closed'] } }] },
      limit: 1,
      depth: 0,
    })
  ).docs[0]
  return j
    ? pageMeta({
        title: `${j.title} at ${j.companyName}`,
        description: j.overview,
        path: `/jobs/${j.slug}`,
      })
    : {}
}
export const metadata = pageMeta({
  title: 'Jobs in tech and sports',
  description: 'Roles from the tech and sports ecosystems.',
  path: '/jobs',
})
export const dynamic = 'force-dynamic'
const PAGE = 20
const sel = 'w-full border border-ink p-2 text-sm'
const ok = (v: string | undefined, list: { value: string }[]) =>
  v && list.some((o) => o.value === v) ? v : ''

type SP = {
  q?: string
  sector?: string
  niche?: string
  mode?: string
  level?: string
  type?: string
  pay?: string
  page?: string
  msg?: string
}

export default async function JobsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const user = await getCurrentUser()
  const payload = await getPayloadClient()

  const niches = (
    await payload.find({
      collection: 'job-niches',
      where: { active: { not_equals: false } },
      sort: 'order',
      limit: 200,
      depth: 0,
    })
  ).docs as any[]
  const sector = ok(sp.sector, SECTORS)
  const nicheDoc = niches.find((n) => n.slug === sp.niche)
  const mode = ok(sp.mode, WORK_MODES)
  const level = ok(sp.level, LEVELS)
  const type = ok(sp.type, EMPLOYMENT)
  const pay = ok(sp.pay, PAY_BANDS)
  const q = (sp.q ?? '').trim().slice(0, 60)

  const now = new Date().toISOString()
  const and: Where[] = [
    { status: { equals: 'live' } },
    { or: [{ closesAt: { exists: false } }, { closesAt: { greater_than_equal: now } }] },
  ]
  if (q) and.push({ or: [{ title: { like: q } }, { companyName: { like: q } }] })
  if (nicheDoc) and.push({ niche: { equals: nicheDoc.id } })
  else if (sector)
    and.push({
      niche: {
        in: niches
          .filter((n) => n.sector === sector)
          .map((n) => n.id)
          .concat(-1),
      },
    })
  if (mode) and.push({ workMode: { equals: mode } })
  if (level) and.push({ level: { equals: level } })
  if (type) and.push({ employment: { equals: type } })
  if (pay) and.push({ payBand: { equals: pay } })

  const page = Math.max(1, Number(sp.page) || 1)
  const res = await payload.find({
    collection: 'jobs',
    where: { and },
    sort: ['-featured', '-postedAt'],
    limit: PAGE,
    page,
    depth: 1,
  })
  const jobs = (res.docs as any[]).map(toJob)

  const href = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams()
    Object.entries({ q, sector, niche: nicheDoc?.slug, mode, level, type, pay, ...p }).forEach(
      ([k, v]) => v && u.set(k, v),
    )
    const s = u.toString()
    return s ? `/jobs?${s}` : '/jobs'
  }
  const chip = (on: boolean) =>
    `kicker whitespace-nowrap border border-ink px-3 py-2 ${on ? 'bg-ink text-white' : 'hover:bg-neutral-100'}`
  const filtered = !!(q || sector || nicheDoc || mode || level || type || pay)

  return (
    <div className="py-10">
      <p className="kicker">Careers</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-5xl md:text-6xl">
        Jobs in tech and sports
      </h1>
      <p className="mb-4 max-w-2xl text-neutral-700">
        Roles from the tech and sports ecosystems. Always check an employer before sharing personal
        details, and never pay to apply for a job.
      </p>
      <FlashNotice msg={sp.msg} />
      <p className="kicker mb-4">
        <Link href="/jobs/post" className="bg-ink px-4 py-3 text-white hover:bg-accent">
          Post a job (free)
        </Link>
        {isEditorOrAdmin(user) && (
          <Link href="/admin/collections/jobs" className="ml-4 underline">
            Manage jobs
          </Link>
        )}
      </p>
      <AdSlot slot="category-top" />

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        <Link
          href={href({ sector: undefined, niche: undefined, page: undefined })}
          className={chip(!sector && !nicheDoc)}
        >
          All
        </Link>
        {SECTORS.map((s) => (
          <Link
            key={s.value}
            href={href({ sector: s.value, niche: undefined, page: undefined })}
            className={chip(sector === s.value && !nicheDoc)}
          >
            {s.label}
          </Link>
        ))}
      </div>

      <form action="/jobs" className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sector && <input type="hidden" name="sector" value={sector} />}
        <input name="q" defaultValue={q} placeholder="Search title or company" className={sel} />
        <select name="niche" defaultValue={nicheDoc?.slug ?? ''} className={sel} aria-label="Niche">
          <option value="">All niches</option>
          {SECTORS.map((s) => (
            <optgroup key={s.value} label={s.label}>
              {niches
                .filter((n) => n.sector === s.value)
                .map((n) => (
                  <option key={n.id} value={n.slug}>
                    {n.title}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
        <select name="mode" defaultValue={mode} className={sel} aria-label="Work condition">
          <option value="">Remote, hybrid or on-site</option>
          {WORK_MODES.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select name="level" defaultValue={level} className={sel} aria-label="Experience level">
          <option value="">Any experience level</option>
          {LEVELS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select name="type" defaultValue={type} className={sel} aria-label="Employment type">
          <option value="">Any employment type</option>
          {EMPLOYMENT.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select name="pay" defaultValue={pay} className={sel} aria-label="Pay">
          <option value="">Any pay</option>
          {PAY_BANDS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-4">
          <button className="kicker bg-ink px-4 py-3 text-white hover:bg-accent">Filter</button>
          {filtered && (
            <Link href="/jobs" className="kicker underline">
              Clear filters
            </Link>
          )}
        </div>
      </form>

      <p className="kicker mb-2 text-neutral-500">
        {res.totalDocs} job{res.totalDocs === 1 ? '' : 's'}
      </p>
      {jobs.length === 0 ? (
        <p className="kicker">No jobs match these filters.</p>
      ) : (
        jobs.map((j) => <JobCard key={j.id} job={j} />)
      )}

      <div className="mt-6 flex gap-2">
        {res.hasPrevPage && (
          <Link href={href({ page: String(page - 1) })} className={chip(false)}>
            Previous
          </Link>
        )}
        {res.hasNextPage && (
          <Link href={href({ page: String(page + 1) })} className={chip(false)}>
            Next
          </Link>
        )}
      </div>
    </div>
  )
}
