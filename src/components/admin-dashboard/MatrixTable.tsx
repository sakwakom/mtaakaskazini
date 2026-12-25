'use client'
import React, { useState, useEffect, useCallback } from 'react'
import { MatrixEntity } from '@/lib/adminMatrix'
import PushChartModal from './PushChartModal'

interface SavedView {
  id: string
  name: string
  search: string
  filters: Record<string, string>
  sort: string
  visibility: 'shared' | 'private'
  createdByName?: string
  canDelete?: boolean
}

export default function MatrixTable({ entity }: { entity: MatrixEntity }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [sort, setSort] = useState('')
  const [lookups, setLookups] = useState<Record<string, { label: string; value: string }[]>>({})
  const [viewMode, setViewMode] = useState<'table' | 'chart'>('table')
  const [chartType, setChartType] = useState<'bar' | 'pie'>('bar')
  const [savedViews, setSavedViews] = useState<SavedView[]>([])
  const [savingViewOpen, setSavingViewOpen] = useState(false)
  const [newViewName, setNewViewName] = useState('')
  const [newViewVisibility, setNewViewVisibility] = useState<'shared' | 'private'>('shared')
  const [viewStatus, setViewStatus] = useState('')
  const [pushModalOpen, setPushModalOpen] = useState(false)

  const fetchData = () => {
    setLoading(true)
    const params = new URLSearchParams()
    params.set('page', String(page))
    if (search) params.set('q', search)
    if (sort) params.set('sort', sort)
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params.set(`f_${k}`, v)
    })

    fetch(`/api/admin-dashboard/matrix/${entity.slug}?${params.toString()}`)
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false) })
      .catch(() => setLoading(false))
  }

  const loadSavedViews = useCallback(() => {
    fetch(`/api/admin-dashboard/saved-views?entity=${encodeURIComponent(entity.slug)}`)
      .then((r) => (r.ok ? r.json() : { views: [] }))
      .then((json) => {
        if (Array.isArray(json.views)) setSavedViews(json.views)
      })
      .catch(() => {})
  }, [entity.slug])

  useEffect(() => {
    loadSavedViews()
  }, [loadSavedViews])

  const handleSaveView = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = newViewName.trim()
    if (trimmed.length < 2) {
      setViewStatus('Enter a view name (at least 2 characters).')
      return
    }
    setViewStatus('')
    const res = await fetch('/api/admin-dashboard/saved-views', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entitySlug: entity.slug,
        name: trimmed,
        search,
        filters,
        sort,
        visibility: newViewVisibility,
      }),
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) {
      setViewStatus(json.error || 'Could not save view.')
      return
    }
    if (json.view) setSavedViews((prev) => [json.view, ...prev])
    setNewViewName('')
    setSavingViewOpen(false)
    setViewStatus(`Saved "${trimmed}" (${newViewVisibility}).`)
  }

  const handleDeleteView = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    const res = await fetch(`/api/admin-dashboard/saved-views/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
    if (!res.ok) {
      setViewStatus('Could not delete saved view.')
      return
    }
    setSavedViews((prev) => prev.filter((v) => v.id !== id))
  }

  const handleApplyView = (view: SavedView) => {
    setSearch(view.search || '')
    setFilters(view.filters || {})
    setSort(view.sort || '')
    setPage(1)
  }

  useEffect(() => {
    // Fetch options for relation filters
    const relFilters = entity.filters?.filter(f => f.type === 'relation') || []
    relFilters.forEach(f => {
      if (f.relationTo && !lookups[f.field]) {
        fetch(`/api/admin-dashboard/lookups?collection=${f.relationTo}`)
          .then(r => r.json())
          .then(data => setLookups(prev => ({ ...prev, [f.field]: data })))
      }
    })
  }, [entity.slug, entity.filters])

  useEffect(() => {
    fetchData()
  }, [page, filters, entity.slug, sort])

  // Compute chart data based on entity type
  const chartData: Record<string, number> = {}
  if (data?.docs) {
    data.docs.forEach((doc: any) => {
      let key = 'Other'
      if (entity.slug === 'match-events') {
        key = doc.type || 'Unknown'
      } else if (entity.slug === 'cleansheets') {
        key = doc.homeScore === 0 ? 'Home Cleansheet' : 'Away Cleansheet'
      } else if (entity.slug === 'matches') {
        key = doc.status || 'Unknown'
      } else if (doc.gender) {
        key = doc.gender
      } else if (doc.status) {
        key = doc.status
      } else if (doc.type) {
        key = doc.type
      } else if (entity.defaultColumns.length > 0) {
        const val = doc[entity.defaultColumns[0]]
        key = typeof val === 'object' ? val?.name || 'Unknown' : val || 'Unknown'
      }
      
      // Format string
      key = String(key).replace(/-/g, ' ')
      chartData[key] = (chartData[key] || 0) + 1
    })
  }
  const sortedChartData = Object.entries(chartData).sort((a, b) => b[1] - a[1])
  const maxChartVal = Math.max(...Object.values(chartData), 1)

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setPage(1)
    fetchData()
  }

  const handleExport = (format: 'csv' | 'pdf') => {
    const params = new URLSearchParams()
    params.set('format', format)
    if (search) params.set('q', search)
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params.set(`f_${k}`, v)
    })
    window.location.href = `/api/admin-dashboard/matrix/${entity.slug}?${params.toString()}`
  }

  return (
    <div className="space-y-4">
      {/* Saved Views (PostgreSQL-backed, shared across devices) */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2 overflow-x-auto pb-1">
          <span className="text-xs font-mono text-gray-500 uppercase tracking-widest shrink-0">Saved Views:</span>
          {savedViews.length === 0 && <span className="text-xs text-gray-600 italic">No views saved yet.</span>}
          {savedViews.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => handleApplyView(v)}
              title={`${v.visibility === 'shared' ? 'Shared' : 'Private'} view${v.createdByName ? ` by ${v.createdByName}` : ''}`}
              className="group flex items-center gap-2 bg-[#1a2e22] hover:bg-[#21402f] border border-[#2a4a3a] text-[#83c68e] px-3 py-1.5 rounded-full text-xs font-mono whitespace-nowrap transition-colors"
            >
              <span>{v.name}</span>
              <span className="text-[10px] uppercase text-gray-400">
                {v.visibility === 'private' ? 'priv' : 'team'}
              </span>
              {v.canDelete && (
                <span
                  role="button"
                  tabIndex={0}
                  aria-label={`Delete saved view ${v.name}`}
                  onClick={(e) => handleDeleteView(e, v.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') handleDeleteView(e as any, v.id)
                  }}
                  className="opacity-70 group-hover:opacity-100 hover:text-red-400 font-bold ml-1 transition-opacity"
                >
                  &times;
                </span>
              )}
            </button>
          ))}
        </div>

        {savingViewOpen && (
          <form onSubmit={handleSaveView} className="flex flex-wrap items-center gap-2 rounded-lg border border-[#2a4a3a] bg-[#0d1411] p-3">
            <input
              type="text"
              aria-label="Saved view name"
              placeholder='View name (e.g. "Gor Mahia Goals")'
              value={newViewName}
              onChange={(e) => setNewViewName(e.target.value)}
              className="min-w-[200px] flex-1 rounded border border-[#2a4a3a] bg-[#1a2e22] px-3 py-1.5 font-mono text-xs text-white focus:border-[#83c68e] focus:outline-none"
            />
            <select
              aria-label="View visibility"
              value={newViewVisibility}
              onChange={(e) => setNewViewVisibility(e.target.value as 'shared' | 'private')}
              className="rounded border border-[#2a4a3a] bg-[#1a2e22] px-3 py-1.5 font-mono text-xs text-white"
            >
              <option value="shared">Shared with team</option>
              <option value="private">Private (only me)</option>
            </select>
            <button
              type="submit"
              className="rounded bg-[#83c68e] px-3 py-1.5 font-mono text-xs font-bold uppercase text-[#0a0f0d]"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setSavingViewOpen(false)}
              className="rounded border border-white/20 px-3 py-1.5 font-mono text-xs uppercase text-gray-300"
            >
              Cancel
            </button>
          </form>
        )}
        {viewStatus && <p className="font-mono text-xs text-[#83c68e]">{viewStatus}</p>}
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center bg-[#0d1411] p-4 border border-[#2a4a3a] rounded-lg">
        <div className="flex flex-wrap gap-3 sm:gap-4 w-full sm:w-auto flex-1 items-center">
          <form onSubmit={handleSearchSubmit} className="w-full sm:w-auto sm:flex-1 sm:min-w-[200px]">
            <input
              type="text"
              placeholder={`Search ${entity.name.toLowerCase()}...`}
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full max-w-sm bg-[#1a2e22] border border-[#2a4a3a] text-white px-4 py-2 rounded focus:outline-none focus:border-[#83c68e] font-mono text-sm"
            />
          </form>
          
          {/* Sort Dropdown */}
          <select
            value={sort}
            onChange={e => setSort(e.target.value)}
            className="bg-[#1a2e22] border border-[#2a4a3a] text-white px-4 py-2 rounded focus:outline-none focus:border-[#83c68e] font-mono text-sm"
          >
            <option value="">Sort by...</option>
            <option value="-createdAt">Newest First</option>
            <option value="createdAt">Oldest First</option>
            {entity.defaultColumns.map(col => (
              <React.Fragment key={col}>
                <option value={col}>{col} (A-Z)</option>
                <option value={`-${col}`}>{col} (Z-A)</option>
              </React.Fragment>
            ))}
          </select>

          {/* Dynamic Filters */}
          {entity.filters?.map(f => {
            if (f.type === 'select') {
              return (
                <select
                  key={f.field}
                  value={filters[f.field] || ''}
                  onChange={e => { setPage(1); setFilters(prev => ({ ...prev, [f.field]: e.target.value })) }}
                  className="bg-[#1a2e22] border border-[#2a4a3a] text-white px-4 py-2 rounded focus:outline-none focus:border-[#83c68e] font-mono text-sm"
                >
                  <option value="">All {f.label}</option>
                  {f.options?.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              )
            }
            if (f.type === 'date') {
              return (
                <input
                  key={f.field}
                  type="date"
                  title={f.label}
                  value={filters[`${f.field}_gte`] || ''}
                  onChange={e => { setPage(1); setFilters(prev => ({ ...prev, [`${f.field}_gte`]: e.target.value })) }}
                  className="bg-[#1a2e22] border border-[#2a4a3a] text-white px-4 py-2 rounded focus:outline-none focus:border-[#83c68e] font-mono text-sm"
                />
              )
            }
            if (f.type === 'number') {
              return (
                <input
                  key={f.field}
                  type="number"
                  placeholder={`Min ${f.label}`}
                  value={filters[`${f.field}_gte`] || ''}
                  onChange={e => { setPage(1); setFilters(prev => ({ ...prev, [`${f.field}_gte`]: e.target.value })) }}
                  className="bg-[#1a2e22] border border-[#2a4a3a] text-white px-4 py-2 rounded focus:outline-none focus:border-[#83c68e] font-mono text-sm w-32"
                />
              )
            }
            if (f.type === 'relation') {
              const opts = lookups[f.field] || []
              return (
                <select
                  key={f.field}
                  value={filters[f.field] || ''}
                  onChange={e => { setPage(1); setFilters(prev => ({ ...prev, [f.field]: e.target.value })) }}
                  className="w-full sm:w-auto sm:max-w-[200px] bg-[#1a2e22] border border-[#2a4a3a] text-white px-4 py-2 rounded focus:outline-none focus:border-[#83c68e] font-mono text-sm"
                >
                  <option value="">All {f.label}</option>
                  {opts.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              )
            }
            return null
          })}
        </div>
        
        <div className="flex flex-wrap gap-2 items-center w-full sm:w-auto">
          <div className="flex bg-[#1a2e22] rounded-lg border border-[#2a4a3a] overflow-hidden">
            <button
              onClick={() => setViewMode('table')}
              className={`px-4 py-2 text-xs font-mono uppercase transition-colors ${viewMode === 'table' ? 'bg-[#83c68e] text-[#0a0f0d] font-bold' : 'text-gray-400 hover:text-white'}`}
            >
              Table
            </button>
            <button
              onClick={() => setViewMode('chart')}
              className={`px-4 py-2 text-xs font-mono uppercase transition-colors ${viewMode === 'chart' ? 'bg-[#83c68e] text-[#0a0f0d] font-bold' : 'text-gray-400 hover:text-white'}`}
            >
              Chart
            </button>
          </div>

          {viewMode === 'chart' && (
            <div className="flex bg-[#1a2e22] rounded-lg border border-[#2a4a3a] overflow-hidden ml-2">
              <button
                onClick={() => setChartType('bar')}
                className={`px-4 py-2 text-xs font-mono uppercase transition-colors ${chartType === 'bar' ? 'bg-[#83c68e] text-[#0a0f0d] font-bold' : 'text-gray-400 hover:text-white'}`}
              >
                Bar
              </button>
              <button
                onClick={() => setChartType('pie')}
                className={`px-4 py-2 text-xs font-mono uppercase transition-colors ${chartType === 'pie' ? 'bg-[#83c68e] text-[#0a0f0d] font-bold' : 'text-gray-400 hover:text-white'}`}
              >
                Pie
              </button>
            </div>
          )}
          
          <button
            type="button"
            onClick={() => setSavingViewOpen((v) => !v)}
            className="bg-[#1a2e22] text-[#83c68e] border border-[#2a4a3a] font-bold uppercase tracking-wider text-xs px-4 py-3 rounded hover:bg-[#21402f] transition-colors whitespace-nowrap"
          >
            Save View
          </button>
          <button
            type="button"
            onClick={() => setPushModalOpen(true)}
            className="bg-[#1a2e22] text-white border border-[#83c68e] font-bold uppercase tracking-wider text-xs px-4 py-3 rounded hover:bg-[#21402f] transition-colors whitespace-nowrap"
          >
            Push to Frontend
          </button>
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="bg-[#83c68e] text-[#0a0f0d] font-bold uppercase tracking-wider text-xs px-6 py-3 rounded hover:bg-[#9ddaa8] transition-colors whitespace-nowrap"
          >
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => handleExport('pdf')}
            className="bg-[#2a4a3a] text-[#83c68e] border border-[#83c68e] font-bold uppercase tracking-wider text-xs px-6 py-3 rounded hover:bg-[#1a2e22] transition-colors whitespace-nowrap"
          >
            Export PDF
          </button>
        </div>
      </div>

      {/* Chart View */}
      {viewMode === 'chart' && (
        <div className="bg-[#0d1411] border border-[#2a4a3a] rounded-lg p-6 space-y-6">
          <div>
            <h3 className="text-white font-bold text-sm mb-1">Distribution Overview</h3>
            <p className="text-gray-500 text-xs">Based on current filters and page. Max: {maxChartVal}.</p>
          </div>
          
          {chartType === 'pie' ? (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-12 py-4">
              <svg viewBox="0 0 36 36" className="w-44 h-44 sm:w-56 sm:h-56 -rotate-90 shrink-0">
                <circle cx="18" cy="18" r="15.915" fill="transparent" stroke="#1a2e22" strokeWidth="4" />
                {(() => {
                  const total = sortedChartData.reduce((acc, [, c]) => acc + c, 0) || 1
                  let currentOffset = 0
                  const colors = ['#83c68e', '#3b82f6', '#a855f7', '#ec4899', '#eab308', '#14b8a6', '#f97316']
                  return sortedChartData.map(([label, count], i) => {
                    const pct = (count / total) * 100
                    const offset = currentOffset
                    currentOffset += pct
                    return (
                      <circle key={label} cx="18" cy="18" r="15.915" fill="transparent" stroke={colors[i % colors.length]} strokeWidth="4" strokeDasharray={`${pct} ${100 - pct}`} strokeDashoffset={100 - offset} className="transition-all duration-500" />
                    )
                  })
                })()}
              </svg>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-4">
                {sortedChartData.map(([label, count], i) => {
                  const colors = ['#83c68e', '#3b82f6', '#a855f7', '#ec4899', '#eab308', '#14b8a6', '#f97316']
                  return (
                    <div key={label} className="flex items-center justify-between text-xs font-mono gap-6">
                      <div className="flex items-center gap-2 text-gray-400 capitalize">
                        <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: colors[i % colors.length] }} />
                        <span className="truncate max-w-[150px]">{label}</span>
                      </div>
                      <span className="text-white font-bold">{count}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {sortedChartData.length === 0 && <p className="text-gray-500 text-sm font-mono">No data to display.</p>}
            {sortedChartData.map(([label, count]) => {
              const pct = (count / maxChartVal) * 100
              return (
                <div key={label} className="space-y-1 group">
                  <div className="flex justify-between text-xs text-gray-300 font-mono">
                    <span className="capitalize">{label}</span>
                    <span className="text-[#83c68e] font-bold">{count}</span>
                  </div>
                  <div className="h-3 bg-[#1a2e22] rounded-full overflow-hidden w-full relative">
                    <div 
                      className="h-full bg-[#83c68e] rounded-full transition-all duration-500 ease-out group-hover:bg-[#9ddaa8]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
              })}
            </div>
          )}
        </div>
      )}

      {/* Table View */}
      {viewMode === 'table' && (
      <div className="bg-[#0d1411] border border-[#2a4a3a] rounded-lg overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-[#1a2e22] text-[#83c68e] font-mono uppercase text-xs tracking-wider">
            <tr>
              {entity.defaultColumns.map(col => (
                <th key={col} className="px-4 py-3 capitalize">{col.replace(/([A-Z])/g, ' $1')}</th>
              ))}
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2a4a3a]">
            {loading && !data ? (
               <tr><td colSpan={entity.defaultColumns.length + 1} className="px-4 py-8 text-center text-gray-500 font-mono animate-pulse">Loading data...</td></tr>
            ) : data?.docs?.length === 0 ? (
              <tr><td colSpan={entity.defaultColumns.length + 1} className="px-4 py-8 text-center text-gray-500 font-mono">No records found.</td></tr>
            ) : (
              data?.docs?.map((doc: any) => (
                <tr key={doc.id} className="hover:bg-[#16221b] transition-colors">
                  {entity.defaultColumns.map(col => {
                    let val = doc[col]
                    if (val && typeof val === 'object') {
                      val = val.name || val.title || val.id || JSON.stringify(val)
                    }
                    if (typeof val === 'boolean') val = val ? 'Yes' : 'No'
                    if (val === null || val === undefined) val = '-'
                    
                    return (
                      <td key={col} className="px-4 py-3 text-gray-300 max-w-[300px] truncate">
                        {String(val)}
                      </td>
                    )
                  })}
                  <td className="px-4 py-3 text-right">
                    <a
                      href={
                        entity.slug === 'match-events'
                          ? `/Kaskazini/collections/matches/${doc._originalMatchId}`
                          : `/Kaskazini/collections/${entity.collection}/${doc.id}`
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#83c68e] hover:underline text-xs font-bold uppercase"
                    >
                      Edit &rarr;
                    </a>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      )}

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="flex flex-wrap justify-between items-center gap-3 bg-[#0d1411] p-4 border border-[#2a4a3a] rounded-lg">
          <span className="text-gray-500 text-sm font-mono">
            Page {data.page} of {data.totalPages} ({data.totalDocs} records)
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-4 py-2 bg-[#1a2e22] text-[#83c68e] text-sm font-medium rounded disabled:opacity-50 hover:bg-[#21402f] transition-colors border border-[#2a4a3a]"
            >
              Previous
            </button>
            <button
              onClick={() => setPage(p => Math.min(data.totalPages, p + 1))}
              disabled={page === data.totalPages}
              className="px-4 py-2 bg-[#1a2e22] text-[#83c68e] text-sm font-medium rounded disabled:opacity-50 hover:bg-[#21402f] transition-colors border border-[#2a4a3a]"
            >
              Next
            </button>
          </div>
        </div>
      )}

      <PushChartModal
        open={pushModalOpen}
        onClose={() => setPushModalOpen(false)}
        entitySlug={entity.slug}
        entityName={entity.name}
        defaultColumns={entity.defaultColumns}
        defaultChartType={chartType}
        rows={Array.isArray(data?.docs) ? data.docs : []}
        search={search}
        filters={filters}
        sort={sort}
      />
    </div>
  )
}