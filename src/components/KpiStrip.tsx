/**
 * KpiStrip.tsx
 * The headline numbers under a page title: a tiny uppercase label and a large tabular number in a thin
 * border.
 */
import { T } from '@/lib/chartTheme'

const TONES = [T.hot, T.c, T.text, T.a]

export function KpiStrip({
  items,
}: {
  items: { label: string; value: string | number; hint?: string }[]
}) {
  return (
    <dl className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
      {items.map((s, i) => (
        <div
          key={s.label}
          title={s.hint}
          tabIndex={s.hint ? 0 : undefined}
          className="rounded-sm border border-rule bg-paper p-4 shadow-sm transition-all hover:border-ink dark:hover:border-emerald-600"
        >
          <dt className="font-mono text-[10px] font-bold uppercase tracking-widest text-neutral-500">
            {s.label}
          </dt>
          <dd
            className="mt-2 break-words text-3xl font-bold leading-none tabular-nums md:text-4xl"
            style={{ color: TONES[i % TONES.length], fontFamily: T.mono }}
          >
            {s.value}
          </dd>
          {s.hint && (
            <p className="mt-2 truncate text-[11px] text-neutral-500 dark:text-neutral-400">
              {s.hint}
            </p>
          )}
        </div>
      ))}
    </dl>
  )
}
