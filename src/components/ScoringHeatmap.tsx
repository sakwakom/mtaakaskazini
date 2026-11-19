'use client'
/**
 * ScoringHeatmap.tsx
 * Pacer Dark Theme.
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

  if (!teams.length)
    return (
      <p className="font-mono text-[12px] text-white/40 uppercase">No goals with a minute yet.</p>
    )

  return (
    <section
      className="w-full border border-dotted border-white/15 bg-white/5 p-6"
      aria-label={title}
    >
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <h2 className="font-display text-[24px] uppercase leading-none text-white">{title}</h2>
        <button
          type="button"
          onClick={() => setAz((v) => !v)}
          className="border border-dotted border-white/30 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-white/60 transition-colors hover:border-white hover:text-white"
        >
          Sort: {az ? 'A-Z' : 'Most goals'}
        </button>
      </header>

      {read && (
        <div className="mb-6 border-l-2 border-[#83c68e] bg-white/5 px-4 py-3">
          <span className="mr-3 font-mono text-[10px] font-bold uppercase tracking-widest text-[#83c68e]">
            Quick read
          </span>
          <span className="text-[14px] text-white/80">{read}</span>
        </div>
      )}

      <div
        className="mb-4 flex flex-wrap items-center gap-4 font-mono text-[10px] font-bold uppercase tracking-widest text-white/40"
        aria-hidden="true"
      >
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 bg-[#83c68e]"></span>
          <span>Most goals</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 bg-[#83c68e]/60"></span>
          <span>2nd most</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 bg-[#83c68e]/30"></span>
          <span>3rd</span>
        </div>
      </div>

      <div className="w-full overflow-x-auto pb-4">
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr>
              <th
                scope="col"
                className="px-3 py-3 text-left font-mono text-[10px] uppercase tracking-widest text-white/40 border-b border-dotted border-white/15"
              >
                Team
              </th>
              {INTERVALS.map((h) => (
                <th
                  key={h}
                  scope="col"
                  className="px-3 py-3 text-center font-mono text-[10px] uppercase tracking-widest text-white/40 border-b border-dotted border-white/15"
                >
                  {h}
                </th>
              ))}
              <th
                scope="col"
                className="px-3 py-3 text-center font-mono text-[10px] uppercase tracking-widest text-[#83c68e] border-b border-dotted border-white/15"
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
                  className="border-b border-dotted border-white/10 last:border-0 hover:bg-white/5 transition-colors"
                >
                  <th
                    scope="row"
                    className="whitespace-nowrap px-3 py-3 text-left font-sans text-[14px] font-semibold text-white"
                  >
                    {t.teamName}
                  </th>
                  {values.map((v, i) => {
                    const rank = sortedUnique.indexOf(v)
                    let bgClass = ''
                    let textClass = ''

                    if (v === 0) {
                      bgClass = 'bg-transparent'
                      textClass = 'text-white/20'
                    } else if (rank === 0) {
                      bgClass = 'bg-[#83c68e]'
                      textClass = 'text-[#101a14]'
                    } else if (rank === 1) {
                      bgClass = 'bg-[#83c68e]/60'
                      textClass = 'text-white'
                    } else if (rank === 2) {
                      bgClass = 'bg-[#83c68e]/30'
                      textClass = 'text-white'
                    } else {
                      bgClass = 'bg-[#83c68e]/10'
                      textClass = 'text-white/60'
                    }

                    return (
                      <td key={i} className="group relative p-1 text-center cursor-default">
                        <span
                          className={`block px-2 py-2 font-mono text-[12px] font-bold tabular-nums transition-transform group-hover:scale-105 ${bgClass} ${textClass}`}
                        >
                          {v}
                        </span>
                        <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1 hidden -translate-x-1/2 whitespace-nowrap border border-dotted border-white/30 bg-[#101a14] px-3 py-1.5 text-[11px] font-mono text-white shadow-2xl group-hover:block">
                          {t.teamName}, {INTERVALS[i]} min: {v} goal{v === 1 ? '' : 's'}
                        </div>
                      </td>
                    )
                  })}
                  <td className="px-3 py-3 text-center font-mono text-[13px] font-bold tabular-nums text-white">
                    {total(t)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-8 flex flex-col gap-4">
        <h3 className="font-mono text-[10px] font-bold uppercase tracking-widest text-white/40">
          Summary insights: top scoring team per interval
        </h3>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {summary.map((s) => (
            <div
              key={s.label}
              className="flex flex-col border border-dotted border-white/15 bg-white/5 p-4"
            >
              <dt className="font-mono text-[10px] font-bold uppercase tracking-widest text-white/40">
                {s.label} min
              </dt>
              <dd className="mt-2 font-sans text-[13px] font-semibold leading-snug text-white">
                {s.teams.length ? s.teams.join(', ') : '-'}
              </dd>
              {s.teams.length > 0 && (
                <span className="mt-auto pt-3 font-mono text-[11px] font-bold text-[#83c68e]">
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
