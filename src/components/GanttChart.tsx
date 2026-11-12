/**
 * GanttChart.tsx
 * Horizontal bar timeline for injuries.
 */
export function GanttChart({ rows }: { rows: { name: string; type: string; days: number }[] }) {
  const maxDays = Math.max(...rows.map((r) => r.days), 30)
  return (
    <div className="space-y-2 mt-4">
      {rows.map((r, i) => (
        <div key={i} className="flex items-center gap-3 text-sm">
          <span className="w-32 truncate font-bold text-text">{r.name}</span>
          <span className="w-24 truncate text-xs text-neutral-500">{r.type}</span>
          <div className="flex-1 h-4 rounded-sm bg-neutral-100 dark:bg-neutral-800">
            <div
              className="h-4 rounded-sm bg-[#0a7cff]"
              style={{ width: `${(r.days / maxDays) * 100}%` }}
            />
          </div>
          <span className="w-8 text-right font-mono text-xs font-bold text-text tabular-nums">
            {r.days}d
          </span>
        </div>
      ))}
    </div>
  )
}
