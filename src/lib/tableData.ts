/**
 * tableData.ts
 * Turns text pasted into the article "Table" block into rows and columns. Accepts what
 * Excel and Google Sheets copy (tab separated) or CSV. Limits the size and makes every
 * row the same width.
 */
import { parseCsv } from './csv'

export type ParsedTable = { ok: true; rows: string[][] } | { ok: false; error: string }

const MAX_ROWS = 200
const MAX_COLS = 12

export function parseTable(text: string): ParsedTable {
  const t = (text ?? '').replace(/^\uFEFF/, '').trim()
  if (!t)
    return {
      ok: false,
      error: 'Paste the table data (copy cells from Excel or Sheets, or paste CSV).',
    }

  const lines = t.split(/\r?\n/)
  let rows: string[][] = lines[0].includes('\t')
    ? lines.map((l) => l.split('\t').map((c) => c.trim())).filter((r) => r.some((c) => c !== ''))
    : parseCsv(t).map((r) => r.map((c) => c.trim()))

  if (rows.length === 0) return { ok: false, error: 'No rows found.' }
  if (rows.length > MAX_ROWS) return { ok: false, error: `Too many rows (max ${MAX_ROWS}).` }
  const width = Math.max(...rows.map((r) => r.length))
  if (width < 1 || width > MAX_COLS)
    return { ok: false, error: `Use between 1 and ${MAX_COLS} columns.` }
  rows = rows.map((r) => [...r, ...Array(width - r.length).fill('')])
  return { ok: true, rows }
}
