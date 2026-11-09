/**
 * RoleGrid.tsx
 * Player by match grid: dark green for a start, light green for the bench, empty for not in the sheet.
 * Each cell has a hover text (player, match number, date, opponent, role). Server component.
 */
import { T } from '@/lib/chartTheme'

export type GridRow = { label: string; roles: ('S' | 'B' | '-')[]; note?: string }
export type GridCol = { n: number; text: string }
const NAME = { S: 'started', B: 'on the bench', '-': 'not in the squad sheet' } as const

export function RoleGrid({ rows, cols }: { rows: GridRow[]; cols: GridCol[] }) {
  return (
    <div className="overflow-x-auto">
      <table
        className="border-separate border-spacing-[2px] text-xs"
        aria-label="Line-up roles by match"
      >
        <thead>
          <tr>
            <th className="sticky left-0 min-w-[9rem] bg-[var(--ki-surface-field)] p-1 text-left">
              Player
            </th>
            {cols.map((c) => (
              <th
                key={c.n}
                title={c.text}
                className="min-w-[1.5rem] p-1 text-center font-normal"
                style={{ color: T.text3, fontFamily: T.mono }}
              >
                {c.n}
              </th>
            ))}
            <th className="p-1 text-right">Starts</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <th className="sticky left-0 bg-[var(--ki-surface-field)] p-1 text-left font-bold">
                {r.label}
              </th>
              {r.roles.map((x, i) => (
                <td
                  key={i}
                  title={`${r.label}, match ${cols[i].n} (${cols[i].text}): ${NAME[x]}`}
                  className="h-5 w-6 rounded-[3px]"
                  style={{
                    background:
                      x === 'S'
                        ? T.hot
                        : x === 'B'
                          ? `color-mix(in srgb, ${T.hot} 35%, ${T.track})`
                          : T.track,
                  }}
                />
              ))}
              <td className="p-1 text-right tabular-nums" style={{ fontFamily: T.mono }}>
                {r.note}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 flex flex-wrap gap-4 text-xs" style={{ color: T.text2 }}>
        <span>
          <span
            aria-hidden="true"
            className="mr-1 inline-block h-3 w-3 rounded-[3px]"
            style={{ background: T.hot }}
          />
          started
        </span>
        <span>
          <span
            aria-hidden="true"
            className="mr-1 inline-block h-3 w-3 rounded-[3px]"
            style={{ background: `color-mix(in srgb, ${T.hot} 35%, ${T.track})` }}
          />
          bench
        </span>
        <span>
          <span
            aria-hidden="true"
            className="mr-1 inline-block h-3 w-3 rounded-[3px]"
            style={{ background: T.track }}
          />
          not in the sheet
        </span>
        <span>Hover a match number or a cell for the date and opponent.</span>
      </p>
    </div>
  )
}
