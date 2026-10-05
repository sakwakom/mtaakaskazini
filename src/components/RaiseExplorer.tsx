/**
 * RaiseExplorer.tsx (client component)
 * The "all startups in one chart" section at the bottom of /startups. One horizontal bar
 * per startup, split into coloured segments by round (Pre-seed, Seed, Series A...), with the
 * startup's total. Filters: niche, round, investor (type to search), size, name. Sort:
 * highest total, lowest total, most recent raise, most rounds, A to Z. Click a bar to see
 * every raise with its investors and source. Totals always follow the active filters.
 */
'use client'
import { useMemo, useState } from 'react'
import { ROUNDS, roundOf, usd, usdShort, type RaiseRow } from '@/lib/raises'
import { RaiseDetails } from './RaiseDetails'

type Group = {
  key: string
  name: string
  niche: string
  total: number
  raises: RaiseRow[]
  last: number
}

const SORTS = [
  { value: 'total-desc', label: 'Highest total first' },
  { value: 'total-asc', label: 'Lowest total first' },
  { value: 'recent', label: 'Most recent raise' },
  { value: 'rounds', label: 'Most rounds' },
  { value: 'az', label: 'A to Z' },
]
const MINS = [
  { v: 0, l: 'Any size' },
  { v: 100_000, l: 'Raises of $100K+' },
  { v: 1_000_000, l: 'Raises of $1M+' },
  { v: 5_000_000, l: 'Raises of $5M+' },
  { v: 10_000_000, l: 'Raises of $10M+' },
]
const PAGE = 20
const field = 'w-full border border-ink p-2 text-sm'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="kicker mb-1 block text-neutral-500">{label}</span>
      {children}
    </label>
  )
}

export function RaiseExplorer({
  rows,
  niches,
}: {
  rows: RaiseRow[]
  niches: { slug: string; title: string }[]
}) {
  const [niche, setNiche] = useState('')
  const [round, setRound] = useState('')
  const [inv, setInv] = useState('')
  const [min, setMin] = useState(0)
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('total-desc')
  const [open, setOpen] = useState<string | null>(null)
  const [shown, setShown] = useState(PAGE)

  const investors = useMemo(
    () =>
      [...new Set(rows.flatMap((r) => r.investors.map((i) => i.name)))].sort((a, b) =>
        a.localeCompare(b),
      ),
    [rows],
  )

  const filtered = useMemo(() => {
    const iq = inv.trim().toLowerCase()
    const nq = q.trim().toLowerCase()
    return rows.filter(
      (r) =>
        (!niche || r.nicheSlug === niche) &&
        (!round || r.round === round) &&
        r.amount >= min &&
        (!iq || r.investors.some((i) => i.name.toLowerCase().includes(iq))) &&
        (!nq || r.startup.toLowerCase().includes(nq)),
    )
  }, [rows, niche, round, inv, min, q])

  const groups = useMemo(() => {
    const m = new Map<string, Group>()
    for (const r of [...filtered].sort((a, b) => a.t - b.t)) {
      const key = r.startup.trim().toLowerCase()
      const g = m.get(key) ?? {
        key,
        name: r.startup.trim(),
        niche: r.niche,
        total: 0,
        raises: [],
        last: 0,
      }
      g.total += r.amount
      g.raises.push(r)
      g.last = Math.max(g.last, r.t)
      g.niche = r.niche
      m.set(key, g)
    }
    const list = [...m.values()]
    list.sort((a, b) =>
      sort === 'total-asc'
        ? a.total - b.total
        : sort === 'recent'
          ? b.last - a.last
          : sort === 'rounds'
            ? b.raises.length - a.raises.length || b.total - a.total
            : sort === 'az'
              ? a.name.localeCompare(b.name)
              : b.total - a.total,
    )
    return list
  }, [filtered, sort])

  const grand = filtered.reduce((a, r) => a + r.amount, 0)
  const biggest = filtered.reduce<RaiseRow | null>(
    (b, r) => (!b || r.amount > b.amount ? r : b),
    null,
  )
  const maxTotal = Math.max(1, ...groups.map((g) => g.total))
  const legend = ROUNDS.filter((r) => filtered.some((x) => x.round === r.value))
  const filtersOn = !!(niche || round || inv || min || q)

  function reset() {
    setNiche('')
    setRound('')
    setInv('')
    setMin(0)
    setQ('')
    setShown(PAGE)
  }

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Niche">
          <select
            className={field}
            value={niche}
            onChange={(e) => {
              setNiche(e.target.value)
              setShown(PAGE)
            }}
          >
            <option value="">All niches</option>
            {niches.map((n) => (
              <option key={n.slug} value={n.slug}>
                {n.title}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Round (Series)">
          <select
            className={field}
            value={round}
            onChange={(e) => {
              setRound(e.target.value)
              setShown(PAGE)
            }}
          >
            <option value="">All rounds</option>
            {ROUNDS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Investor (type to search)">
          <input
            className={field}
            list="raise-investors"
            value={inv}
            placeholder="Any investor"
            onChange={(e) => {
              setInv(e.target.value)
              setShown(PAGE)
            }}
          />
          <datalist id="raise-investors">
            {investors.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
        </Field>
        <Field label="Size">
          <select
            className={field}
            value={min}
            onChange={(e) => {
              setMin(Number(e.target.value))
              setShown(PAGE)
            }}
          >
            {MINS.map((m) => (
              <option key={m.v} value={m.v}>
                {m.l}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Startup name">
          <input
            className={field}
            value={q}
            placeholder="Search"
            onChange={(e) => {
              setQ(e.target.value)
              setShown(PAGE)
            }}
          />
        </Field>
        <Field label="Sort">
          <select className={field} value={sort} onChange={(e) => setSort(e.target.value)}>
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {filtersOn && (
        <button onClick={reset} className="kicker mt-3 underline">
          Clear all filters
        </button>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="border border-rule p-3">
          <p className="kicker text-neutral-500">Total raised</p>
          <p className="headline text-3xl">{usdShort(grand)}</p>
        </div>
        <div className="border border-rule p-3">
          <p className="kicker text-neutral-500">Raises</p>
          <p className="headline text-3xl">{filtered.length}</p>
        </div>
        <div className="border border-rule p-3">
          <p className="kicker text-neutral-500">Startups</p>
          <p className="headline text-3xl">{groups.length}</p>
        </div>
        <div className="border border-rule p-3">
          <p className="kicker text-neutral-500">Largest raise</p>
          <p className="headline text-3xl">{biggest ? usdShort(biggest.amount) : '-'}</p>
          {biggest && <p className="kicker truncate text-neutral-400">{biggest.startup}</p>}
        </div>
      </div>

      {legend.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-1" aria-label="Round colours">
          {legend.map((r) => (
            <li key={r.value} className="kicker flex items-center gap-1">
              <span className="inline-block h-3 w-3" style={{ background: r.color }} />
              {r.label}
            </li>
          ))}
        </ul>
      )}

      {groups.length === 0 ? (
        <p className="kicker mt-6 text-neutral-500">No raises match these filters.</p>
      ) : (
        <ul className="mt-4">
          {groups.slice(0, shown).map((g) => {
            const isOpen = open === g.key
            return (
              <li key={g.key} className="border-b border-rule">
                <button
                  className="w-full py-3 text-left"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : g.key)}
                >
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 truncate">
                      <strong>{g.name}</strong>{' '}
                      <span className="kicker text-neutral-500">
                        {g.niche} · {g.raises.length} raise{g.raises.length === 1 ? '' : 's'}
                      </span>
                    </span>
                    <strong className="whitespace-nowrap">{usdShort(g.total)}</strong>
                  </span>
                  <span className="mt-2 flex h-4 bg-neutral-100">
                    <span className="flex h-4" style={{ width: `${(g.total / maxTotal) * 100}%` }}>
                      {g.raises.map((r) => (
                        <span
                          key={r.id}
                          title={`${roundOf(r.round).label}: ${usd(r.amount)}`}
                          style={{
                            width: `${(r.amount / g.total) * 100}%`,
                            background: roundOf(r.round).color,
                          }}
                        />
                      ))}
                    </span>
                  </span>
                </button>
                {isOpen && (
                  <div className="grid gap-3 pb-4">
                    {g.raises.map((r) => (
                      <RaiseDetails key={r.id} row={r} />
                    ))}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {groups.length > shown && (
        <button
          onClick={() => setShown(shown + PAGE)}
          className="kicker mt-4 border border-ink px-4 py-3 hover:bg-ink hover:text-white"
        >
          Show {Math.min(PAGE, groups.length - shown)} more
        </button>
      )}
    </div>
  )
}
