/**
 * BarList.tsx
 * A titled list of horizontal bars (label, bar, value, optional note). Bars are scaled to the
 * largest value. Used by the gate analysis page; works in dark and light mode and on phones.
 */
export type Bar = { label: string; value: number; note?: string }

export function BarList({ title, rows, unit = '' }: { title: string; rows: Bar[]; unit?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <section className="mb-8">
      <h3 className="kicker mb-2 border-b border-ink pb-1">{title}</h3>
      {rows.length === 0 ? (
        <p className="kicker text-neutral-500">No data for these filters.</p>
      ) : (
        rows.map((r) => (
          <div key={r.label} className="mb-2">
            <div className="flex justify-between gap-3 text-sm">
              <span className="truncate">
                {r.label}
                {r.note && <span className="kicker ml-2 text-neutral-500">{r.note}</span>}
              </span>
              <strong className="whitespace-nowrap">
                {r.value.toLocaleString('en-US')}
                {unit}
              </strong>
            </div>
            <div className="h-3 bg-neutral-100">
              <div className="h-3 bg-accent" style={{ width: `${(r.value / max) * 100}%` }} />
            </div>
          </div>
        ))
      )}
    </section>
  )
}
