'use client'

import { useEffect, useState } from 'react'
import { useField } from '@payloadcms/ui'

type StartupHit = {
  id: number | string
  name: string
  slug?: string
}

export function StartupLookupField({ path }: { path: string }) {
  const { value, setValue } = useField<string>({ path })
  const [matches, setMatches] = useState<StartupHit[]>([])
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    const q = String(value ?? '').trim()
    let active = true
    const timer = setTimeout(async () => {
      if (!q) {
        if (active) {
          setMatches([])
          setSearching(false)
        }
        return
      }
      if (active) setSearching(true)
      try {
        const res = await fetch(
          `/api/startups?where[name][contains]=${encodeURIComponent(q)}&limit=8&depth=0`,
        )
        if (!res.ok) {
          if (active) setMatches([])
          return
        }
        const data = await res.json()
        if (active) setMatches(Array.isArray(data?.docs) ? data.docs : [])
      } catch {
        if (active) setMatches([])
      } finally {
        if (active) setSearching(false)
      }
    }, 180)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [value])

  const trimmed = String(value ?? '').trim()
  const exactExists = matches.some((m) => m.name.trim().toLowerCase() === trimmed.toLowerCase())

  return (
    <div className="field-type text">
      <label className="field-label" htmlFor={`field-${path}`}>
        Startup <span className="required">*</span>
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <input
          id={`field-${path}`}
          type="text"
          value={value ?? ''}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Search existing startup (e.g. Farm to Feed)"
          className="min-h-11 flex-1 rounded-[4px] border border-neutral-600 bg-transparent px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-[#83c68e]"
        />
        {trimmed && !exactExists && (
          <a
            href={`/Kaskazini/collections/startups/create?name=${encodeURIComponent(trimmed)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center rounded-[4px] border border-[#83c68e] px-3 py-2 text-xs font-semibold uppercase tracking-wider text-[#83c68e] focus-visible:outline-2 focus-visible:outline-[#83c68e]"
          >
            Add &ldquo;{trimmed}&rdquo; profile
          </a>
        )}
      </div>
      {searching && <p className="mt-1 text-xs opacity-75">Searching existing startup profiles…</p>}
      {matches.length > 0 && (
        <ul className="mt-2 space-y-1 rounded-[8px] border border-neutral-700 p-2 text-xs">
          {matches.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-2">
              <span>{m.name}</span>
              <button
                type="button"
                onClick={() => setValue(m.name)}
                className="inline-flex min-h-11 items-center rounded-[4px] border border-neutral-600 px-3 py-1 text-xs focus-visible:outline-2 focus-visible:outline-[#83c68e]"
              >
                Select &ldquo;{m.name}&rdquo;
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
