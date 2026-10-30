/**
 * ChartCard.tsx
 * The one layout every analysis chart uses, so basic users can read any of them the same way: a
 * title, "What this shows", "How to read it", a one-line "Quick read" that states the answer in a
 * sentence, then the bars (a plain list: label, a bar and the number, with an optional note under
 * the row). A table or other content can go inside as children. Pass `rows` for the bars; leave it
 * out for a table-only card. Highlighted rows (hot) are drawn dark. Server component: no scripts.
 * The bars are drawn with plain markup, never as an image, so screen readers get the numbers.
 */
import type { ReactNode } from 'react'

export type Bar = { label: string; value: number; note?: string; hot?: boolean }

const fmt = (v: number) =>
  Number.isInteger(v)
    ? v.toLocaleString('en-US')
    : v.toLocaleString('en-US', { maximumFractionDigits: 1 })

export function ChartCard({
  id,
  title,
  what,
  how,
  quick,
  rows,
  unit = '',
  max = 15,
  empty = 'Not enough data yet to draw this.',
  children,
}: {
  id?: string
  title: string
  what: string
  how: string
  quick?: string
  rows?: Bar[]
  unit?: string
  max?: number
  empty?: string
  children?: ReactNode
}) {
  const shown = rows ? rows.slice(0, max) : []
  const top = shown.reduce((m, r) => Math.max(m, r.value), 0)
  return (
    <section id={id} className="mb-10 border-t-4 border-ink pt-4">
      <h2 className="headline mb-2 text-2xl md:text-3xl">{title}</h2>
      <p className="mb-1 text-sm text-neutral-700">
        <strong>What this shows:</strong> {what}
      </p>
      <p className="mb-3 text-sm text-neutral-700">
        <strong>How to read it:</strong> {how}
      </p>
      {quick && (
        <p className="mb-4 border-l-4 border-accent pl-3 font-bold">
          <span className="kicker mr-2 font-normal text-neutral-500">Quick read</span>
          {quick}
        </p>
      )}
      {rows &&
        (rows.length === 0 ? (
          <p className="kicker text-neutral-500">{empty}</p>
        ) : (
          <>
            <ol className="mb-3 space-y-2">
              {shown.map((r, i) => (
                <li
                  key={`${r.label}-${i}`}
                  className="grid grid-cols-[minmax(6rem,13rem)_1fr_auto] items-center gap-3"
                >
                  <span
                    className={`truncate text-sm font-bold ${r.hot ? 'underline' : ''}`}
                    title={r.label}
                  >
                    {r.label}
                  </span>
                  <span
                    aria-hidden="true"
                    className="h-4 w-full rounded-sm bg-neutral-100 dark:bg-neutral-800"
                  >
                    <span
                      className={`block h-4 rounded-sm ${r.hot ? 'bg-ink' : 'bg-accent'}`}
                      style={{ width: `${top > 0 ? Math.max(2, (r.value / top) * 100) : 0}%` }}
                    />
                  </span>
                  <span className="text-sm tabular-nums">
                    {fmt(r.value)}
                    {unit}
                  </span>
                  {r.note && (
                    <span className="col-span-3 -mt-1 text-xs text-neutral-500">{r.note}</span>
                  )}
                </li>
              ))}
            </ol>
            {rows.length > max && (
              <p className="kicker text-neutral-500">
                Showing the top {max} of {rows.length}.
              </p>
            )}
          </>
        ))}
      {children}
    </section>
  )
}
