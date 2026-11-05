'use client'
import { useState, useEffect } from 'react'
import { Chart as ChartJS, registerables } from 'chart.js'
import { Chart } from 'react-chartjs-2'

ChartJS.register(...registerables)

const PALETTE = ['#0a7cff', '#e63946', '#2a9d8f', '#f4a261', '#6a4c93', '#1d3557']

type Props = {
  kind: any
  labels: string[]
  series: any[]
  points: any[]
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
  const [isDark, setIsDark] = useState(false)

  useEffect(() => {
    const checkTheme = () => setIsDark(document.documentElement.classList.contains('dark'))
    checkTheme()
    const observer = new MutationObserver(checkTheme)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  const round = kind === 'pie' || kind === 'doughnut'

  const gridColor = isDark ? '#27362E' : '#d9d9d9'
  const textColor = isDark ? '#8FA397' : '#666666'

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
                borderWidth: 0,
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
        // FIXED: explicitly typed a and b as numbers
        const total = (series[0].data as number[]).reduce((a: number, b: number) => a + b, 0)
        const v = series[0].data[i]
        setSel(`${labels[i]}: ${fmt(v)}${total ? ` (${((v / total) * 100).toFixed(1)}%)` : ''}`)
      } else {
        const s = series[d]
        setSel(`${s.label} · ${labels[i]}: ${fmt(s.data[i])}`)
      }
    },
    plugins: {
      legend: {
        position: 'bottom',
        display: round || series.length > 1,
        labels: { color: textColor, font: { family: "'Space Mono', monospace", size: 12 } },
      },
    },
    scales: round
      ? undefined
      : {
          x: {
            grid: { color: gridColor, drawBorder: false },
            ticks: { color: textColor, font: { family: "'Space Mono', monospace", size: 10 } },
            title: { display: !!xLabel, text: xLabel ?? '', color: textColor },
          },
          y: {
            beginAtZero: kind === 'bar',
            grid: { color: gridColor, drawBorder: false, borderDash: [4, 4] },
            ticks: { color: textColor, font: { family: "'Space Mono', monospace", size: 10 } },
            title: { display: !!yLabel, text: yLabel ?? '', color: textColor },
          },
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

  const btn =
    'font-mono text-xs uppercase border border-rule px-3 py-1.5 rounded hover:border-accent hover:text-accent transition-all bg-paper text-text'

  return (
    <div>
      <div className="relative h-72 sm:h-96" role="img" aria-label={alt || title}>
        <Chart type={kind} data={data} options={options} />
      </div>

      <p className="font-mono text-xs mt-4 min-h-[2.5rem] border-t border-rule pt-3 text-text">
        {sel ?? <span className="text-neutral-500">Click a point or bar for the exact value.</span>}
      </p>

      <div className="mt-3 flex flex-wrap gap-3">
        <button onClick={() => setTable(!table)} className={btn} aria-expanded={table}>
          {table ? 'Hide data table' : 'View data table'}
        </button>
        <button onClick={download} className={btn}>
          Download CSV
        </button>
      </div>

      {table && (
        <div className="mt-4 overflow-x-auto border border-rule rounded bg-paper">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-rule text-left font-mono text-xs text-neutral-500">
                {kind === 'scatter' ? (
                  <>
                    <th className="py-2 px-3">{xLabel || 'x'}</th>
                    <th className="py-2 px-3">{yLabel || 'y'}</th>
                    <th className="py-2 px-3">Label</th>
                  </>
                ) : (
                  <>
                    <th className="py-2 px-3" />
                    {series.map((s) => (
                      <th key={s.label} className="py-2 px-3">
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
                    <tr key={i} className="border-b border-rule font-mono text-xs">
                      <td className="py-2 px-3">{fmt(p.x)}</td>
                      <td className="py-2 px-3">{fmt(p.y)}</td>
                      <td className="py-2 px-3">{p.label ?? ''}</td>
                    </tr>
                  ))
                : labels.map((l, i) => (
                    <tr key={i} className="border-b border-rule font-mono text-xs">
                      <td className="py-2 px-3 font-bold text-text">{l}</td>
                      {series.map((s) => (
                        <td key={s.label} className="py-2 px-3">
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
