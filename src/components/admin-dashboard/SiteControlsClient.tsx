'use client'
import React, { useState } from 'react'
import Link from 'next/link'
import {
  NAV_CONTROLS,
  PAGE_CONTROLS,
  SECTION_CONTROLS,
  type SiteControlsState,
} from '@/lib/siteControls'

interface PushedChartSummary {
  id: string
  title: string
  chartType: string
  targetPage: string
  customPath: string | null
  slotPosition: string
  sortOrder: number
  dataMode: 'snapshot' | 'live'
  isPublished: boolean
  sourceEntity: string | null
}

function ToggleRow({
  id,
  label,
  description,
  badge,
  checked,
  onToggle,
}: {
  id: string
  label: string
  description: string
  badge?: string
  checked: boolean
  onToggle: (next: boolean) => void
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-lg border border-[#2a4a3a] bg-[#0d1411] p-4">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={id} className="cursor-pointer text-sm font-semibold text-white">
            {label}
          </label>
          {badge && (
            <span className="rounded bg-[#1a2e22] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#83c68e]">
              {badge}
            </span>
          )}
        </div>
        <p className="mt-1 text-xs text-gray-400">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onToggle(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
          checked
            ? 'border-[#83c68e] bg-[#83c68e]'
            : 'border-white/20 bg-white/10'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-[#0a0f0d] transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  )
}

export default function SiteControlsClient({
  initialControls,
  initialCharts,
}: {
  initialControls: SiteControlsState
  initialCharts: PushedChartSummary[]
}) {
  const [controls, setControls] = useState<SiteControlsState>(initialControls)
  const [charts, setCharts] = useState<PushedChartSummary[]>(initialCharts)
  const [tab, setTab] = useState<'pages' | 'nav' | 'sections' | 'charts' | 'notice'>('pages')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  const [togglingChartId, setTogglingChartId] = useState<string | null>(null)

  const handleSave = async () => {
    setSaving(true)
    setMessage(null)
    try {
      const res = await fetch('/api/admin-dashboard/site-controls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(controls),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        setMessage({ kind: 'err', text: json.error || 'Failed to save changes.' })
        return
      }
      if (json.controls) setControls(json.controls)
      setMessage({ kind: 'ok', text: 'Site visibility updated and live pages refreshed.' })
    } catch {
      setMessage({ kind: 'err', text: 'Network error while saving visibility settings.' })
    } finally {
      setSaving(false)
    }
  }

  const toggleChartPublish = async (chart: PushedChartSummary) => {
    setTogglingChartId(chart.id)
    setMessage(null)
    const nextPublished = !chart.isPublished
    try {
      const res = await fetch('/api/admin-dashboard/push-chart', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: chart.id, isPublished: nextPublished }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        setMessage({ kind: 'err', text: json.error || 'Could not update chart status.' })
        return
      }
      setCharts((prev) =>
        prev.map((c) => (c.id === chart.id ? { ...c, isPublished: nextPublished } : c)),
      )
      setMessage({
        kind: 'ok',
        text: `"${chart.title}" is now ${nextPublished ? 'published' : 'hidden'}.`,
      })
    } catch {
      setMessage({ kind: 'err', text: 'Network error while updating chart.' })
    } finally {
      setTogglingChartId(null)
    }
  }

  const tabs: { key: typeof tab; label: string }[] = [
    { key: 'pages', label: 'Pages & Routes' },
    { key: 'nav', label: 'Menus & Header' },
    { key: 'sections', label: 'Sections & Widgets' },
    { key: 'charts', label: `Pushed Charts (${charts.length})` },
    { key: 'notice', label: 'Site Notice' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2a4a3a] pb-4">
        <div>
          <h1 className="font-display text-4xl uppercase tracking-wider text-white">
            Site Visibility Controls
          </h1>
          <p className="mt-1 font-mono text-xs uppercase tracking-widest text-gray-400">
            Toggle pages, menus, homepage bands, ads, and charts without editing code
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/Kaskazini/globals/site-controls"
            className="rounded border border-[#2a4a3a] bg-[#1a2e22] px-4 py-2 font-mono text-xs uppercase tracking-widest text-[#83c68e] hover:bg-[#21402f]"
          >
            Payload Global
          </Link>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="rounded bg-[#83c68e] px-5 py-2 font-mono text-xs font-bold uppercase tracking-widest text-[#0a0f0d] hover:bg-[#9ddaa8] disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save & Publish'}
          </button>
        </div>
      </div>

      {message && (
        <div
          role={message.kind === 'err' ? 'alert' : 'status'}
          className={`rounded-lg border px-4 py-3 font-mono text-xs ${
            message.kind === 'ok'
              ? 'border-[#83c68e]/50 bg-[#1a2e22] text-[#83c68e]'
              : 'border-red-400/50 bg-red-950/50 text-red-200'
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Visibility control sections">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`rounded border px-4 py-2 font-mono text-xs uppercase tracking-wider transition-colors ${
              tab === t.key
                ? 'border-[#83c68e] bg-[#83c68e] font-bold text-[#0a0f0d]'
                : 'border-[#2a4a3a] bg-[#0d1411] text-gray-300 hover:border-[#83c68e]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'pages' && (
        <div className="grid gap-3 md:grid-cols-2">
          {PAGE_CONTROLS.map((p) => (
            <ToggleRow
              key={p.key}
              id={`page-${p.key}`}
              label={p.label}
              badge={p.path}
              description={p.description}
              checked={controls.pages[p.key] !== false}
              onToggle={(next) =>
                setControls((prev) => ({
                  ...prev,
                  pages: { ...prev.pages, [p.key]: next },
                }))
              }
            />
          ))}
          <p className="md:col-span-2 font-mono text-xs text-gray-500">
            Safety lock: /Kaskazini, /admin-dashboard, /login, /signup, /agent, /readyz, and /api remain always enabled.
          </p>
        </div>
      )}

      {tab === 'nav' && (
        <div className="grid gap-3 md:grid-cols-2">
          {NAV_CONTROLS.map((n) => (
            <ToggleRow
              key={n.key}
              id={`nav-${n.key}`}
              label={n.label}
              description={n.description}
              checked={controls.nav[n.key] !== false}
              onToggle={(next) =>
                setControls((prev) => ({
                  ...prev,
                  nav: { ...prev.nav, [n.key]: next },
                }))
              }
            />
          ))}
        </div>
      )}

      {tab === 'sections' && (
        <div className="grid gap-3 md:grid-cols-2">
          {SECTION_CONTROLS.map((s) => (
            <ToggleRow
              key={s.key}
              id={`sec-${s.key}`}
              label={s.label}
              description={s.description}
              checked={controls.sections[s.key] !== false}
              onToggle={(next) =>
                setControls((prev) => ({
                  ...prev,
                  sections: { ...prev.sections, [s.key]: next },
                }))
              }
            />
          ))}
        </div>
      )}

      {tab === 'charts' && (
        <div className="space-y-3">
          {charts.length === 0 ? (
            <div className="rounded-lg border border-[#2a4a3a] bg-[#0d1411] p-8 text-center">
              <p className="font-mono text-sm text-gray-400">
                No Matrix charts have been pushed to frontend pages yet.
              </p>
              <Link
                href="/admin-dashboard"
                className="mt-4 inline-block rounded bg-[#83c68e] px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#0a0f0d]"
              >
                Open Data Matrix
              </Link>
            </div>
          ) : (
            charts.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#2a4a3a] bg-[#0d1411] p-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-white">{c.title}</span>
                    <span className="rounded bg-[#1a2e22] px-2 py-0.5 font-mono text-[10px] uppercase text-[#83c68e]">
                      {c.chartType}
                    </span>
                    <span className="rounded border border-white/15 px-2 py-0.5 font-mono text-[10px] uppercase text-gray-300">
                      {c.dataMode}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-xs text-gray-400">
                    Page: {c.targetPage === 'custom' ? c.customPath : c.targetPage} · Slot: {c.slotPosition} · Order: {c.sortOrder}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Link
                    href={`/Kaskazini/collections/visuals/${c.id}`}
                    className="font-mono text-xs uppercase text-[#83c68e] hover:underline"
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={c.isPublished}
                    aria-label={`Publish ${c.title}`}
                    disabled={togglingChartId === c.id}
                    onClick={() => toggleChartPublish(c)}
                    className={`rounded px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50 ${
                      c.isPublished
                        ? 'bg-[#83c68e] text-[#0a0f0d]'
                        : 'border border-white/20 bg-white/10 text-gray-300'
                    }`}
                  >
                    {c.isPublished ? 'Live' : 'Hidden'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'notice' && (
        <div className="space-y-4 rounded-lg border border-[#2a4a3a] bg-[#0d1411] p-6">
          <ToggleRow
            id="maintenance-banner-toggle"
            label="Show site-wide notice banner"
            description="Shows a slim announcement strip above the page content on public routes."
            checked={controls.maintenanceBannerEnabled}
            onToggle={(next) =>
              setControls((prev) => ({ ...prev, maintenanceBannerEnabled: next }))
            }
          />
          <div>
            <label
              htmlFor="maintenance-banner-text"
              className="mb-2 block font-mono text-xs uppercase tracking-widest text-gray-400"
            >
              Banner message
            </label>
            <input
              id="maintenance-banner-text"
              type="text"
              maxLength={240}
              value={controls.maintenanceBannerText}
              onChange={(e) =>
                setControls((prev) => ({ ...prev, maintenanceBannerText: e.target.value }))
              }
              placeholder="e.g. Scheduled score maintenance tonight from 11:00 PM EAT."
              className="w-full rounded border border-[#2a4a3a] bg-[#1a2e22] px-4 py-2 font-mono text-sm text-white focus:border-[#83c68e] focus:outline-none"
            />
          </div>
          {controls.updatedByName && (
            <p className="font-mono text-xs text-gray-500">
              Last saved by: {controls.updatedByName}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
