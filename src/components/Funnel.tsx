/**
 * Funnel.tsx
 * Conversion funnel with drop-off. Each stage is a centred bar whose width follows its value; between
 * stages the drop from the one above is shown. Works for counts and for percentages (unit "%").
 * Server component.
 */
import { T, fmt } from '@/lib/chartTheme'

export type Stage = { label: string; value: number; note?: string }

export function Funnel({ stages, unit = '' }: { stages: Stage[]; unit?: string }) {
  const max = Math.max(1, ...stages.map((s) => s.value))
  return (
    <ol className="space-y-1" aria-label="Funnel">
      {stages.map((s, i) => {
        const prev = i > 0 ? stages[i - 1].value : null
        const drop = prev && prev > 0 ? Math.round((1 - s.value / prev) * 100) : null
        return (
          <li key={s.label}>
            {drop !== null && (
              <p
                className="py-0.5 text-center text-[11px]"
                style={{ color: drop > 0 ? T.bad : T.text3, fontFamily: T.mono }}
              >
                {drop > 0 ? `\u2193 ${drop}% drop-off` : '\u2193 no drop-off'}
              </p>
            )}
            <div
              className="mx-auto flex items-center justify-between gap-3 rounded-sm px-3 py-2 text-sm"
              style={{
                width: `${Math.max(28, (s.value / max) * 100)}%`,
                background: T.a,
                color: T.inverse,
              }}
            >
              <strong className="truncate">{s.label}</strong>
              <span className="tabular-nums" style={{ fontFamily: T.mono }}>
                {fmt(s.value)}
                {unit}
              </span>
            </div>
            {s.note && (
              <p className="text-center text-[11px]" style={{ color: T.text3 }}>
                {s.note}
              </p>
            )}
          </li>
        )
      })}
    </ol>
  )
}
