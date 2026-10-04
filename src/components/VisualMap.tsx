/**
 * VisualMap.tsx (client component)
 * An interactive map (Leaflet + OpenStreetMap tiles). Each place is a circle, sized by
 * its value. Readers tap a circle for a pop-up and the details below the map.
 * Text goes into the map as plain text, so nothing typed in the admin can run as code.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
'use client'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef, useState } from 'react'

export type MapPoint = {
  label: string
  lat: number
  lng: number
  value?: number | null
  description?: string | null
}

export function VisualMap({
  points,
  valueLabel,
}: {
  points: MapPoint[]
  valueLabel?: string | null
}) {
  const el = useRef<HTMLDivElement>(null)
  const [sel, setSel] = useState<MapPoint | null>(null)
  const key = JSON.stringify(points) // stops the map resetting when the page refreshes

  useEffect(() => {
    const pts: MapPoint[] = JSON.parse(key)
    let map: any
    let cancelled = false

    ;(async () => {
      const mod: any = await import('leaflet')
      const L = mod.default ?? mod
      if (cancelled || !el.current || pts.length === 0) return

      map = L.map(el.current, { scrollWheelZoom: false })
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map)

      const max = Math.max(...pts.map((p) => p.value ?? 0), 0)
      const markers: any[] = []
      for (const p of pts) {
        const r = max > 0 && p.value ? 6 + 18 * Math.sqrt(p.value / max) : 8
        const m = L.circleMarker([p.lat, p.lng], {
          radius: r,
          color: '#111',
          weight: 1,
          fillColor: '#0a7cff',
          fillOpacity: 0.65,
        }).addTo(map)

        const box = document.createElement('div')
        const strong = document.createElement('strong')
        strong.textContent = p.label
        box.appendChild(strong)
        if (p.value != null) {
          box.appendChild(document.createElement('br'))
          box.appendChild(
            document.createTextNode(`${valueLabel || 'Value'}: ${p.value.toLocaleString('en-KE')}`),
          )
        }
        m.bindPopup(box)
        m.on('click', () => setSel(p))
        markers.push(m)
      }

      if (markers.length === 1) map.setView([pts[0].lat, pts[0].lng], 11)
      else map.fitBounds(L.featureGroup(markers).getBounds().pad(0.2))
    })()

    return () => {
      cancelled = true
      map?.remove()
    }
  }, [key, valueLabel])

  return (
    <div>
      <div
        ref={el}
        className="relative z-0 h-80 w-full border border-rule sm:h-96"
        role="region"
        aria-label="Map"
      />
      <div className="kicker mt-3 min-h-[2.5rem] border-t border-rule pt-2">
        {sel ? (
          <>
            <strong>{sel.label}</strong>
            {sel.value != null && (
              <>
                {' '}
                · {valueLabel || 'Value'}: {sel.value.toLocaleString('en-KE')}
              </>
            )}
            {sel.description && (
              <span className="mt-1 block normal-case tracking-normal text-neutral-700">
                {sel.description}
              </span>
            )}
          </>
        ) : (
          <span className="text-neutral-500">Tap a circle for details.</span>
        )}
      </div>
    </div>
  )
}
