/**
 * CohortGrid.tsx
 * Cohort retention matrix: one row per cohort (for example the season coaches were appointed), one
 * column per milestone, each cell the percentage still going, shaded by size, with the counts
 * beside it ("67% (4 of 6)"). A dash means nobody in that cohort is old enough to be measured yet.
 * Server component.
 */
import { T } from '@/lib/chartTheme'

export type Cell = { pct: number | null; kept: number; of: number }

export function CohortGrid({
  rows,
  cols,
  cells,
  corner = 'Cohort',
}: {
  rows: string[]
  cols: string[]
  cells: Cell[][]
  corner?: string
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] border-separate border-spacing-1 text-sm">
        <thead>
          <tr>
            <th
              className="p-1 text-left text-[10px] uppercase"
              style={{ color: T.text3, fontFamily: T.mono }}
            >
              {corner}
            </th>
            {cols.map((c) => (
              <th
                key={c}
                className="p-1 text-center text-[10px] uppercase"
                style={{ color: T.text3, fontFamily: T.mono }}
              >
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r}>
              <th className="p-1 text-left font-bold">{r}</th>
              {cells[i].map((c, j) => (
                <td
                  key={j}
                  title={c.pct === null ? 'Not old enough to measure yet' : `${c.kept} of ${c.of}`}
                  className="rounded-[3px] p-2 text-center tabular-nums"
                  style={{
                    background:
                      c.pct === null
                        ? T.track
                        : `color-mix(in srgb, ${T.a} ${Math.round(15 + (c.pct / 100) * 70)}%, ${T.track})`,
                    color: T.text,
                    fontFamily: T.mono,
                  }}
                >
                  {c.pct === null ? '-' : `${c.pct}%`}
                  {c.pct !== null && (
                    <span className="block text-[10px] opacity-70">
                      {c.kept} of {c.of}
                    </span>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
