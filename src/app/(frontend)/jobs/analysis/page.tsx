/**
 * jobs/analysis/page.tsx
 * Jobs analysis for LIVE jobs, in three tabs. PAY: monthly pay ranges by niche and by level, with a
 * marker at the typical (median) pay, in one currency at a time (?cur=), converted to monthly from the
 * job's pay period. JOB MIX: donuts for work mode, level and whether pay is shown, and jobs per niche.
 * CANDIDATE SEARCH: a query builder over the live jobs: skills as words (title, overview,
 * responsibilities and requirements are searched), niche, level, work mode and employment facets, and a
 * minimum monthly pay (the top of each job's range).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { ChartCard } from '@/components/ChartCard'
import { Donut } from '@/components/Donut'
import { FacetTable, type FRow } from '@/components/FacetTable'
import { KpiStrip } from '@/components/KpiStrip'
import { PageCharts } from '@/components/PageCharts'
import { RangeChart } from '@/components/RangeChart'
import { SubTabs } from '@/components/SubTabs'
import { getPayloadClient } from '@/lib/articles'
import { LEVELS, WORK_MODES } from '@/lib/jobs'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Jobs analysis',
  description:
    'Pay by niche and level, the mix of jobs, and a search of live jobs by skills and pay.',
  path: '/jobs/analysis',
})

const TABS: [string, string, string][] = [
  ['pay', 'Pay', '/jobs/analysis?view=pay'],
  ['mix', 'Job mix', '/jobs/analysis?view=mix'],
  ['search', 'Candidate search', '/jobs/analysis?view=search'],
]
const lab = (list: { label: string; value: string }[], v: string) =>
  list.find((x) => x.value === v)?.label ?? (v || 'Not set')
const monthly = (v: number | null, period: string) =>
  v == null
    ? null
    : /year|annum|annual/i.test(period)
      ? v / 12
      : /week/i.test(period)
        ? (v * 52) / 12
        : /day/i.test(period)
          ? v * 22
          : /hour/i.test(period)
            ? v * 160
            : v
const n0 = (n: number) => Math.round(n).toLocaleString('en-US')
const median = (a: number[]) => {
  const s = [...a].sort((x, y) => x - y)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; cur?: string }>
}) {
  const sp = await searchParams
  const view = sp.view === 'mix' || sp.view === 'search' ? sp.view : 'pay'
  const payload = await getPayloadClient()
  const now = Date.now()
  const docs = (
    (
      await payload.find({
        collection: 'jobs',
        where: { status: { equals: 'live' } },
        limit: 3000,
        pagination: false,
        depth: 1,
      })
    ).docs as any[]
  ).filter((j) => !j.closesAt || Date.parse(j.closesAt) >= now)
  const jobs = docs.map((j) => {
    const cur = String(j.payCurrency ?? 'KES')
    const lo = monthly(j.payMin ?? j.payMax ?? null, String(j.payPeriod ?? 'month'))
    const hi = monthly(j.payMax ?? j.payMin ?? null, String(j.payPeriod ?? 'month'))
    return {
      j,
      cur,
      lo,
      hi,
      niche: j.niche && typeof j.niche === 'object' ? String(j.niche.title) : 'Niche not set',
    }
  })
  const withPay = jobs.filter((x) => x.hi !== null)
  const curCount = new Map<string, number>()
  for (const x of withPay) curCount.set(x.cur, (curCount.get(x.cur) ?? 0) + 1)
  const currencies = [...curCount.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c)
  const cur = currencies.includes(sp.cur ?? '') ? (sp.cur as string) : currencies[0]
  const inCur = withPay.filter((x) => x.cur === cur)

  const range = (key: (x: (typeof jobs)[number]) => string) => {
    const by = new Map<string, typeof inCur>()
    for (const x of inCur) by.set(key(x), [...(by.get(key(x)) ?? []), x])
    return [...by.entries()]
      .map(([team, l]) => ({
        team,
        min: Math.round(Math.min(...l.map((x) => x.lo as number))),
        max: Math.round(Math.max(...l.map((x) => x.hi as number))),
        mode: Math.round(median(l.map((x) => ((x.lo as number) + (x.hi as number)) / 2))),
        n: l.length,
      }))
      .sort((a, b) => b.mode - a.mode)
  }
  const tally = (key: (x: (typeof jobs)[number]) => string) => {
    const m = new Map<string, number>()
    for (const x of jobs) m.set(key(x), (m.get(key(x)) ?? 0) + 1)
    return [...m.entries()]
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
  }

  const byNiche = range((x) => x.niche)
  const byLevel = range((x) => lab(LEVELS as any, x.j.level))
  const typical = inCur.length
    ? median(inCur.map((x) => ((x.lo as number) + (x.hi as number)) / 2))
    : 0

  const table: FRow[] = jobs.map((x) => ({
    id: x.j.id,
    href: `/jobs/${x.j.slug}`,
    cells: {
      title: x.j.title,
      company: x.j.companyName,
      niche: x.niche,
      level: lab(LEVELS as any, x.j.level),
      mode: lab(WORK_MODES as any, x.j.workMode),
      location:
        x.j.workMode === 'remote'
          ? `Remote: ${x.j.remoteRegion ?? ''}`
          : [x.j.city, x.j.country].filter(Boolean).join(', '),
      pay:
        x.hi !== null
          ? `${x.cur} ${n0(x.lo as number)}${x.hi !== x.lo ? ` to ${n0(x.hi as number)}` : ''} / month`
          : 'Not shown',
    },
    facets: {
      niche: x.niche,
      level: lab(LEVELS as any, x.j.level),
      mode: lab(WORK_MODES as any, x.j.workMode),
      employment: String(x.j.employment ?? '').replace(/-/g, ' '),
    },
    text: `${x.j.title} ${x.j.companyName} ${x.j.overview ?? ''} ${(x.j.responsibilities ?? []).map((r: any) => r.text).join(' ')} ${(x.j.requirements ?? []).map((r: any) => r.text).join(' ')}`.toLowerCase(),
    num: x.cur === cur && x.hi !== null ? { pay: Math.round(x.hi) } : ({} as Record<string, number>),
  }))

  const curPicker = currencies.length > 1 && (
    <p className="mb-4 text-sm">
      Currency:{' '}
      {currencies.map((c) => (
        <Link
          key={c}
          href={`/jobs/analysis?view=${view}&cur=${c}`}
          className={`kicker mr-2 border border-ink px-3 py-1 ${c === cur ? 'bg-ink text-white' : ''}`}
        >
          {c}
        </Link>
      ))}
    </p>
  )

  return (
    <div className="py-8">
      <p className="kicker">Jobs</p>
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">Jobs analysis</h1>
      <SubTabs tabs={TABS} current={view} label="Jobs analysis" />
      <PageCharts page="jobs-analysis" slot="top" className="mb-6" />
      <p className="mb-4 text-sm">
        <Link href="/jobs" className="underline">
          &larr; All jobs
        </Link>
      </p>
      {jobs.length === 0 ? (
        <p className="kicker">No live jobs yet.</p>
      ) : (
        <>
          <KpiStrip
            items={[
              { label: 'Live jobs', value: jobs.length },
              {
                label: 'Showing pay',
                value: `${withPay.length} (${Math.round((withPay.length / jobs.length) * 100)}%)`,
              },
              { label: 'Remote', value: jobs.filter((x) => x.j.workMode === 'remote').length },
              {
                label: cur ? `Typical monthly pay (${cur})` : 'Typical monthly pay',
                value: typical ? n0(typical) : '-',
              },
            ]}
          />
          {view === 'pay' && (
            <>
              {curPicker}
              {inCur.length === 0 ? (
                <p className="kicker">No live job shows pay yet.</p>
              ) : (
                <>
                  <ChartCard
                    id="pay-niche"
                    title="Monthly pay by niche"
                    what={`The lowest to highest monthly pay advertised in each niche, in ${cur}. Pay in other periods is converted to monthly.`}
                    how="A long bar means a wide pay range. The vertical line is the typical (median) pay. Only jobs that show pay count."
                    quick={
                      byNiche[0]
                        ? `${byNiche[0].team} pays most at the typical level: ${cur} ${n0(byNiche[0].mode)} a month.`
                        : undefined
                    }
                    kicker="Range"
                  >
                    <RangeChart rows={byNiche} markLabel="typical" />
                  </ChartCard>
                  <ChartCard
                    id="pay-level"
                    title="Monthly pay by level"
                    what={`The same ranges grouped by job level, in ${cur}.`}
                    how="Compare the typical markers to see how pay rises with level."
                    kicker="Range"
                  >
                    <RangeChart rows={byLevel} markLabel="typical" />
                  </ChartCard>
                </>
              )}
            </>
          )}
          {view === 'mix' && (
            <>
              <ChartCard
                id="mode"
                title="Remote, hybrid and on-site"
                what="How the live jobs split by work mode."
                how="Hover or tap a slice: the centre shows its count and share."
                kicker="Donut"
              >
                <Donut
                  name="Work mode"
                  unit="jobs"
                  segments={tally((x) => lab(WORK_MODES as any, x.j.workMode))}
                />
              </ChartCard>
              <ChartCard
                id="level"
                title="Jobs by level"
                what="How the live jobs split by seniority."
                how="Hover or tap a slice for its count and share."
                kicker="Donut"
              >
                <Donut
                  name="Level"
                  unit="jobs"
                  segments={tally((x) => lab(LEVELS as any, x.j.level))}
                />
              </ChartCard>
              <ChartCard
                id="pay-shown"
                title="Is pay shown?"
                what="Jobs that show pay against jobs that do not."
                how="A big slice of Not shown means candidates must ask for pay."
                quick={`${withPay.length} of ${jobs.length} live jobs show pay.`}
                kicker="Donut"
              >
                <Donut
                  name="Pay shown"
                  unit="jobs"
                  segments={[
                    { label: 'Pay shown', value: withPay.length },
                    { label: 'Not shown', value: jobs.length - withPay.length },
                  ]}
                />
              </ChartCard>
              <ChartCard
                id="niche"
                title="Jobs per niche"
                what="How many live jobs each niche has."
                how="A longer bar means more jobs."
                rows={tally((x) => x.niche)}
              />
            </>
          )}
          {view === 'search' && (
            <>
              {curPicker}
              <ChartCard
                id="search"
                title="Search live jobs by skills and pay"
                what="Type skills as words (for example: python sql) and the table keeps jobs whose title, overview, responsibilities or requirements contain every word. Add a minimum monthly pay and filter by niche, level, mode or employment."
                how={`Pay is the top of each job's range, per month, in ${cur ?? 'the chosen currency'}. Jobs that do not show pay are left out once you set a pay range. Click a job title to open it.`}
              >
                <FacetTable
                  rows={table}
                  searchHint="Skills or keywords, e.g. python sql"
                  columns={[
                    { key: 'title', label: 'Job' },
                    { key: 'company', label: 'Company' },
                    { key: 'niche', label: 'Niche' },
                    { key: 'level', label: 'Level' },
                    { key: 'mode', label: 'Mode' },
                    { key: 'location', label: 'Location' },
                    { key: 'pay', label: 'Pay', right: true },
                  ]}
                  facets={[
                    { key: 'niche', label: 'Niche' },
                    { key: 'level', label: 'Level' },
                    { key: 'mode', label: 'Work mode' },
                    { key: 'employment', label: 'Employment' },
                  ]}
                  ranges={[{ key: 'pay', label: `Monthly pay (${cur ?? ''})` }]}
                />
              </ChartCard>
            </>
          )}
        </>
      )}
      <PageCharts page="jobs-analysis" slot="middle" className="mt-8" />
      <PageCharts page="jobs-analysis" slot="bottom" className="mt-8" />
    </div>
  )
}
