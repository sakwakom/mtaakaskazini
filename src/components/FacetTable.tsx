'use client'
/**
 * FacetTable.tsx
 * A query builder driving a live table. Colour swatch chips filter by facets (each with a live count),
 * a switch chooses whether a row must match ALL the chosen facets or ANY of them, a text box searches
 * the row text (every word must appear), number ranges set minimums and maximums, and the headers
 * sort. A plain-English line says what the query means. Shows up to 100 rows. Rows are plain data from
 * the server.
 */
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { T } from '@/lib/chartTheme'

export type FRow = {
  id: string | number
  href?: string
  cells: Record<string, string | number>
  facets: Record<string, string>
  text: string
  num: Record<string, number | null>
}
export type FCol = { key: string; label: string; right?: boolean }
export type FFacet = { key: string; label: string }
export type FRange = { key: string; label: string }
const SW = ['#2fbf5b', '#4aa8ff', '#ffc247', '#c084fc', '#ff7a90', '#5ad1c8', '#c9a227', '#9ae6b4']
const inp = 'w-28 border border-ink p-1.5 text-sm'

export function FacetTable({
  rows,
  columns,
  facets,
  ranges = [],
  searchHint,
}: {
  rows: FRow[]
  columns: FCol[]
  facets: FFacet[]
  ranges?: FRange[]
  searchHint?: string
}) {
  const [sel, setSel] = useState<Record<string, string[]>>({})
  const [mode, setMode] = useState<'all' | 'any'>('all')
  const [q, setQ] = useState('')
  const [rg, setRg] = useState<Record<string, { min: string; max: string }>>({})
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null)

  const options = useMemo(
    () =>
      facets.map((f) => {
        const m = new Map<string, number>()
        for (const r of rows) {
          const v = r.facets[f.key]
          if (v) m.set(v, (m.get(v) ?? 0) + 1)
        }
        return {
          ...f,
          list: [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
        }
      }),
    [rows, facets],
  )

  const out = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean)
    const active = facets.filter((f) => (sel[f.key] ?? []).length)
    let list = rows.filter((r) => {
      if (words.some((w) => !r.text.includes(w))) return false
      for (const g of ranges) {
        const lo = rg[g.key]?.min ? Number(rg[g.key].min) : null
        const hi = rg[g.key]?.max ? Number(rg[g.key].max) : null
        if (lo === null && hi === null) continue
        const v = r.num[g.key]
        if (v === null || v === undefined || (lo !== null && v < lo) || (hi !== null && v > hi))
          return false
      }
      if (!active.length) return true
      const hit = (f: FFacet) => sel[f.key].includes(r.facets[f.key])
      return mode === 'all' ? active.every(hit) : active.some(hit)
    })
    if (sort)
      list = [...list].sort((a, b) => {
        const x = a.num[sort.key] ?? a.cells[sort.key] ?? ''
        const y = b.num[sort.key] ?? b.cells[sort.key] ?? ''
        return (
          (typeof x === 'number' && typeof y === 'number'
            ? x - y
            : String(x).localeCompare(String(y))) * sort.dir
        )
      })
    return list
  }, [rows, facets, ranges, sel, mode, q, rg, sort])

  const toggle = (k: string, v: string) =>
    setSel((s) => ({
      ...s,
      [k]: (s[k] ?? []).includes(v) ? s[k].filter((x) => x !== v) : [...(s[k] ?? []), v],
    }))
  const said = [
    ...facets
      .filter((f) => (sel[f.key] ?? []).length)
      .map((f) => `${f.label} is ${sel[f.key].join(' or ')}`),
  ].join(mode === 'all' ? ' and ' : ' or ')
  const extra = [
    q && `text contains "${q}"`,
    ...ranges
      .filter((g) => rg[g.key]?.min || rg[g.key]?.max)
      .map((g) =>
        `${g.label} ${rg[g.key].min ? `from ${rg[g.key].min}` : ''} ${rg[g.key].max ? `up to ${rg[g.key].max}` : ''}`.trim(),
      ),
  ]
    .filter(Boolean)
    .join(', ')
  const clear = () => {
    setSel({})
    setQ('')
    setRg({})
    setSort(null)
  }

  return (
    <div>
      <div
        className="mb-4 space-y-3 rounded border p-3"
        style={{ borderColor: T.border, background: T.raised }}
      >
        <div className="flex flex-wrap items-center gap-3">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={searchHint ?? 'Search'}
            aria-label="Search"
            className="min-w-[14rem] flex-1 border border-ink p-2 text-sm"
          />
          {ranges.map((g) => (
            <label key={g.key} className="flex items-center gap-1 text-xs">
              {g.label}
              <input
                className={inp}
                inputMode="numeric"
                placeholder="min"
                value={rg[g.key]?.min ?? ''}
                onChange={(e) =>
                  setRg((s) => ({
                    ...s,
                    [g.key]: {
                      min: e.target.value.replace(/[^\d.]/g, ''),
                      max: s[g.key]?.max ?? '',
                    },
                  }))
                }
              />
              <input
                className={inp}
                inputMode="numeric"
                placeholder="max"
                value={rg[g.key]?.max ?? ''}
                onChange={(e) =>
                  setRg((s) => ({
                    ...s,
                    [g.key]: {
                      min: s[g.key]?.min ?? '',
                      max: e.target.value.replace(/[^\d.]/g, ''),
                    },
                  }))
                }
              />
            </label>
          ))}
          <div className="flex gap-1" role="group" aria-label="Match mode">
            {(['all', 'any'] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => setMode(m)}
                className="rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.08em]"
                style={{
                  background: mode === m ? T.hot : 'transparent',
                  color: mode === m ? T.inverse : T.text2,
                  borderColor: mode === m ? T.hot : T.strong,
                  fontFamily: T.mono,
                }}
              >
                Match {m}
              </button>
            ))}
          </div>
          <button type="button" onClick={clear} className="kicker underline">
            Clear
          </button>
        </div>
        {options.map((f) => (
          <div key={f.key}>
            <p className="kicker mb-1 text-neutral-500">{f.label}</p>
            <div className="flex flex-wrap gap-2">
              {f.list.map(([v, n], i) => {
                const on = (sel[f.key] ?? []).includes(v)
                return (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(f.key, v)}
                    className="flex items-center gap-2 rounded-full border px-3 py-1 text-xs"
                    style={{
                      borderColor: on ? SW[i % SW.length] : T.strong,
                      background: on ? T.hover : 'transparent',
                      color: T.text,
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 rounded-sm"
                      style={{ background: SW[i % SW.length] }}
                    />
                    {v}
                    <span style={{ color: T.text3, fontFamily: T.mono }}>{n}</span>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
        <p className="text-[12.5px]" style={{ color: T.text2 }} aria-live="polite">
          <strong style={{ color: T.text }}>{out.length}</strong> of {rows.length} shown
          {said || extra ? ' where ' : '. No filters yet.'}
          {[said, extra].filter(Boolean).join(mode === 'all' ? ' and ' : ', ')}
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-ink text-left">
              {columns.map((c) => (
                <th key={c.key} className={`py-2 pr-3 ${c.right ? 'text-right' : ''}`}>
                  <button
                    type="button"
                    onClick={() =>
                      setSort((s) => ({
                        key: c.key,
                        dir: s?.key === c.key && s.dir === 1 ? -1 : 1,
                      }))
                    }
                    className="font-bold hover:underline"
                  >
                    {c.label}
                    {sort?.key === c.key ? (sort.dir === 1 ? ' \u2191' : ' \u2193') : ''}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {out.slice(0, 100).map((r) => (
              <tr key={r.id} className="border-b border-rule">
                {columns.map((c, i) => (
                  <td
                    key={c.key}
                    className={`py-2 pr-3 ${c.right ? 'text-right tabular-nums' : ''} ${i === 0 ? 'font-bold' : ''}`}
                  >
                    {i === 0 && r.href ? (
                      <Link href={r.href} className="underline">
                        {r.cells[c.key]}
                      </Link>
                    ) : (
                      r.cells[c.key]
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {out.length > 100 && (
          <p className="kicker mt-2 text-neutral-500">
            Showing 100 of {out.length}. Narrow the query to see the rest.
          </p>
        )}
        {out.length === 0 && <p className="kicker mt-2">Nothing matches this query.</p>}
      </div>
    </div>
  )
}
