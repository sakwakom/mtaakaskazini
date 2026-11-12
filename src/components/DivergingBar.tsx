/**
 * DivergingBar.tsx
 * Center-zero bar chart for positive/negative values (PPG impact).
 */
export function DivergingBar({
  rows,
}: {
  rows: { name: string; diff: number; ppgW: number; ppgWO: number }[]
}) {
  const max = Math.max(...rows.map((r) => Math.abs(r.diff)), 1)
  return (
    <div className="space-y-2 mt-4">
      {rows.map((r, i) => (
        <div key={i} className="flex items-center gap-2 text-sm">
          <span className="w-32 truncate font-bold text-right text-text">{r.name}</span>
          <div className="flex-1 flex items-center justify-center relative h-5">
            <div className="absolute left-1/2 w-px h-full bg-neutral-300 dark:bg-neutral-700" />
            {r.diff > 0 ? (
              <div
                className="absolute left-1/2 h-4 rounded-r-sm bg-emerald-500"
                style={{ width: `${(r.diff / max) * 50}%` }}
              />
            ) : (
              <div
                className="absolute right-1/2 h-4 rounded-l-sm bg-red-500"
                style={{ width: `${(Math.abs(r.diff) / max) * 50}%` }}
              />
            )}
          </div>
          <span
            className={`w-12 font-mono font-bold tabular-nums text-xs ${r.diff > 0 ? 'text-emerald-600' : 'text-red-600'}`}
          >
            {r.diff > 0 ? '+' : ''}
            {r.diff.toFixed(2)}
          </span>
        </div>
      ))}
    </div>
  )
}
