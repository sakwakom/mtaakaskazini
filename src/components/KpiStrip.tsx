/**
 * KpiStrip.tsx
 * Pacer Dark Theme.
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
          className="border border-dotted border-white/15 bg-white/5 p-5 transition-all hover:border-white/30"
        >
          <dt className="font-mono text-[10px] font-bold uppercase tracking-widest text-white/40">
            {s.label}
          </dt>
          <dd
            className="mt-2 break-words font-mono text-[28px] font-bold leading-none tabular-nums text-white"
            style={{ color: TONES[i % TONES.length], fontFamily: T.mono }}
          >
            {s.value}
          </dd>
          {s.hint && (
            <p className="mt-3 truncate font-mono text-[10px] text-white/30 uppercase tracking-widest">
              {s.hint}
            </p>
          )}
        </div>
      ))}
    </dl>
  )
}
