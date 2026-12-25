'use client'
import { useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

import {
  FOOTBALL_METRICS,
  RUGBY_METRICS,
  resolveVisualAxesForSport,
  type MetricDef,
  type VisualPlayerAggregate,
} from '@/lib/dataEngine/visualsMetrics'
import {
  DEFAULT_SCOUTING_TIER_MATRIX,
  type ScoutingTierCapabilities,
} from '@/lib/dataEngine/scoutingPermissions'

export type VisualBrandingInfo = {
  displayName?: string
  handle?: string
  url?: string
  logoDataUri?: string | null
}

export {
  FOOTBALL_METRICS,
  RUGBY_METRICS,
  resolveVisualAxesForSport,
  type MetricDef,
  type VisualPlayerAggregate,
}

type VisualMode = 'pizza' | 'compare' | 'scatter' | 'distribution'

function metricVal(p: VisualPlayerAggregate, id: keyof VisualPlayerAggregate, perMatchMode: 'total' | 'per90'): number {
  const raw = Number(p[id] ?? 0)
  if (perMatchMode === 'total') return raw
  const unit = p.sportKind === 'rugby' ? 80 : 90
  const mins = p.minutes || p.matches * unit
  if (mins <= 0) return 0
  return Number(((raw / mins) * unit).toFixed(2))
}

function percentileOf(val: number, allVals: number[]): number {
  if (!allVals.length) return 50
  const below = allVals.filter((v) => v < val).length
  const eq = allVals.filter((v) => v === val).length
  return Math.max(5, Math.min(99, Math.round(((below + eq * 0.5) / allVals.length) * 100)))
}

function polarPt(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
}

function wedgePath(cx: number, cy: number, r: number, a1: number, a2: number): string {
  const p1 = polarPt(cx, cy, r, a1)
  const p2 = polarPt(cx, cy, r, a2)
  const large = a2 - a1 > 180 ? 1 : 0
  return `M ${cx} ${cy} L ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)} Z`
}

const GROUP_COLORS: Record<string, string> = {
  Attack: '#83c68e',
  Progression: '#38bdf8',
  Defense: '#fbbf24',
}

const COMPARE_COLORS = ['#83c68e', '#38bdf8', '#fbbf24']

export function VisualsBuilder({
  players,
  matches = [],
  activeMatchId = '',
  capabilities = DEFAULT_SCOUTING_TIER_MATRIX.free,
  branding: initialBranding,
}: {
  players: VisualPlayerAggregate[]
  matches?: { id: string; label: string }[]
  activeMatchId?: string
  capabilities?: ScoutingTierCapabilities
  branding?: VisualBrandingInfo
}) {
  const router = useRouter()
  const cardSvgRef = useRef<SVGSVGElement | null>(null)
  const [sportFilter, setSportFilter] = useState<'football' | 'rugby'>(
    players.some((p) => p.sportKind === 'football') ? 'football' : 'rugby',
  )
  const [mode, setMode] = useState<VisualMode>('pizza')
  const [scaleMode, setScaleMode] = useState<'total' | 'per90'>('per90')
  const [exporting, setExporting] = useState(false)
  const [shareMsg, setShareMsg] = useState('')
  const [brandName, setBrandName] = useState(initialBranding?.displayName ?? '')
  const [brandHandle, setBrandHandle] = useState(initialBranding?.handle ?? '')
  const [brandUrl, setBrandUrl] = useState(initialBranding?.url ?? '')
  const [brandLogoUri, setBrandLogoUri] = useState<string | null>(initialBranding?.logoDataUri ?? null)
  const [savingBrand, setSavingBrand] = useState(false)
  const [brandMsg, setBrandMsg] = useState('')

  const hasCoBrand =
    capabilities.coBrandCards &&
    Boolean(brandName.trim() || brandHandle.trim() || brandUrl.trim() || brandLogoUri)

  async function saveBranding(e: React.FormEvent) {
    e.preventDefault()
    if (!capabilities.coBrandCards || savingBrand) return
    setSavingBrand(true)
    setBrandMsg('')
    try {
      const res = await fetch('/api/data-engine/scouting/branding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: brandName.trim(),
          handle: brandHandle.trim(),
          url: brandUrl.trim(),
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setBrandMsg(data?.error || 'Could not save co-branding.')
        return
      }
      setBrandName(data?.branding?.displayName ?? brandName)
      setBrandHandle(data?.branding?.handle ?? brandHandle)
      setBrandUrl(data?.branding?.url ?? brandUrl)
      if (data?.branding?.logoDataUri !== undefined) setBrandLogoUri(data.branding.logoDataUri)
      setBrandMsg('Co-branding saved.')
    } catch {
      setBrandMsg('Network error saving co-branding.')
    } finally {
      setSavingBrand(false)
    }
  }

  const cohort = useMemo(
    () => players.filter((p) => p.sportKind === sportFilter),
    [players, sportFilter],
  )
  const metrics = sportFilter === 'football' ? FOOTBALL_METRICS : RUGBY_METRICS

  const [p1Key, setP1Key] = useState(cohort[0]?.key || '')
  const [p2Key, setP2Key] = useState(cohort[1]?.key || '')
  const [p3Key, setP3Key] = useState('')
  const [rawXMetric, setXMetric] = useState<keyof VisualPlayerAggregate>(metrics[5]?.id || 'passesComplete')
  const [rawYMetric, setYMetric] = useState<keyof VisualPlayerAggregate>(metrics[6]?.id || 'progPassesComplete')

  const { xMetric, yMetric } = resolveVisualAxesForSport(sportFilter, rawXMetric, rawYMetric)

  const p1 = cohort.find((p) => p.key === p1Key) ?? cohort[0] ?? null
  const p2 = cohort.find((p) => p.key === p2Key) ?? cohort[1] ?? null
  const p3 = cohort.find((p) => p.key === p3Key) ?? null

  const p1Pizza = useMemo(() => {
    if (!p1) return []
    return metrics.map((m) => {
      const dist = cohort.map((c) => metricVal(c, m.id, scaleMode))
      const val = metricVal(p1, m.id, scaleMode)
      return { ...m, val, pct: percentileOf(val, dist) }
    })
  }, [p1, metrics, cohort, scaleMode])

  const comparePlayers = [p1, p2, p3].filter((x): x is VisualPlayerAggregate => Boolean(x))

  async function exportPngCard(shareMode: 'download' | 'share') {
    const svg = cardSvgRef.current
    if (!svg || exporting) return
    setExporting(true)
    setShareMsg('')
    try {
      const xml = new XMLSerializer().serializeToString(svg)
      const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const img = new Image()
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve()
        img.onerror = () => reject(new Error('SVG render failed'))
        img.src = url
      })

      const canvas = document.createElement('canvas')
      canvas.width = 1080
      canvas.height = 1350
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas unavailable')
      ctx.fillStyle = '#101a14'
      ctx.fillRect(0, 0, 1080, 1350)
      ctx.drawImage(img, 0, 0, 1080, 1350)
      URL.revokeObjectURL(url)

      const pngBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png'),
      )
      if (!pngBlob) throw new Error('PNG export failed')

      const fileName = `kaskazini-${mode}-${(p1?.name || 'card').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`
      if (shareMode === 'share' && typeof navigator !== 'undefined' && (navigator as any).canShare) {
        const file = new File([pngBlob], fileName, { type: 'image/png' })
        if ((navigator as any).canShare({ files: [file] })) {
          await navigator.share({
            title: `${p1?.name || 'Kaskazini Intel'} Scouting Visual`,
            text: 'Generated on Kaskazini Intel Data Engine',
            files: [file],
          })
          setShareMsg('Shared 1080x1350 PNG card.')
          return
        }
      }

      const dlUrl = URL.createObjectURL(pngBlob)
      const a = document.createElement('a')
      a.href = dlUrl
      a.download = fileName
      a.click()
      URL.revokeObjectURL(dlUrl)
      setShareMsg(`Downloaded ${fileName} (1080x1350 PNG).`)
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        setShareMsg('')
      } else {
        setShareMsg(err?.message || 'Could not render PNG card on this browser.')
      }
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="collect-page mx-auto max-w-6xl space-y-6 px-4 py-8 text-white">
      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 pb-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
            Kaskazini Intel · Scouting Visuals Studio
          </p>
          <h1 className="headline mt-1 text-4xl text-white">Make a Picture From the Data</h1>
          <p className="mt-1 text-sm text-white/60">
            Pick the players, pick what to test, and share a branded 1080×1350 PNG scouting card.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/agent"
            className="rounded-sm border border-[#2a4a3a] bg-[#1a2e22] px-4 py-2.5 font-mono text-xs uppercase tracking-widest text-white"
          >
            &larr; Agent Hub
          </Link>
          <Link
            href="/agent/players"
            className="rounded-sm border border-[#2a4a3a] bg-[#1a2e22] px-4 py-2.5 font-mono text-xs uppercase tracking-widest text-white"
          >
            Player Profiles
          </Link>
        </div>
      </div>

      {/* CONTROLS BAR (Hick's Law: 4 Visual Modes + Sport + Scale) */}
      <div className="grid gap-4 rounded-sm border border-white/15 bg-[#0a0f0c] p-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'pizza' as const, label: 'Pizza Chart', locked: false },
            { id: 'compare' as const, label: 'Compare (2-3)', locked: !capabilities.sideBySideCompare },
            { id: 'scatter' as const, label: 'ScatterScout', locked: false },
            { id: 'distribution' as const, label: 'Distribution', locked: false },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              disabled={t.locked}
              aria-pressed={mode === t.id}
              title={t.locked ? 'Upgrade your scouting tier to unlock side-by-side comparisons' : undefined}
              onClick={() => !t.locked && setMode(t.id)}
              className="rounded-sm px-3 py-2 font-mono text-xs uppercase tracking-widest disabled:cursor-not-allowed disabled:opacity-40"
            >
              {t.label}
              {t.locked ? ' (Pro)' : ''}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            aria-pressed={sportFilter === 'football'}
            onClick={() => setSportFilter('football')}
            className="rounded-sm px-3 py-2 font-mono text-xs uppercase tracking-widest"
          >
            Football
          </button>
          <button
            type="button"
            aria-pressed={sportFilter === 'rugby'}
            onClick={() => setSportFilter('rugby')}
            className="rounded-sm px-3 py-2 font-mono text-xs uppercase tracking-widest"
          >
            Rugby
          </button>
          <button
            type="button"
            aria-pressed={scaleMode === 'per90'}
            onClick={() => setScaleMode((s) => (s === 'per90' ? 'total' : 'per90'))}
            className="rounded-sm px-3 py-2 font-mono text-xs uppercase tracking-widest"
          >
            {scaleMode === 'per90' ? (sportFilter === 'rugby' ? 'Per 80m' : 'Per 90m') : 'Totals'}
          </button>
        </div>
      </div>

      {cohort.length === 0 ? (
        <div className="rounded-sm border border-white/15 bg-[#0a0f0c] p-8 text-center">
          <p className="headline text-2xl text-white">No {sportFilter} player records yet</p>
          <p className="mt-2 text-sm text-white/60">
            Tag events for named players in Pitch Collector or Film Room to unlock scouting cards automatically.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          {/* LEFT CONTROL PANEL */}
          <aside className="space-y-4 rounded-sm border border-white/15 bg-[#0a0f0c] p-4">
            <div className="space-y-3">
              {matches.length > 0 && (
                <div className="space-y-1.5 border-b border-white/10 pb-3">
                  <p className="font-mono text-[10px] uppercase tracking-widest text-white/60">
                    Scope (On-Demand Match or Season)
                  </p>
                  <select
                    value={activeMatchId}
                    onChange={(e) => {
                      const v = e.target.value
                      router.push(v ? `/agent/visuals?matchId=${encodeURIComponent(v)}` : '/agent/visuals')
                    }}
                    className="w-full rounded-sm border border-white/20 bg-[#101a14] px-3 py-2 text-xs text-white"
                  >
                    <option value="">All Scoped Matches</option>
                    {matches.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
                1. Pick Player{mode === 'compare' ? 's (up to 3)' : ''}
              </p>
              <select
                value={p1?.key || ''}
                onChange={(e) => setP1Key(e.target.value)}
                className="w-full rounded-sm border border-white/20 bg-[#101a14] px-3 py-2 text-sm text-white"
              >
                {cohort.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.name} ({p.matches}g · {p.minutes}&apos;)
                  </option>
                ))}
              </select>

              {mode === 'compare' && (
                <>
                  <select
                    value={p2?.key || ''}
                    onChange={(e) => setP2Key(e.target.value)}
                    className="w-full rounded-sm border border-white/20 bg-[#101a14] px-3 py-2 text-sm text-white"
                  >
                    <option value="">-- 2nd Player --</option>
                    {cohort.map((p) => (
                      <option key={p.key} value={p.key}>
                        {p.name} ({p.matches}g)
                      </option>
                    ))}
                  </select>
                  <select
                    value={p3Key}
                    onChange={(e) => setP3Key(e.target.value)}
                    className="w-full rounded-sm border border-white/20 bg-[#101a14] px-3 py-2 text-sm text-white"
                  >
                    <option value="">-- Optional 3rd Player --</option>
                    {cohort.map((p) => (
                      <option key={p.key} value={p.key}>
                        {p.name} ({p.matches}g)
                      </option>
                    ))}
                  </select>
                </>
              )}
            </div>

            {mode === 'scatter' && (
              <div className="space-y-2 border-t border-white/15 pt-3">
                <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
                  2. Custom Axes
                </p>
                <label className="block font-mono text-[10px] uppercase text-white/60">X-Axis</label>
                <select
                  value={String(xMetric)}
                  onChange={(e) => setXMetric(e.target.value as keyof VisualPlayerAggregate)}
                  className="w-full rounded-sm border border-white/20 bg-[#101a14] px-3 py-2 text-xs text-white"
                >
                  {metrics.map((m) => (
                    <option key={String(m.id)} value={String(m.id)}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <label className="block font-mono text-[10px] uppercase text-white/60">Y-Axis</label>
                <select
                  value={String(yMetric)}
                  onChange={(e) => setYMetric(e.target.value as keyof VisualPlayerAggregate)}
                  className="w-full rounded-sm border border-white/20 bg-[#101a14] px-3 py-2 text-xs text-white"
                >
                  {metrics.map((m) => (
                    <option key={String(m.id)} value={String(m.id)}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-2 border-t border-white/15 pt-4">
              <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
                3. Co-Branding ({capabilities.tier.toUpperCase()} Tier)
              </p>
              {capabilities.coBrandCards ? (
                <form onSubmit={saveBranding} className="space-y-2">
                  <input
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    placeholder="Display name / Agency"
                    maxLength={60}
                    className="w-full rounded-sm border border-white/20 bg-[#101a14] px-2.5 py-1.5 text-xs text-white"
                  />
                  <input
                    value={brandHandle}
                    onChange={(e) => setBrandHandle(e.target.value)}
                    placeholder="@handle"
                    maxLength={40}
                    className="w-full rounded-sm border border-white/20 bg-[#101a14] px-2.5 py-1.5 text-xs text-white"
                  />
                  <input
                    value={brandUrl}
                    onChange={(e) => setBrandUrl(e.target.value)}
                    placeholder="https://your-site.com"
                    maxLength={160}
                    className="w-full rounded-sm border border-white/20 bg-[#101a14] px-2.5 py-1.5 text-xs text-white"
                  />
                  <button
                    type="submit"
                    disabled={savingBrand}
                    className="w-full rounded-sm border border-[#2a4a3a] bg-[#1a2e22] px-3 py-1.5 font-mono text-[11px] uppercase tracking-widest text-white"
                  >
                    {savingBrand ? 'Saving...' : 'Save Co-Brand'}
                  </button>
                  {brandMsg && <p className="font-mono text-[10px] text-[#83c68e]">{brandMsg}</p>}
                  <p className="text-[10px] text-white/45">
                    Upload your logo (PNG/JPG/WebP, max 1 MB) on your user profile in Admin to embed it safely.
                  </p>
                </form>
              ) : (
                <p className="text-[11px] text-white/55">
                  Add your own name, handle, website, and logo with a Pro or Enterprise scouting tier.
                </p>
              )}
            </div>

            <div className="space-y-2 border-t border-white/15 pt-4">
              <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
                4. Export Branded Card
              </p>
              {capabilities.downloadCards ? (
                <>
                  <button
                    type="button"
                    aria-busy={exporting}
                    disabled={exporting || !p1}
                    onClick={() => exportPngCard('download')}
                    className="btn-cta w-full rounded-sm px-4 py-3 font-mono text-xs font-semibold uppercase tracking-widest"
                  >
                    <span>{exporting ? 'Rendering PNG...' : 'Download 1080×1350 PNG'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={exporting || !p1}
                    onClick={() => exportPngCard('share')}
                    className="w-full rounded-sm px-4 py-3 font-mono text-xs uppercase tracking-widest"
                  >
                    Share Visual Card
                  </button>
                </>
              ) : (
                <p className="text-[11px] text-white/55">
                  PNG card downloads are currently disabled for your scouting tier.
                </p>
              )}
              {capabilities.monthlyExportLimit > 0 && (
                <p className="font-mono text-[10px] text-white/45">
                  Tier export cap: {capabilities.monthlyExportLimit}/month
                </p>
              )}
              {shareMsg && (
                <p className="font-mono text-[11px] text-[#83c68e]">{shareMsg}</p>
              )}
            </div>
          </aside>

          {/* MAIN BRANDED 1080x1350 CARD PREVIEW */}
          <div className="flex justify-center rounded-sm border border-white/15 bg-[#0a0f0c] p-4">
            <svg
              ref={cardSvgRef}
              viewBox="0 0 540 675"
              className="w-full max-w-[540px] rounded-sm border border-white/15 bg-[#101a14] shadow-2xl"
            >
              {/* Background + Subtle Kaskazini Intel Diagonal Watermark (hidden only in white-label mode) */}
              <rect x="0" y="0" width="540" height="675" fill="#101a14" />
              {!capabilities.whiteLabelMode && (
                <g opacity="0.045" transform="rotate(-24 270 337)">
                  {[0, 140, 280, 420, 560].map((yPos) => (
                    <text
                      key={yPos}
                      x="40"
                      y={yPos}
                      fill="#83c68e"
                      fontSize="26"
                      fontWeight="800"
                      fontFamily="Anton, sans-serif"
                      letterSpacing="4"
                    >
                      KASKAZINI INTEL · THE TRUE NORTH FOR INSIGHTS
                    </text>
                  ))}
                </g>
              )}

              {/* Top Branded Header */}
              <rect x="20" y="20" width="500" height="84" rx="2" fill="#0a0f0c" stroke="rgba(255,255,255,0.16)" />
              <rect x="32" y="34" width="6" height="56" fill="#83c68e" />
              <text x="48" y="54" fill="#ffffff" fontSize="22" fontWeight="800" fontFamily="Anton, sans-serif" letterSpacing="1">
                {mode === 'compare'
                  ? comparePlayers.map((c) => c.name).join(' vs ')
                  : p1?.name || 'Player'}
              </text>
              <text x="48" y="74" fill="#83c68e" fontSize="10" fontWeight="700" fontFamily="Space Mono, monospace">
                {sportFilter.toUpperCase()} · {mode.toUpperCase()} · {scaleMode === 'per90' ? (sportFilter === 'rugby' ? 'PER 80 MIN' : 'PER 90 MIN') : 'TOTALS'}
              </text>
              <text x="48" y="90" fill="rgba(255,255,255,0.65)" fontSize="9.5" fontFamily="Space Mono, monospace">
                {p1 ? `${p1.matches} Matches · ${p1.minutes} Mins · Avg Rating ${p1.ratingAvg.toFixed(1)}` : ''}
              </text>

              {/* Kaskazini Intel Logo Badge top-right */}
              <rect x="394" y="32" width="114" height="36" rx="2" fill="#83c68e" />
              <text x="451" y="49" textAnchor="middle" fill="#101a14" fontSize="11" fontWeight="800" fontFamily="Anton, sans-serif" letterSpacing="0.8">
                KASKAZINI INTEL
              </text>
              <text x="451" y="61" textAnchor="middle" fill="#101a14" fontSize="6.5" fontWeight="700" fontFamily="Space Mono, monospace">
                TRUE NORTH INSIGHTS
              </text>

              {/* VISUAL CONTENT BY MODE */}
              {mode === 'pizza' && (
                <g>
                  {[25, 50, 75, 100].map((rPct) => (
                    <circle
                      key={rPct}
                      cx="270"
                      cy="370"
                      r={(rPct / 100) * 165}
                      fill="none"
                      stroke="rgba(255,255,255,0.12)"
                      strokeDasharray={rPct < 100 ? '3 3' : undefined}
                    />
                  ))}
                  {p1Pizza.map((slice, i) => {
                    const step = 360 / p1Pizza.length
                    const a1 = i * step + 1.5
                    const a2 = (i + 1) * step - 1.5
                    const r = Math.max(18, (slice.pct / 100) * 165)
                    const labelPt = polarPt(270, 370, 192, (a1 + a2) / 2)
                    const color = GROUP_COLORS[slice.group] || '#83c68e'
                    return (
                      <g key={String(slice.id)}>
                        <path d={wedgePath(270, 370, 165, a1, a2)} fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.08)" />
                        <path d={wedgePath(270, 370, r, a1, a2)} fill={color} fillOpacity="0.82" stroke="#101a14" strokeWidth="1.2" />
                        <text x={labelPt.x} y={labelPt.y} textAnchor="middle" fill="#ffffff" fontSize="8.5" fontWeight="700" fontFamily="Space Mono, monospace">
                          {slice.short} ({slice.pct})
                        </text>
                      </g>
                    )
                  })}
                  <circle cx="270" cy="370" r="24" fill="#0a0f0c" stroke="#83c68e" strokeWidth="1.5" />
                  <text x="270" y="374" textAnchor="middle" fill="#83c68e" fontSize="12" fontWeight="800" fontFamily="Space Mono, monospace">
                    {p1?.ratingAvg.toFixed(1)}
                  </text>
                </g>
              )}

              {mode === 'compare' && (
                <g>
                  {/* Legend */}
                  {comparePlayers.map((cp, idx) => (
                    <g key={cp.key}>
                      <rect x={34 + idx * 165} y="122" width="10" height="10" fill={COMPARE_COLORS[idx]} />
                      <text x={50 + idx * 165} y="131" fill="#ffffff" fontSize="10" fontWeight="700" fontFamily="Space Mono, monospace">
                        {cp.name.slice(0, 18)}
                      </text>
                    </g>
                  ))}
                  {metrics.slice(0, 9).map((m, idx) => {
                    const yBase = 160 + idx * 50
                    const dist = cohort.map((c) => metricVal(c, m.id, scaleMode))
                    return (
                      <g key={String(m.id)}>
                        <text x="34" y={yBase} fill="rgba(255,255,255,0.85)" fontSize="10" fontWeight="700" fontFamily="Space Mono, monospace">
                          {m.label.toUpperCase()}
                        </text>
                        {comparePlayers.map((cp, cIdx) => {
                          const v = metricVal(cp, m.id, scaleMode)
                          const pct = percentileOf(v, dist)
                          const barY = yBase + 6 + cIdx * 10
                          return (
                            <g key={cp.key}>
                              <rect x="34" y={barY} width="420" height="7" rx="1" fill="rgba(255,255,255,0.08)" />
                              <rect x="34" y={barY} width={(pct / 100) * 420} height="7" rx="1" fill={COMPARE_COLORS[cIdx]} />
                              <text x="464" y={barY + 7} fill={COMPARE_COLORS[cIdx]} fontSize="8.5" fontWeight="700" fontFamily="Space Mono, monospace">
                                {v} ({pct}p)
                              </text>
                            </g>
                          )
                        })}
                      </g>
                    )
                  })}
                </g>
              )}

              {mode === 'scatter' && (() => {
                const xs = cohort.map((c) => metricVal(c, xMetric, scaleMode))
                const ys = cohort.map((c) => metricVal(c, yMetric, scaleMode))
                const maxX = Math.max(1, ...xs)
                const maxY = Math.max(1, ...ys)
                const avgX = xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)
                const avgY = ys.reduce((a, b) => a + b, 0) / Math.max(1, ys.length)
                const avgPx = 64 + (avgX / maxX) * 420
                const avgPy = 560 - (avgY / maxY) * 390
                return (
                  <g>
                    <rect x="64" y="170" width="420" height="390" fill="#0a0f0c" stroke="rgba(255,255,255,0.2)" />
                    <line x1={avgPx} y1="170" x2={avgPx} y2="560" stroke="rgba(131,198,142,0.35)" strokeDasharray="4 4" />
                    <line x1="64" y1={avgPy} x2="484" y2={avgPy} stroke="rgba(131,198,142,0.35)" strokeDasharray="4 4" />
                    <text x="274" y="592" textAnchor="middle" fill="#83c68e" fontSize="10" fontWeight="700" fontFamily="Space Mono, monospace">
                      {metrics.find((m) => m.id === xMetric)?.label.toUpperCase()} →
                    </text>
                    <text x="26" y="365" textAnchor="middle" transform="rotate(-90 26 365)" fill="#83c68e" fontSize="10" fontWeight="700" fontFamily="Space Mono, monospace">
                      {metrics.find((m) => m.id === yMetric)?.label.toUpperCase()} →
                    </text>
                    {cohort.map((c) => {
                      const cx = 64 + (metricVal(c, xMetric, scaleMode) / maxX) * 420
                      const cy = 560 - (metricVal(c, yMetric, scaleMode) / maxY) * 390
                      const isFocus = c.key === p1?.key
                      return (
                        <g key={c.key}>
                          <circle
                            cx={cx}
                            cy={cy}
                            r={isFocus ? 7.5 : 4.5}
                            fill={isFocus ? '#83c68e' : 'rgba(255,255,255,0.45)'}
                            stroke={isFocus ? '#ffffff' : 'none'}
                            strokeWidth="1.5"
                          />
                          {(isFocus || cohort.length <= 14) && (
                            <text
                              x={cx}
                              y={cy - 9}
                              textAnchor="middle"
                              fill={isFocus ? '#83c68e' : 'rgba(255,255,255,0.75)'}
                              fontSize={isFocus ? '10' : '8'}
                              fontWeight={isFocus ? '800' : '500'}
                              fontFamily="Space Mono, monospace"
                            >
                              {c.name.split(' ').slice(-1)[0]}
                            </text>
                          )}
                        </g>
                      )
                    })}
                  </g>
                )
              })()}

              {mode === 'distribution' && (
                <g>
                  {metrics.slice(0, 9).map((m, idx) => {
                    const yPos = 152 + idx * 52
                    const dist = cohort.map((c) => metricVal(c, m.id, scaleMode))
                    const minV = Math.min(...dist)
                    const maxV = Math.max(minV + 0.01, ...dist)
                    const pVal = p1 ? metricVal(p1, m.id, scaleMode) : 0
                    const pct = percentileOf(pVal, dist)
                    return (
                      <g key={String(m.id)}>
                        <text x="34" y={yPos} fill="#ffffff" fontSize="10" fontWeight="700" fontFamily="Space Mono, monospace">
                          {m.label.toUpperCase()}
                        </text>
                        <text x="504" y={yPos} textAnchor="end" fill="#83c68e" fontSize="10" fontWeight="700" fontFamily="Space Mono, monospace">
                          {pVal} · {pct}th pct
                        </text>
                        <line x1="34" y1={yPos + 18} x2="504" y2={yPos + 18} stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
                        {dist.map((dv, dIdx) => {
                          const dx = 34 + ((dv - minV) / (maxV - minV)) * 470
                          return <circle key={dIdx} cx={dx} cy={yPos + 18} r="3" fill="rgba(255,255,255,0.35)" />
                        })}
                        <circle
                          cx={34 + ((pVal - minV) / (maxV - minV)) * 470}
                          cy={yPos + 18}
                          r="6.5"
                          fill="#83c68e"
                          stroke="#ffffff"
                          strokeWidth="1.5"
                        />
                      </g>
                    )
                  })}
                </g>
              )}

              {/* Optional Co-Brand Bar (CORS-safe inline base64 logo) */}
              {hasCoBrand && (
                <g>
                  <rect x="20" y="582" width="500" height="34" rx="2" fill="#0f1f17" stroke="rgba(131,198,142,0.35)" />
                  {brandLogoUri && (
                    <image
                      href={brandLogoUri}
                      x="28"
                      y="587"
                      width="24"
                      height="24"
                      preserveAspectRatio="xMidYMid slice"
                    />
                  )}
                  <text
                    x={brandLogoUri ? '60' : '34'}
                    y="603"
                    fill="#ffffff"
                    fontSize="10"
                    fontWeight="700"
                    fontFamily="Space Mono, monospace"
                  >
                    {[brandName.trim(), brandHandle.trim()].filter(Boolean).join(' · ')}
                  </text>
                  {brandUrl.trim() && (
                    <text
                      x="506"
                      y="603"
                      textAnchor="end"
                      fill="#83c68e"
                      fontSize="8.5"
                      fontFamily="Space Mono, monospace"
                    >
                      {brandUrl.trim().replace(/^https:\/\//i, '').slice(0, 38)}
                    </text>
                  )}
                </g>
              )}

              {/* Mandatory Footer Attribution (preserved even in white-label mode) */}
              <rect x="20" y="622" width="500" height="34" rx="2" fill="#0a0f0c" stroke="rgba(255,255,255,0.12)" />
              <text x="34" y="643" fill="rgba(255,255,255,0.78)" fontSize="9" fontFamily="Space Mono, monospace">
                Powered by Kaskazini Intel · kaskaziniintel.com
              </text>
              <text x="506" y="643" textAnchor="end" fill="#83c68e" fontSize="9" fontWeight="700" fontFamily="Space Mono, monospace">
                {cohort.length} PEER PLAYERS
              </text>
            </svg>
          </div>
        </div>
      )}
    </div>
  )
}
