/**
 * VisualChart.tsx (client component)
 * The interactive chart readers see: line, bar, pie, doughnut or scatter (Chart.js).
 * Readers can click a point or bar to see its exact value, click the legend to hide a
 * series, open the data as a table, and download the CSV behind the story.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
'use client'
import { useState } from 'react'
import { Chart as ChartJS, registerables } from 'chart.js'
import { Chart } from 'react-chartjs-2'
import { PALETTE, type ChartKind, type ScatterPoint, type Series } from '@/lib/visualData'

ChartJS.register(...registerables)

type Props = {
  kind: ChartKind
  labels: string[]
  series: Series[]
  points: ScatterPoint[]
  xLabel?: string | null
  yLabel?: string | null
  csv: string
  title: string
  alt?: string | null
}

const fmt = (n: number) => n.toLocaleString('en-KE')

export function VisualChart({
  kind,
  labels,
  series,
  points,
  xLabel,
  yLabel,
  csv,
  title,
  alt,
}: Props) {
  const [sel, setSel] = useState<string | null>(null)
  const [table, setTable] = useState(false)
  const round = kind === 'pie' || kind === 'doughnut'

  const data: any =
    kind === 'scatter'
      ? {
          datasets: [
            {
              label: yLabel || 'Data',
              data: points,
              backgroundColor: PALETTE[0],
              pointRadius: 5,
              pointHoverRadius: 8,
            },
          ],
        }
      : round
        ? {
            labels,
            datasets: [
              {
                label: series[0].label,
                data: series[0].data,
                backgroundColor: labels.map((_, i) => PALETTE[i % PALETTE.length]),
              },
            ],
          }
        : {
            labels,
            datasets: series.map((s, i) => ({
              label: s.label,
              data: s.data,
              borderColor: PALETTE[i % PALETTE.length],
              backgroundColor: PALETTE[i % PALETTE.length],
              tension: 0.25,
              pointRadius: 4,
              pointHoverRadius: 8,
            })),
          }

  const options: any = {
    responsive: true,
    maintainAspectRatio: false,
    onClick: (_e: unknown, els: { datasetIndex: number; index: number }[]) => {
      if (!els.length) return
      const { datasetIndex: d, index: i } = els[0]
      if (kind === 'scatter') {
        const p = points[i]
        setSel(`${p.label ? `${p.label}: ` : ''}${xLabel || 'x'} ${p.x}, ${yLabel || 'y'} ${p.y}`)
      } else if (round) {
        const total = series[0].data.reduce((a, b) => a + b, 0)
        const v = series[0].data[i]
        setSel(`${labels[i]}: ${fmt(v)}${total ? ` (${((v / total) * 100).toFixed(1)}%)` : ''}`)
      } else {
        const s = series[d]
        setSel(`${s.label} · ${labels[i]}: ${fmt(s.data[i])}`)
      }
    },
    plugins: { legend: { position: 'bottom', display: round || series.length > 1 } },
    scales: round
      ? undefined
      : {
          x: { title: { display: !!xLabel, text: xLabel ?? '' } },
          y: { beginAtZero: kind === 'bar', title: { display: !!yLabel, text: yLabel ?? '' } },
        },
  }

  function download() {
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'data'}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const btn = 'kicker border border-ink px-3 py-2 hover:bg-ink hover:text-white'

  return (
    <div>
      <div className="relative h-72 sm:h-96" role="img" aria-label={alt || title}>
        <Chart type={kind} data={data} options={options} />
      </div>

      <p className="kicker mt-3 min-h-[2.5rem] border-t border-rule pt-2">
        {sel ?? <span className="text-neutral-500">Click a point or bar for the exact value.</span>}
      </p>

      <div className="mt-2 flex flex-wrap gap-2">
        <button onClick={() => setTable(!table)} className={btn} aria-expanded={table}>
          {table ? 'Hide data table' : 'View data table'}
        </button>
        <button onClick={download} className={btn}>
          Download data (CSV)
        </button>
      </div>

      {table && (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink text-left">
                {kind === 'scatter' ? (
                  <>
                    <th className="py-1 pr-3">{xLabel || 'x'}</th>
                    <th className="py-1 pr-3">{yLabel || 'y'}</th>
                    <th className="py-1">Label</th>
                  </>
                ) : (
                  <>
                    <th className="py-1 pr-3" />
                    {series.map((s) => (
                      <th key={s.label} className="py-1 pr-3">
                        {s.label}
                      </th>
                    ))}
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {kind === 'scatter'
                ? points.map((p, i) => (
                    <tr key={i} className="border-b border-rule">
                      <td className="py-1 pr-3">{fmt(p.x)}</td>
                      <td className="py-1 pr-3">{fmt(p.y)}</td>
                      <td className="py-1">{p.label ?? ''}</td>
                    </tr>
                  ))
                : labels.map((l, i) => (
                    <tr key={i} className="border-b border-rule">
                      <td className="py-1 pr-3 font-bold">{l}</td>
                      {series.map((s) => (
                        <td key={s.label} className="py-1 pr-3">
                          {fmt(s.data[i])}
                        </td>
                      ))}
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
