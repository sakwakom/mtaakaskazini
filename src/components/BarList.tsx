/**
 * BarList.tsx
 * A titled ranking chart (label, bar, value, optional note). It is a thin wrapper around the
 * interactive BarChart, so every page that imports BarList gets the same hover details, sort
 * buttons, animated bars and light and dark colours with no change to the page. Shows the top 12
 * with a "Show all" button. Props are unchanged: title, rows, unit.
 */
import { BarChart, type Bar } from '@/components/BarChart'
import { T } from '@/lib/chartTheme'

export type { Bar }

export function BarList({ title, rows, unit = '' }: { title: string; rows: Bar[]; unit?: string }) {
  return (
    <section
      className="mb-8 rounded-md border p-4"
      style={{ background: T.field, borderColor: T.border, color: T.text }}
    >
      <p
        className="mb-1 text-[10px] font-semibold uppercase tracking-[0.08em]"
        style={{ color: T.text3, fontFamily: T.mono }}
      >
        Ranking
      </p>
      <h3 className="headline mb-3 text-xl leading-tight">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-sm" style={{ color: T.text3 }}>
          No data for these filters.
        </p>
      ) : (
        <BarChart name={title} rows={rows} unit={unit} max={12} />
      )}
    </section>
  )
}
