/**
 * BarList.tsx
 * A titled ranking chart (label, bar, value, optional note).
 */
import { BarChart, type Bar } from '@/components/BarChart'

export type { Bar }

export function BarList({ title, rows, unit = '' }: { title: string; rows: Bar[]; unit?: string }) {
  return (
    <section className="mb-6 rounded-sm border border-rule bg-paper p-4 shadow-sm md:p-6">
      <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-widest text-neutral-500">
        Ranking
      </p>
      <h3 className="headline mb-4 text-2xl leading-tight text-text">{title}</h3>
      {rows.length === 0 ? (
        <p className="py-2 text-sm text-neutral-500">No data for these filters.</p>
      ) : (
        <BarChart name={title} rows={rows} unit={unit} max={12} />
      )}
    </section>
  )
}
