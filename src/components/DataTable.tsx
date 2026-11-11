/**
 * DataTable.tsx (client component)
 * The table readers see for the article "Table" block.
 */
'use client'
import { useMemo, useState } from 'react'

type Props = {
  rows: string[][]
  headerRow: boolean
  firstColumnHeader: boolean
  striped: boolean
  sortable: boolean
  footerRow: boolean
  caption?: string | null
}

const num = (s: string) => {
  const t = s.replace(/[,\s%$]|KES|Ksh/gi, '')
  return t !== '' && !Number.isNaN(Number(t)) ? Number(t) : NaN
}

export function DataTable({
  rows,
  headerRow,
  firstColumnHeader,
  striped,
  sortable,
  footerRow,
  caption,
}: Props) {
  const [sort, setSort] = useState<{ c: number; dir: 1 | -1 } | null>(null)

  const { head, body, foot } = useMemo(() => {
    const head = headerRow ? rows[0] : null
    const start = headerRow ? 1 : 0
    const hasFoot = footerRow && rows.length > start + 1
    return {
      head,
      body: rows.slice(start, hasFoot ? -1 : undefined),
      foot: hasFoot ? rows[rows.length - 1] : null,
    }
  }, [rows, headerRow, footerRow])

  const sorted = useMemo(() => {
    if (!sort) return body
    return [...body].sort((a, b) => {
      const x = a[sort.c] ?? ''
      const y = b[sort.c] ?? ''
      const nx = num(x)
      const ny = num(y)
      const r =
        !Number.isNaN(nx) && !Number.isNaN(ny)
          ? nx - ny
          : x.localeCompare(y, 'en', { numeric: true })
      return r * sort.dir
    })
  }, [body, sort])

  // Rule #18: Use tabular nums for numbers
  const cellCls = (v: string) =>
    `px-3 py-3 text-[13px] border-b border-rule ${
      !Number.isNaN(num(v)) ? 'text-right tabular-nums font-mono' : 'text-left'
    }`

  return (
    <div className="my-6 overflow-x-auto rounded-sm border border-rule bg-paper shadow-sm">
      <table className="w-full border-collapse text-sm">
        {caption && (
          <caption className="kicker border-b border-rule px-4 py-3 text-left">{caption}</caption>
        )}
        {head && (
          <thead className="border-b-2 border-ink bg-neutral-50 dark:bg-neutral-900">
            <tr>
              {head.map((h, c) => (
                <th
                  key={c}
                  scope="col"
                  aria-sort={
                    sort?.c === c ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined
                  }
                  className={`px-3 py-3 text-left font-bold ${
                    !Number.isNaN(num(h)) ? 'text-right' : ''
                  }`}
                >
                  {sortable ? (
                    <button
                      className="kicker flex items-center gap-1 hover:text-text transition-colors"
                      onClick={() =>
                        setSort(
                          sort?.c === c ? (sort.dir === 1 ? { c, dir: -1 } : null) : { c, dir: 1 },
                        )
                      }
                    >
                      {h}
                      <span aria-hidden="true" className="text-[10px] text-neutral-400">
                        {sort?.c === c ? (sort.dir === 1 ? '▲' : '▼') : '↕'}
                      </span>
                    </button>
                  ) : (
                    <span className="kicker">{h}</span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {sorted.map((r, i) => (
            <tr
              key={i}
              className={`transition-colors hover:bg-neutral-50 dark:hover:bg-neutral-900/50 ${
                striped && i % 2 === 1 ? 'bg-neutral-50/50 dark:bg-neutral-900/20' : ''
              }`}
            >
              {r.map((v, c) =>
                firstColumnHeader && c === 0 ? (
                  <th
                    key={c}
                    scope="row"
                    className="border-b border-rule px-3 py-3 text-left font-bold text-text"
                  >
                    {v}
                  </th>
                ) : (
                  <td key={c} className={`${cellCls(v)} text-text`}>
                    {v}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
        {foot && (
          <tfoot>
            <tr className="border-t-2 border-ink font-bold">
              {foot.map((v, c) => (
                <td key={c} className={`${cellCls(v)} text-text border-none`}>
                  {v}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  )
}
