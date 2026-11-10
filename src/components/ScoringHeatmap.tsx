'use client'
/**
 * ScoringHeatmap.tsx
 * "When each team scores": a full-width heatmap of goals by 15-minute interval. Rows are teams sorted
 * by total goals (highest first, toggle to A-Z), columns are 0-15, 16-30, 31-45+, 46-60, 61-75 and
 * 76-90+. Each cell shows its goal count and is shaded dynamically: the highest scoring interval is red,
 * the second highest is yellow, and the rest are shades of green.
 */
import { useMemo, useState } from 'react'

export type TeamGoals = { teamName: string; goalsByInterval: number[] }

export const INTERVALS = ['0-15', '16-30', '31-45+', '46-60', '61-75', '76-90+'] as const

/** Index of the interval a goal minute falls in. Stoppage time joins the half it belongs to. */
export function intervalOf(minute: number): number {
  if (minute <= 15) return 0
  if (minute <= 30) return 1
  if (minute <= 45) return 2
  if (minute <= 60) return 3
  if (minute <= 75) return 4
  return 5
}

const total = (t: TeamGoals) => t.goalsByInterval.reduce((a, b) => a + b, 0)

export function summarize(teams: TeamGoals[]) {
  return INTERVALS.map((label, i) => {
    const best = Math.max(0, ...teams.map((t) => t.goalsByInterval[i] ?? 0))
    return {
      label,
      best,
      teams:
        best > 0
          ? teams.filter((t) => (t.goalsByInterval[i] ?? 0) === best).map((t) => t.teamName || '')
          : [],
    }
  })
}

export function quickRead(teams: TeamGoals[]): string | null {
  let pick: { team: string; i: number; n: number; all: number } | null = null
  for (const t of teams) {
    const all = total(t)
    if (all < 3) continue
    const n = Math.max(...t.goalsByInterval)
    if (!pick || n / all > pick.n / pick.all || (n / all === pick.n / pick.all && all > pick.all))
      pick = { team: t.teamName || '', i: t.goalsByInterval.indexOf(n), n, all }
  }
  return pick
    ? `${pick.team} scores most in ${INTERVALS[pick.i]} min: ${pick.n} of ${pick.all}`
    : null
}

export function ScoringHeatmap({
  teams,
  title = 'When each team scores',
}: {
  teams: TeamGoals[]
  title?: string
}) {
  const [az, setAz] = useState(false)
  const rows = useMemo(
    () =>
      [...teams].sort((a, b) => {
        const nameA = a.teamName || ''
        const nameB = b.teamName || ''
        return az ? nameA.localeCompare(nameB) : total(b) - total(a) || nameA.localeCompare(nameB)
      }),
    [teams, az],
  )
  const read = useMemo(() => quickRead(teams), [teams])
  const summary = useMemo(() => summarize(teams), [teams])

  if (!teams.length) return <p className="text-sm text-neutral-500">No goals with a minute yet.</p>

  return (
    <section className="heatmap-card w-full p-4" aria-label={title}>
      <header className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-xl font-bold text-black dark:text-emerald-50">{title}</h2>
        <button
          type="button"
          onClick={() => setAz((v) => !v)}
          className="rounded border border-neutral-300 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-black hover:bg-neutral-100 dark:border-emerald-700 dark:text-emerald-100 dark:hover:bg-emerald-900/50"
        >
          Sort: {az ? 'A-Z' : 'Most goals'}
        </button>
      </header>

      {read && (
        <p className="mb-4 rounded border border-emerald-200/60 bg-emerald-50 px-3 py-2 text-sm font-semibold text-[#0f1713] dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-100">
          <span className="mr-2 text-[10px] uppercase tracking-widest text-[#1a7f2e] dark:text-emerald-300">
            Quick read
          </span>
          {read}
        </p>
      )}

      <div
        className="mb-4 flex flex-wrap items-center gap-4 text-xs font-medium text-black dark:text-emerald-100"
        aria-hidden="true"
      >
        <div className="flex items-center gap-1">
          <span className="h-3 w-3 rounded bg-red-500"></span>
          <span>Most goals</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="h-3 w-3 rounded bg-yellow-400"></span>
          <span>2nd most</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="h-3 w-3 rounded bg-emerald-600"></span>
          <span>3rd</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="h-3 w-3 rounded bg-emerald-400"></span>
          <span>4th</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="h-3 w-3 rounded bg-emerald-200"></span>
          <span>5th+</span>
        </div>
      </div>

      <div className="w-full overflow-x-auto pb-16">
        <table className="w-full min-w-[34rem] border-collapse text-sm">
          <thead>
            <tr>
              <th
                scope="col"
                className="px-2 py-3 text-left text-xs font-bold uppercase tracking-wide text-black dark:text-emerald-200/70"
              >
                Team
              </th>
              {INTERVALS.map((h) => (
                <th
                  key={h}
                  scope="col"
                  className="px-2 py-3 text-center text-xs font-bold uppercase tracking-wide text-black dark:text-emerald-200/70"
                >
                  {h}
                </th>
              ))}
              <th
                scope="col"
                className="px-2 py-3 text-center text-xs font-bold uppercase tracking-wide text-black dark:text-emerald-200/70"
              >
                Total
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => {
              const values = t.goalsByInterval
              const sortedUnique = [...new Set(values)].filter((v) => v > 0).sort((a, b) => b - a)

              return (
                <tr key={t.teamName}>
                  <th
                    scope="row"
                    className="whitespace-nowrap px-2 py-2 text-left font-semibold text-black dark:text-emerald-50"
                  >
                    {t.teamName}
                  </th>
                  {values.map((v, i) => {
                    const rank = sortedUnique.indexOf(v)
                    let bgClass = ''
                    let textClass = ''

                    if (v === 0) {
                      bgClass = 'bg-transparent'
                      textClass = 'text-neutral-300 dark:text-emerald-100/20'
                    } else if (rank === 0) {
                      bgClass = 'bg-red-500'
                      textClass = 'text-white'
                    } else if (rank === 1) {
                      bgClass = 'bg-yellow-400'
                      textClass = 'text-yellow-950'
                    } else if (rank === 2) {
                      bgClass = 'bg-emerald-600'
                      textClass = 'text-white'
                    } else if (rank === 3) {
                      bgClass = 'bg-emerald-400'
                      textClass = 'text-emerald-950'
                    } else {
                      bgClass = 'bg-emerald-200'
                      textClass = 'text-emerald-900'
                    }

                    return (
                      <td key={i} className="group relative p-0.5 text-center cursor-default">
                        <span
                          className={`block rounded px-2 py-1.5 font-semibold tabular-nums transition-transform group-hover:scale-110 ${bgClass} ${textClass}`}
                        >
                          {v}
                        </span>
                        {/* Custom instant tooltip */}
                        <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded bg-neutral-900 px-2 py-1 text-xs font-medium text-white shadow-lg group-hover:block dark:bg-white dark:text-black">
                          {t.teamName}, {INTERVALS[i]} min: {v} goal{v === 1 ? '' : 's'}
                        </div>
                      </td>
                    )
                  })}
                  <td className="px-2 py-2 text-center font-bold tabular-nums text-black dark:text-emerald-50">
                    {total(t)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* UPDATED: Summary insights with exact hex colors */}
      <div className="mt-6 flex flex-col gap-3">
        <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#4a5f50] dark:text-emerald-300">
          Summary insights: top scoring team per interval
        </h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {summary.map((s) => (
            <div
              key={s.label}
              className="flex flex-col rounded-lg border border-neutral-200 bg-[#eff6f1] p-3 shadow-sm dark:border-emerald-800/50 dark:bg-emerald-950/20"
            >
              {/* Interval Label (e.g. 0-15) */}
              <dt className="text-[10px] font-bold uppercase tracking-wide text-[#1a7f2e] dark:text-emerald-400">
                {s.label}
              </dt>

              {/* Team Names */}
              <dd className="mt-1 text-sm font-bold leading-snug text-[#0f1713] dark:text-emerald-50">
                {s.teams.length ? s.teams.join(', ') : '-'}
              </dd>

              {/* Goals Count */}
              {s.teams.length > 0 && (
                <span className="mt-auto pt-2 text-[11px] font-semibold text-[#1a7f2e] dark:text-emerald-500">
                  {s.best} goal{s.best === 1 ? '' : 's'}
                  {s.teams.length > 1 ? ' (tied)' : ''}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
