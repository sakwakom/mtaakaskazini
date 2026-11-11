'use client'
/**
 * ScoringHeatmap.tsx
 * "When each team scores": a full-width heatmap of goals by quarter.
 */
import { useMemo, useState } from 'react'

export type TeamGoals = { teamName: string; goalsByInterval: number[] }

export const INTERVALS = ['1-22', '23-45', '46-67', '68+'] as const

export function intervalOf(minute: number): number {
  if (minute <= 22) return 0
  if (minute <= 45) return 1
  if (minute <= 67) return 2
  return 3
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
    <section
      className="w-full rounded-sm border border-rule bg-paper p-4 shadow-sm md:p-6"
      aria-label={title}
    >
      <header className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <h2 className="headline text-2xl leading-tight text-text md:text-3xl">{title}</h2>
        <button
          type="button"
          onClick={() => setAz((v) => !v)}
          className="rounded-sm border border-rule px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500 transition-colors hover:border-ink hover:text-text dark:hover:border-emerald-600"
        >
          Sort: {az ? 'A-Z' : 'Most goals'}
        </button>
      </header>

      {read && (
        <p className="mb-5 rounded-sm border-l-4 border-accent bg-blue-50 px-4 py-2 text-[13px] font-bold text-blue-900 dark:bg-blue-900/20 dark:text-blue-100">
          <span className="mr-2 font-mono text-[10px] uppercase tracking-widest text-accent">
            Quick read
          </span>
          {read}
        </p>
      )}

      <div
        className="mb-4 flex flex-wrap items-center gap-4 text-xs font-medium text-neutral-600 dark:text-neutral-300"
        aria-hidden="true"
      >
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-red-500"></span>
          <span>Most goals</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-yellow-400"></span>
          <span>2nd most</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-emerald-600"></span>
          <span>3rd</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-emerald-400"></span>
          <span>4th</span>
        </div>
      </div>

      <div className="w-full overflow-x-auto pb-4">
        <table className="w-full min-w-[34rem] border-collapse text-sm">
          <thead>
            <tr>
              <th
                scope="col"
                className="px-2 py-3 text-left text-[10px] font-bold uppercase tracking-widest text-neutral-500"
              >
                Team
              </th>
              {INTERVALS.map((h) => (
                <th
                  key={h}
                  scope="col"
                  className="px-2 py-3 text-center text-[10px] font-bold uppercase tracking-widest text-neutral-500"
                >
                  {h}
                </th>
              ))}
              <th
                scope="col"
                className="px-2 py-3 text-center text-[10px] font-bold uppercase tracking-widest text-neutral-500"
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
                <tr
                  key={t.teamName}
                  className="border-b border-rule last:border-0 hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition-colors"
                >
                  <th
                    scope="row"
                    className="whitespace-nowrap px-2 py-2 text-left text-[13px] font-bold text-text"
                  >
                    {t.teamName}
                  </th>
                  {values.map((v, i) => {
                    const rank = sortedUnique.indexOf(v)
                    let bgClass = ''
                    let textClass = ''

                    if (v === 0) {
                      bgClass = 'bg-transparent'
                      textClass = 'text-neutral-300 dark:text-neutral-600'
                    } else if (rank === 0) {
                      bgClass = 'bg-red-500'
                      textClass = 'text-white'
                    } else if (rank === 1) {
                      bgClass = 'bg-yellow-400'
                      textClass = 'text-yellow-950'
                    } else if (rank === 2) {
                      bgClass = 'bg-emerald-600'
                      textClass = 'text-white'
                    } else {
                      bgClass = 'bg-emerald-400'
                      textClass = 'text-emerald-950'
                    }

                    return (
                      <td key={i} className="group relative p-0.5 text-center cursor-default">
                        <span
                          className={`block rounded-sm px-2 py-1.5 text-[13px] font-semibold tabular-nums transition-transform group-hover:scale-110 ${bgClass} ${textClass}`}
                        >
                          {v}
                        </span>
                        <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded bg-neutral-900 px-2 py-1 text-xs font-medium text-white shadow-lg group-hover:block dark:bg-white dark:text-black">
                          {t.teamName}, {INTERVALS[i]} min: {v} goal{v === 1 ? '' : 's'}
                        </div>
                      </td>
                    )
                  })}
                  <td className="px-2 py-2 text-center text-[13px] font-bold tabular-nums text-text">
                    {total(t)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-6 flex flex-col gap-3">
        <h3 className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">
          Summary insights: top scoring team per interval
        </h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {summary.map((s) => (
            <div
              key={s.label}
              className="flex flex-col rounded-sm border border-rule bg-neutral-50 p-3 shadow-sm dark:border-neutral-800 dark:bg-neutral-900"
            >
              <dt className="text-[10px] font-bold uppercase tracking-wide text-neutral-500">
                {s.label} min
              </dt>
              <dd className="mt-1 text-[13px] font-bold leading-snug text-text">
                {s.teams.length ? s.teams.join(', ') : '-'}
              </dd>
              {s.teams.length > 0 && (
                <span className="mt-auto pt-2 text-[11px] font-semibold text-accent">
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
