import { pageMeta } from '@/lib/seo'
/**
 * quiz/page.tsx
 * The Quiz hub at /quiz: a notice that quizzes can be generated on any topic, continuous series,
 * then the pool of open public quizzes with filters by theme, topic and source and a name search.
 * ?category=sports | tech | our-stories shows only that section's quizzes.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { getPayloadClient } from '@/lib/articles'
import { QuizNav, QuizNotice } from '@/components/QuizNav'
import { ShareBar } from '@/components/ShareBar'
import { SECTIONS, isSectionKey } from '@/lib/sections'
import { scope as sectionScope } from '@/lib/sectionData'

export const metadata = pageMeta({
  title: 'Quizzes',
  description: 'Play quizzes on sports, tech and more, or generate your own.',
  path: '/quiz',
})

export const dynamic = 'force-dynamic'
const SOURCE: Record<string, string> = {
  manual: 'Quizzes created by users',
  api: 'Try past quizzes',
  'web-topic': 'From web topic',
  'ai-articles': 'From our stories',
  'ai-data': 'From our site data',
  bank: 'From the question bank',
}
const PAGE = 24

type SP = {
  topic?: string
  source?: string
  theme?: string
  q?: string
  page?: string
  msg?: string
  category?: string
}

export default async function QuizHub({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const payload = await getPayloadClient()
  const [res, ser, themes] = await Promise.all([
    payload.find({
      collection: 'quizzes',
      where: { and: [{ status: { equals: 'live' } }, { visibility: { equals: 'public' } }] },
      sort: '-createdAt',
      limit: 300,
      depth: 1,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'quiz-series',
      where: { ended: { not_equals: true } },
      sort: '-createdAt',
      limit: 12,
      depth: 0,
    }),
    payload.find({
      collection: 'quiz-themes',
      where: { active: { not_equals: false } },
      sort: 'order',
      limit: 50,
      depth: 0,
    }),
  ])
  const all = res.docs as any[]

  // optional section filter: ?category=sports | tech | our-stories
  const sec = isSectionKey(sp.category) ? SECTIONS[sp.category] : null
  const scope = sec ? await sectionScope(sec.root) : null
  const scopeTitles = scope ? [...scope.titles, ...sec!.aliases].map((t) => t.toLowerCase()) : []
  const inScope = (x: any) => {
    if (!scope) return true
    const cid = typeof x.category === 'object' && x.category ? x.category.id : x.category
    return (
      (cid != null && scope.ids.includes(cid)) ||
      scopeTitles.includes(String(x.topic ?? '').toLowerCase())
    )
  }
  const pool = all.filter(inScope)

  const topics = [...new Set(pool.map((x) => x.topic).filter(Boolean))].sort() as string[]
  const q = (sp.q ?? '').trim().toLowerCase()
  const list = pool.filter(
    (x) =>
      (!sp.topic || x.topic === sp.topic) &&
      (!sp.source || x.source === sp.source) &&
      (!sp.theme || x.theme?.slug === sp.theme) &&
      (!q || x.title.toLowerCase().includes(q)),
  )
  const page = Math.max(1, Number(sp.page) || 1)
  const shown = list.slice((page - 1) * PAGE, page * PAGE)

  const href = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams()
    Object.entries({
      category: sp.category,
      topic: sp.topic,
      source: sp.source,
      theme: sp.theme,
      q: sp.q,
      ...p,
    }).forEach(([k, v]) => v && u.set(k, v))
    return `/quiz?${u}`
  }
  const chip = (on: boolean) =>
    `kicker whitespace-nowrap border border-ink px-3 py-2 ${on ? 'bg-ink text-white' : 'hover:bg-neutral-100'}`

  return (
    <div className="py-10">
      <p className="kicker">{sec ? sec.title : 'Play'}</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-5xl md:text-6xl">
        {sec ? `${sec.title} quizzes` : 'Quizzes'}
      </h1>
      <QuizNav />
      <QuizNotice msg={sp.msg} />
      {sec && (
        <p className="kicker mb-4">
          <Link href="/quiz" className="underline">
            Show all quizzes
          </Link>{' '}
          ·{' '}
          <Link href={sec.base} className="underline">
            Back to {sec.title.toLowerCase()}
          </Link>
        </p>
      )}
      <p className="mb-4 border-l-4 border-accent bg-neutral-50 p-3 text-sm">
        Want a quiz on a topic?{' '}
        <Link href="/quiz/create" className="underline">
          Generate one
        </Link>{' '}
        manually, from our site data, from our stories, from a live web topic search, or from the
        question bank. Play solo for the{' '}
        <Link href="/quiz/leaderboard" className="underline">
          sitewide leaderboard
        </Link>{' '}
        or join{' '}
        <Link href="/quiz/tournaments" className="underline">
          leagues, short tournaments &amp; live 1v1
        </Link>
        .
      </p>
      <ShareBar
        path={sec && sp.category ? `/quiz?category=${encodeURIComponent(sp.category)}` : '/quiz'}
        title={sec ? `${sec.title} quizzes on Kaskazini Intel` : 'Kaskazini Intel Quizzes'}
      />

      {!sec && ser.docs.length > 0 && (
        <section className="mb-8">
          <h2 className="kicker mb-3 inline-block bg-ink px-2 py-1 text-white">
            Continuous quizzes
          </h2>
          <div className="grid gap-3 md:grid-cols-3">
            {(ser.docs as any[]).map((s) => (
              <Link
                key={s.id}
                href={`/quiz/series/${s.slug}`}
                className="border border-ink p-4 hover:bg-neutral-100"
              >
                <p className="headline text-2xl">{s.title}</p>
                <p className="kicker text-neutral-500">
                  Daily, weekly, monthly and overall rankings
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <form className="mb-3 flex gap-2">
        {Object.entries({
          category: sp.category,
          theme: sp.theme,
          topic: sp.topic,
          source: sp.source,
        }).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />)}
        <input
          name="q"
          defaultValue={sp.q}
          placeholder="Search quizzes"
          className="min-w-0 flex-1 border border-ink p-2"
        />
        <button className="kicker bg-ink px-4 text-white">Search</button>
      </form>

      {themes.docs.length > 0 && (
        <div className="mb-2 flex gap-2 overflow-x-auto pb-1">
          <Link href={href({ theme: undefined, page: undefined })} className={chip(!sp.theme)}>
            All themes
          </Link>
          {(themes.docs as any[]).map((t) => (
            <Link
              key={t.id}
              href={href({ theme: t.slug, page: undefined })}
              className={chip(sp.theme === t.slug)}
            >
              {t.title}
            </Link>
          ))}
        </div>
      )}
      <div className="mb-2 flex gap-2 overflow-x-auto pb-1">
        <Link href={href({ topic: undefined, page: undefined })} className={chip(!sp.topic)}>
          All topics
        </Link>
        {topics.map((t) => (
          <Link key={t} href={href({ topic: t, page: undefined })} className={chip(sp.topic === t)}>
            {t}
          </Link>
        ))}
      </div>
      <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
        <Link href={href({ source: undefined, page: undefined })} className={chip(!sp.source)}>
          All our quizzes
        </Link>
        {Object.entries(SOURCE).map(([k, l]) => (
          <Link
            key={k}
            href={href({ source: k, page: undefined })}
            className={chip(sp.source === k)}
          >
            {l}
          </Link>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="kicker">No quizzes match. Be the first to create one.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {shown.map((x) => (
            <Link
              key={x.id}
              href={`/quiz/${x.slug}`}
              className="border border-rule p-4 hover:border-ink"
            >
              <p className="kicker text-neutral-500">
                {x.topic} · {SOURCE[x.source]}
                {x.theme?.title ? ` · ${x.theme.title}` : ''}
              </p>
              <p className="headline text-2xl">{x.title}</p>
              <p className="kicker mt-2 text-neutral-500">
                {(x.questions ?? []).length} questions
                {x.timerEnabled ? ` · ${x.secondsPerQuestion}s each` : ''}
                {typeof x.organisation === 'object' && x.organisation
                  ? ` · ${x.organisation.name}`
                  : ''}
                {(x.prizes ?? []).length ? ' · Prizes' : ''}
              </p>
            </Link>
          ))}
        </div>
      )}
      <div className="mt-6 flex gap-2">
        {page > 1 && (
          <Link href={href({ page: String(page - 1) })} className={chip(false)}>
            Previous
          </Link>
        )}
        {list.length > page * PAGE && (
          <Link href={href({ page: String(page + 1) })} className={chip(false)}>
            Next
          </Link>
        )}
      </div>
    </div>
  )
}

