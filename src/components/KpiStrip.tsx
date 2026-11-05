/**
 * KpiStrip.tsx
 * The headline numbers under a page title, drawn as the dashboard's stat cards: a tiny uppercase
 * Space Mono label and a large tabular Space Mono number in its own accent colour, inside a thin
 * 1px border. Server component.
 */
import { T } from '@/lib/chartTheme'

const TONES = [T.hot, T.c, T.text, T.a]

export function KpiStrip({ items }: { items: { label: string; value: string | number }[] }) {
  return (
    <dl className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map((s, i) => (
        <div
          key={s.label}
          className="rounded-md border p-3"
          style={{ background: T.field, borderColor: T.border }}
        >
          <dt
            className="text-[10px] font-semibold uppercase tracking-[0.08em]"
            style={{ color: T.text3, fontFamily: T.mono }}
          >
            {s.label}
          </dt>
          <dd
            className="mt-1 break-words text-2xl font-bold leading-none tabular-nums md:text-3xl"
            style={{ color: TONES[i % TONES.length], fontFamily: T.mono }}
          >
            {s.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}
