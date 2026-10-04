/**
 * visualData.ts
 * Shared helpers for data visuals:
 *  - parseChartData(): turns the CSV an editor pastes into chart-ready data, with clear errors
 *  - PALETTE: the colours used by every chart (site and newsletter)
 *  - populatedVisuals(): pulls the loaded visuals out of an article
 */
import type { Article, Visual } from '@/payload-types'
import { parseCsv } from './csv'

export type ChartKind = 'line' | 'bar' | 'pie' | 'doughnut' | 'scatter'
export type Series = { label: string; data: number[] }
export type ScatterPoint = { x: number; y: number; label?: string }
export type ParsedChart =
  | { ok: true; kind: ChartKind; labels: string[]; series: Series[]; points: ScatterPoint[] }
  | { ok: false; error: string }

export const PALETTE = [
  '#0a7cff',
  '#e63946',
  '#2a9d8f',
  '#f4a261',
  '#6a4c93',
  '#1d3557',
  '#8d6e63',
  '#00897b',
]

const MAX_ROWS = 500
const MAX_SERIES = 8

const toNum = (s: string | undefined) => {
  const t = (s ?? '').replace(/[,\s]/g, '')
  return t === '' ? NaN : Number(t)
}

/**
 * CSV layout:
 *  line / bar / pie / doughnut:  first column = labels, other columns = one series each
 *      Month,Goals,Assists
 *      Aug,12,5
 *  scatter:  x,y and an optional third label column
 *      x,y,label
 *      3.1,450000,Gor Mahia
 */
export function parseChartData(kind: ChartKind, csv: string): ParsedChart {
  const table = parseCsv(csv || '')
  if (table.length < 2) return { ok: false, error: 'Paste a header row and at least one data row.' }
  if (table.length - 1 > MAX_ROWS) return { ok: false, error: `Too many rows (max ${MAX_ROWS}).` }

  const header = table[0].map((h) => h.trim())
  const body = table.slice(1)
  if (header.length < 2) return { ok: false, error: 'Need at least two columns.' }

  if (kind === 'scatter') {
    const points: ScatterPoint[] = []
    for (let i = 0; i < body.length; i++) {
      const x = toNum(body[i][0])
      const y = toNum(body[i][1])
      if (Number.isNaN(x) || Number.isNaN(y))
        return { ok: false, error: `Row ${i + 2}: x and y must be numbers.` }
      points.push({ x, y, label: (body[i][2] ?? '').trim() || undefined })
    }
    return { ok: true, kind, labels: [], series: [], points }
  }

  const seriesCols = header.slice(1, 1 + MAX_SERIES)
  const labels = body.map((r) => (r[0] ?? '').trim())
  const series: Series[] = seriesCols.map((label, c) => ({
    label: label || `Series ${c + 1}`,
    data: [],
  }))

  for (let i = 0; i < body.length; i++) {
    for (let c = 0; c < series.length; c++) {
      const n = toNum(body[i][c + 1])
      if (Number.isNaN(n))
        return {
          ok: false,
          error: `Row ${i + 2}, column "${series[c].label}": "${body[i][c + 1] ?? ''}" is not a number.`,
        }
      series[c].data.push(n)
    }
  }
  return { ok: true, kind, labels, series, points: [] }
}

export function populatedVisuals(a: Article): Visual[] {
  return (a.visuals ?? []).filter((v): v is Visual => typeof v === 'object' && v !== null)
}
