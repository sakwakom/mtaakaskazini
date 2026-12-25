/**
 * RankBadge.tsx
 * Editorial rank badge (Kurutu -> Stude -> Master -> Otero), progress bar to the next tier,
 * and persistent badge grid displayed on player profiles and leaderboards.
 */
import { RANK_META, normalizeRank, type QuizRankKey } from '@/lib/quizProgression'

const RANK_STYLE: Record<QuizRankKey, string> = {
  kurutu: 'border-neutral-400 text-neutral-700 bg-neutral-100',
  stude: 'border-sky-700 text-sky-900 bg-sky-50',
  master: 'border-amber-700 text-amber-950 bg-amber-50',
  otero: 'border-ink text-white bg-ink',
}

export function RankBadge({ rank }: { rank?: string | null }) {
  const key = normalizeRank(rank)
  const meta = RANK_META[key]
  return (
    <span
      title={meta.tagline}
      className={`inline-block border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider leading-none ${RANK_STYLE[key]}`}
    >
      {meta.label}
    </span>
  )
}

export function RankProgressCard({
  rank,
  nextLabel,
  pct,
  missing,
}: {
  rank: QuizRankKey
  nextLabel: string | null
  pct: number
  missing: string[]
}) {
  const meta = RANK_META[rank]
  return (
    <div className="border border-ink p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <RankBadge rank={rank} />
          <span className="kicker text-neutral-600">{meta.tagline}</span>
        </div>
        <span className="kicker font-bold tabular-nums">{nextLabel ? `${pct}% to ${nextLabel}` : 'Top rank achieved'}</span>
      </div>
      <div className="mt-3 h-2 w-full bg-neutral-200" aria-label={`Rank progress ${pct}%`}>
        <div className="h-2 bg-accent transition-all" style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
      </div>
      {missing.length > 0 && (
        <p className="mt-2 text-xs text-neutral-600">Next milestone: {missing.join(' · ')}</p>
      )}
    </div>
  )
}

export function BadgesGrid({
  badges,
}: {
  badges: { code: string; label: string; description?: string | null; awardedAt?: string | null }[]
}) {
  if (!badges.length) {
    return <p className="kicker text-neutral-500">No badges earned yet. Play a quiz to unlock your first.</p>
  }
  return (
    <ul className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
      {badges.map((b) => (
        <li key={b.code} className="border border-rule bg-neutral-50 p-3">
          <p className="kicker font-bold text-ink">{b.label}</p>
          {b.description && <p className="mt-1 text-xs text-neutral-600">{b.description}</p>}
          {b.awardedAt && (
            <p className="mt-2 text-[10px] uppercase tracking-wide text-neutral-500">
              Earned {new Date(b.awardedAt).toLocaleDateString('en-GB')}
            </p>
          )}
        </li>
      ))}
    </ul>
  )
}
