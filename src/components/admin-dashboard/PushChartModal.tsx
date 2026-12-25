'use client'
import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  CHART_SLOT_POSITIONS,
  CHART_TARGET_PAGES,
  PUSHABLE_CHART_TYPES,
  SAFE_LIVE_CHART_ENTITIES,
  aggregateRowsToCsv,
  type ChartDataMode,
  type ChartSlotPosition,
  type ChartTargetPage,
  type PushableChartType,
} from '@/lib/matrixCharts'

interface PushChartModalProps {
  open: boolean
  onClose: () => void
  entitySlug: string
  entityName: string
  defaultColumns: string[]
  defaultChartType: 'bar' | 'pie'
  rows: Record<string, unknown>[]
  search: string
  filters: Record<string, string>
  sort: string
}

export default function PushChartModal({
  open,
  onClose,
  entitySlug,
  entityName,
  defaultColumns,
  defaultChartType,
  rows,
  search,
  filters,
  sort,
}: PushChartModalProps) {
  const canUseLive = SAFE_LIVE_CHART_ENTITIES.has(entitySlug)
  const groupOptions = useMemo(() => {
    const base = ['status', 'type', 'stage', 'gender', 'position', 'category', ...defaultColumns]
    return Array.from(new Set(base.filter(Boolean)))
  }, [defaultColumns])

  const [title, setTitle] = useState(`${entityName} Breakdown`)
  const [chartType, setChartType] = useState<PushableChartType>(defaultChartType)
  const [targetPage, setTargetPage] = useState<ChartTargetPage>('home')
  const [customPath, setCustomPath] = useState('')
  const [slotPosition, setSlotPosition] = useState<ChartSlotPosition>('middle')
  const [sortOrder, setSortOrder] = useState(0)
  const [dataMode, setDataMode] = useState<ChartDataMode>(canUseLive ? 'live' : 'snapshot')
  const [groupBy, setGroupBy] = useState(groupOptions[0] || '')
  const [caption, setCaption] = useState('')
  const [source, setSource] = useState('Kaskazini Intel Data Matrix')
  const [isPublished, setIsPublished] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<{ id: string; targetPath: string; editUrl: string } | null>(null)

  const previewCsv = useMemo(
    () =>
      aggregateRowsToCsv(rows, {
        groupBy: groupBy || undefined,
        categoryLabel: groupBy ? groupBy.replace(/([A-Z])/g, ' $1') : 'Category',
        valueLabel: 'Count',
      }),
    [rows, groupBy],
  )

  if (!open) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setResult(null)
    if (!previewCsv) {
      setError('No chart data rows are available under the current filter.')
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch('/api/admin-dashboard/push-chart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          chartType,
          targetPage,
          customPath: targetPage === 'custom' ? customPath : undefined,
          slotPosition,
          sortOrder,
          dataMode,
          isPublished,
          caption,
          source,
          xLabel: groupBy || 'Category',
          yLabel: 'Count',
          chartData: previewCsv,
          sourceEntity: entitySlug,
          groupBy,
          search,
          filters,
          sort,
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(json.error || 'Could not push chart to frontend.')
        return
      }
      setResult({ id: json.id, targetPath: json.targetPath, editUrl: json.editUrl })
    } catch {
      setError('Network error while pushing chart.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="push-chart-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-[#2a4a3a] bg-[#0d1411] p-6 text-white shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-4 border-b border-[#2a4a3a] pb-3">
          <div>
            <h2 id="push-chart-title" className="font-display text-2xl uppercase tracking-wider text-white">
              Push Chart to Frontend
            </h2>
            <p className="mt-1 font-mono text-xs text-gray-400">
              Source: {entityName} ({rows.length} rows on current view)
            </p>
          </div>
          <button
            type="button"
            aria-label="Close push chart dialog"
            onClick={onClose}
            className="rounded border border-[#2a4a3a] px-2.5 py-1 font-mono text-xs text-gray-300 hover:text-white"
          >
            Close
          </button>
        </div>

        {result ? (
          <div className="space-y-4 py-4">
            <div className="rounded border border-[#83c68e]/50 bg-[#1a2e22] p-4 font-mono text-xs text-[#83c68e]">
              Chart pushed successfully! Target page: <strong>{result.targetPath}</strong>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href={result.targetPath}
                className="rounded bg-[#83c68e] px-4 py-2 font-mono text-xs font-bold uppercase text-[#0a0f0d]"
              >
                View Target Page
              </Link>
              <Link
                href={result.editUrl}
                className="rounded border border-[#2a4a3a] bg-[#1a2e22] px-4 py-2 font-mono text-xs uppercase text-[#83c68e]"
              >
                Edit in Payload
              </Link>
              <button
                type="button"
                onClick={() => {
                  setResult(null)
                  onClose()
                }}
                className="rounded border border-white/20 px-4 py-2 font-mono text-xs uppercase text-gray-300"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div role="alert" className="rounded border border-red-400/50 bg-red-950/50 px-3 py-2 font-mono text-xs text-red-200">
                {error}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="pc-title" className="mb-1 block font-mono text-xs uppercase text-gray-400">
                  Chart title
                </label>
                <input
                  id="pc-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded border border-[#2a4a3a] bg-[#1a2e22] px-3 py-2 font-mono text-sm text-white focus:border-[#83c68e] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="pc-type" className="mb-1 block font-mono text-xs uppercase text-gray-400">
                  Chart type
                </label>
                <select
                  id="pc-type"
                  value={chartType}
                  onChange={(e) => setChartType(e.target.value as PushableChartType)}
                  className="w-full rounded border border-[#2a4a3a] bg-[#1a2e22] px-3 py-2 font-mono text-sm text-white"
                >
                  {PUSHABLE_CHART_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t.charAt(0).toUpperCase() + t.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="pc-group" className="mb-1 block font-mono text-xs uppercase text-gray-400">
                  Group by field
                </label>
                <select
                  id="pc-group"
                  value={groupBy}
                  onChange={(e) => setGroupBy(e.target.value)}
                  className="w-full rounded border border-[#2a4a3a] bg-[#1a2e22] px-3 py-2 font-mono text-sm text-white"
                >
                  {groupOptions.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="pc-target" className="mb-1 block font-mono text-xs uppercase text-gray-400">
                  Target page
                </label>
                <select
                  id="pc-target"
                  value={targetPage}
                  onChange={(e) => setTargetPage(e.target.value as ChartTargetPage)}
                  className="w-full rounded border border-[#2a4a3a] bg-[#1a2e22] px-3 py-2 font-mono text-sm text-white"
                >
                  {CHART_TARGET_PAGES.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="pc-slot" className="mb-1 block font-mono text-xs uppercase text-gray-400">
                  Slot position
                </label>
                <select
                  id="pc-slot"
                  value={slotPosition}
                  onChange={(e) => setSlotPosition(e.target.value as ChartSlotPosition)}
                  className="w-full rounded border border-[#2a4a3a] bg-[#1a2e22] px-3 py-2 font-mono text-sm text-white"
                >
                  {CHART_SLOT_POSITIONS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              {targetPage === 'custom' && (
                <div className="sm:col-span-2">
                  <label htmlFor="pc-custom-path" className="mb-1 block font-mono text-xs uppercase text-gray-400">
                    Custom public path
                  </label>
                  <input
                    id="pc-custom-path"
                    type="text"
                    required
                    placeholder="/sports/football"
                    value={customPath}
                    onChange={(e) => setCustomPath(e.target.value)}
                    className="w-full rounded border border-[#2a4a3a] bg-[#1a2e22] px-3 py-2 font-mono text-sm text-white"
                  />
                </div>
              )}

              <div>
                <label htmlFor="pc-mode" className="mb-1 block font-mono text-xs uppercase text-gray-400">
                  Data mode
                </label>
                <select
                  id="pc-mode"
                  value={dataMode}
                  onChange={(e) => setDataMode(e.target.value as ChartDataMode)}
                  className="w-full rounded border border-[#2a4a3a] bg-[#1a2e22] px-3 py-2 font-mono text-sm text-white"
                >
                  <option value="snapshot">Snapshot (fixed CSV)</option>
                  {canUseLive && <option value="live">Live (auto-updates from DB)</option>}
                </select>
                {!canUseLive && (
                  <p className="mt-1 font-mono text-[10px] text-amber-300">
                    Snapshot only for this entity (protects private records).
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="pc-order" className="mb-1 block font-mono text-xs uppercase text-gray-400">
                  Sort order
                </label>
                <input
                  id="pc-order"
                  type="number"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
                  className="w-full rounded border border-[#2a4a3a] bg-[#1a2e22] px-3 py-2 font-mono text-sm text-white"
                />
              </div>

              <div>
                <label htmlFor="pc-source" className="mb-1 block font-mono text-xs uppercase text-gray-400">
                  Source attribution
                </label>
                <input
                  id="pc-source"
                  type="text"
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  className="w-full rounded border border-[#2a4a3a] bg-[#1a2e22] px-3 py-2 font-mono text-sm text-white"
                />
              </div>

              <div>
                <label htmlFor="pc-caption" className="mb-1 block font-mono text-xs uppercase text-gray-400">
                  Caption (optional)
                </label>
                <input
                  id="pc-caption"
                  type="text"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="w-full rounded border border-[#2a4a3a] bg-[#1a2e22] px-3 py-2 font-mono text-sm text-white"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 font-mono text-xs text-gray-300">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="accent-[#83c68e]"
              />
              Publish immediately on the target page
            </label>

            <div>
              <p className="mb-1 font-mono text-[10px] uppercase tracking-widest text-gray-500">
                CSV Preview
              </p>
              <pre className="max-h-28 overflow-auto rounded border border-[#2a4a3a] bg-black/40 p-2 font-mono text-[11px] text-[#83c68e]">
                {previewCsv || 'No data rows available.'}
              </pre>
            </div>

            <div className="flex justify-end gap-3 border-t border-[#2a4a3a] pt-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded border border-white/20 px-4 py-2 font-mono text-xs uppercase text-gray-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !previewCsv}
                className="rounded bg-[#83c68e] px-5 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#0a0f0d] hover:bg-[#9ddaa8] disabled:opacity-50"
              >
                {submitting ? 'Pushing...' : 'Push Chart'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
