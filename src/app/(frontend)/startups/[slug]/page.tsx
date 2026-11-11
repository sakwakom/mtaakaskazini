/**
 * startups/[slug]/page.tsx
 * A startup profile (live profiles only): header with logo, pitch, location, niche and links; tiles for
 * stage, total funding, team size, founded and country; the startup's own headline metrics; a Looking for
 * funding card with a Request an introduction button (the contact email stays private); funding history
 * from the startup-raises with the same name (a Bootstrapped note when there are none and the profile is
 * bootstrapped); and the founders with their bios.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { FundingTimeline, type Round } from '@/components/FundingTimeline'
import { KpiStrip } from '@/components/KpiStrip'
import { ChartCard } from '@/components/ChartCard'
import { getPayloadClient } from '@/lib/articles'
import { ROUNDS, usdShort } from '@/lib/raises'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
const label = (v?: string | null) => ROUNDS.find((r) => r.value === v)?.label ?? v ?? '-'

async function load(slug: string) {
  const payload = await getPayloadClient()
  const s: any = (
    await payload.find({
      collection: 'startups',
      where: { and: [{ slug: { equals: slug } }, { status: { equals: 'live' } }] },
      limit: 1,
      depth: 1,
    })
  ).docs[0]
  if (!s) return null
  const raises = (
    await payload.find({
      collection: 'startup-raises',
      where: { and: [{ startup: { like: s.name } }, { hidden: { not_equals: true } }] },
      sort: 'date',
      limit: 200,
      pagination: false,
      depth: 0,
    })
  ).docs as any[]
  const mine = raises.filter(
    (r) => String(r.startup).trim().toLowerCase() === String(s.name).trim().toLowerCase(),
  )
  const rounds: Round[] = mine.map((r) => ({
    id: r.id,
    t: Date.parse(r.date),
    amount: Number(r.amount) || 0,
    round: String(r.round),
    sourceLabel: r.sourceLabel,
    sourceUrl: r.sourceUrl,
    investors: (r.investors ?? []).map((i: any) => ({
      name: String(i.name),
      lead: i.lead === true,
    })),
  }))
  return { s, rounds }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const d = await load((await params).slug)
  return pageMeta({
    title: d ? `${d.s.name}: funding, founders and profile` : 'Startup',
    description: d?.s.tagline ?? 'Startup profile',
    path: `/startups/${d?.s.slug ?? ''}`,
  })
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const d = await load((await params).slug)
  if (!d) notFound()
  const { s, rounds } = d
  const total = rounds.reduce((n, r) => n + r.amount, 0)
  const latest = [...rounds].sort((a, b) => b.t - a.t)[0]
  const logo = s.logo && typeof s.logo === 'object' ? s.logo.url : null
  const where = [s.city, s.country].filter(Boolean).join(', ')
  const stage = latest ? label(latest.round) : s.bootstrapped ? 'Bootstrapped' : label(s.stage)

  return (
    <div className="py-8">
      <p className="mb-3 text-sm">
        <Link href="/startups/directory" className="underline">
          &larr; All startups
        </Link>
      </p>
      <header className="mb-6 flex flex-wrap items-start gap-4 border-b border-ink pb-5">
        {logo && <img src={logo} alt="" className="h-16 w-16 rounded object-contain" />}
        <div className="min-w-0 flex-1">
          <h1 className="headline text-4xl md:text-5xl">
            {s.name}
            {s.bootstrapped && (
              <span className="kicker ml-3 border border-ink px-2 py-1 align-middle">
                Bootstrapped
              </span>
            )}
          </h1>
          <p className="mt-1 max-w-2xl text-neutral-700">{s.tagline}</p>
          <p className="kicker mt-2 text-neutral-500">
            {[where, typeof s.niche === 'object' ? s.niche?.title : ''].filter(Boolean).join(' · ')}
          </p>
          <p className="mt-2 flex flex-wrap gap-3 text-sm">
            {s.website && (
              <a
                href={s.website}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="underline"
              >
                Website
              </a>
            )}
            {s.linkedin && (
              <a
                href={s.linkedin}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="underline"
              >
                LinkedIn
              </a>
            )}
            {s.xHandle && (
              <a
                href={s.xHandle}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="underline"
              >
                X
              </a>
            )}
          </p>
        </div>
      </header>

      <KpiStrip
        items={[
          { label: 'Funding stage', value: stage },
          {
            label: 'Total funding',
            value: total ? usdShort(total) : s.bootstrapped ? 'None (bootstrapped)' : '-',
          },
          { label: 'Team size', value: s.teamSize ?? '-' },
          { label: 'Founded', value: s.foundedYear ?? '-' },
        ]}
      />
      {(s.metrics ?? []).length > 0 && (
        <dl className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-3">
          {s.metrics.map((m: any, i: number) => (
            <div
              key={i}
              className="rounded-md border p-4"
              style={{ borderColor: 'var(--ki-border)', background: 'var(--ki-surface-field)' }}
            >
              <dt className="order-2 mt-2 text-sm text-neutral-600">{m.label}</dt>
              <dd className="font-mono text-3xl font-bold">{m.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {s.description && (
        <ChartCard
          title={`About ${s.name}`}
          what="The startup's own description."
          how="Written by the startup or our editors."
        >
          <p className="whitespace-pre-line text-sm">{s.description}</p>
        </ChartCard>
      )}

      {s.seeking && (
        <ChartCard
          title="Looking for funding"
          what={`${s.name} is open to investors${s.seekingStage ? ` at ${label(s.seekingStage)}` : ''}${s.seekingAmount ? `, seeking about ${usdShort(s.seekingAmount)}` : ''}.`}
          how="Information supplied by the startup and not verified by us."
        >
          {s.seekingNote && <p className="mb-3 text-sm">{s.seekingNote}</p>}
          <Link
            href={`/contact?subject=${encodeURIComponent(`Introduction to ${s.name}`)}`}
            className="kicker inline-block bg-ink px-4 py-2 text-white hover:bg-accent"
          >
            Request an introduction
          </Link>
        </ChartCard>
      )}

      <ChartCard
        title={`Funding history (${rounds.length})`}
        what="Every funding round we have on record, newest first, with the investors and where the figure comes from."
        how="Bars show money raised per year. A dashed line marks the year the startup was founded."
      >
        {rounds.length ? (
          <FundingTimeline rounds={rounds} founded={s.foundedYear} />
        ) : (
          <p className="text-sm">
            {s.bootstrapped
              ? `${s.name} is bootstrapped: no outside funding has been reported.`
              : 'No funding round recorded yet.'}
          </p>
        )}
      </ChartCard>

      {(s.founders ?? []).length > 0 && (
        <ChartCard
          title="Founders"
          what="The people who started the company."
          how="Bios are supplied by the startup."
        >
          <div className="grid gap-4 md:grid-cols-2">
            {s.founders.map((f: any, i: number) => (
              <div key={i} className="border-t border-rule pt-3">
                <strong>{f.name}</strong>
                {f.role && <span className="kicker ml-2 text-neutral-500">{f.role}</span>}
                {f.bio && <p className="mt-1 text-sm text-neutral-700">{f.bio}</p>}
                {f.linkedin && (
                  <a
                    href={f.linkedin}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="text-xs underline"
                  >
                    LinkedIn
                  </a>
                )}
              </div>
            ))}
          </div>
        </ChartCard>
      )}
    </div>
  )
}
