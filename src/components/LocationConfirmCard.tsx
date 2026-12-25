'use client'

import { useEffect, useState } from 'react'
import { COUNTY_OPTIONS, isKenya } from '@/lib/counties'
import { COUNTRY_OPTIONS } from '@/lib/countries'
import { updatePlayerLocation } from '@/app/(frontend)/quiz/actions-profile'

type GeoHintResponse = {
  suggestedCountry: string | null
  suggestedCounty: string | null
  source: 'edge-header' | 'accept-language' | 'none'
  confirmed: false
}

export function LocationConfirmCard({
  initialCountry,
  initialCounty,
  initialConfirmed,
}: {
  initialCountry?: string | null
  initialCounty?: string | null
  initialConfirmed?: boolean
}) {
  const [country, setCountry] = useState(initialCountry || 'Kenya')
  const [county, setCounty] = useState(initialCounty || '')
  const [hint, setHint] = useState<GeoHintResponse | null>(null)

  useEffect(() => {
    let active = true
    fetch('/api/quiz/geo-hint', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: GeoHintResponse | null) => {
        if (!active || !data) return
        setHint(data)
        // Only pre-fill if user has not already confirmed a location
        if (!initialConfirmed) {
          if (data.suggestedCountry) setCountry(data.suggestedCountry)
          if (data.suggestedCounty) setCounty(data.suggestedCounty)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [initialConfirmed])

  const kenyaSelected = isKenya(country)

  return (
    <section className="my-6 border border-ink p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="kicker font-bold">Country &amp; Kenya County</h2>
        <span className="kicker text-[11px] text-neutral-500">
          {initialConfirmed ? 'Confirmed' : 'Pending confirmation'}
        </span>
      </div>
      <p className="mb-3 text-sm text-neutral-700">
        Your country appears in 1v1 Country-vs-Country matches. If you live in Kenya, your
        confirmed county counts strictly toward the aggregate{' '}
        <strong>County Leaderboard</strong> — individual player names are never shown there.
      </p>

      {hint?.suggestedCountry && (
        <p className="mb-3 border-l-4 border-accent bg-neutral-50 px-3 py-2 text-xs text-neutral-700">
          Suggested from your connection:{' '}
          <strong>
            {hint.suggestedCounty
              ? `${hint.suggestedCounty}, ${hint.suggestedCountry}`
              : hint.suggestedCountry}
          </strong>
          . Kenyan mobile networks often route through Nairobi or Mombasa, so please pick your real
          county and confirm below.
        </p>
      )}

      <form action={updatePlayerLocation} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="kicker mb-1 block text-neutral-600">Country</span>
            <select
              name="country"
              value={country}
              onChange={(e) => {
                setCountry(e.target.value)
                if (!isKenya(e.target.value)) setCounty('')
              }}
              className="w-full border border-ink p-2"
            >
              {COUNTRY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm">
            <span className="kicker mb-1 block text-neutral-600">
              Kenya county {kenyaSelected ? '(optional)' : '(Kenya only)'}
            </span>
            <select
              name="county"
              value={kenyaSelected ? county : ''}
              disabled={!kenyaSelected}
              onChange={(e) => setCounty(e.target.value)}
              className="w-full border border-ink p-2 disabled:bg-neutral-100 disabled:text-neutral-400"
            >
              <option value="">Prefer not to say</option>
              {COUNTY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="flex items-start gap-2 text-xs text-neutral-700">
          <input
            type="checkbox"
            name="confirmLocation"
            required
            defaultChecked={Boolean(initialConfirmed)}
            className="mt-0.5"
          />
          <span>
            I confirm this is my country/county (we never save a network-guessed location without
            your confirmation).
          </span>
        </label>

        <button className="kicker bg-ink px-4 py-2 text-white hover:bg-accent">
          Confirm my location
        </button>
      </form>
    </section>
  )
}
