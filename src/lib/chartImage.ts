/**
 * chartImage.ts
 * Builds a static PNG address for a chart using QuickChart.io, so the newsletter can
 * show the data story's chart (email cannot run interactive charts).
 * Returns null for maps, timelines, embeds, invalid data, or charts too big for a URL;
 * the newsletter then falls back to the story's hero image.
 */
import type { Visual } from '@/payload-types'
import { PALETTE, parseChartData, type ChartKind } from './visualData'

export function chartImageUrl(v: Visual): string | null {
  if (v.kind !== 'chart') return null
  const p = parseChartData((v.chartType ?? 'line') as ChartKind, v.chartData ?? '')
  if (!p.ok) return null

  const round = p.kind === 'pie' || p.kind === 'doughnut'
  const data =
    p.kind === 'scatter'
      ? {
          datasets: [
            {
              label: v.title,
              data: p.points.map(({ x, y }) => ({ x, y })),
              backgroundColor: PALETTE[0],
            },
          ],
        }
      : round
        ? {
            labels: p.labels,
            datasets: [
              {
                data: p.series[0].data,
                backgroundColor: p.labels.map((_, i) => PALETTE[i % PALETTE.length]),
              },
            ],
          }
        : {
            labels: p.labels,
            datasets: p.series.map((s, i) => ({
              label: s.label,
              data: s.data,
              borderColor: PALETTE[i % PALETTE.length],
              backgroundColor: PALETTE[i % PALETTE.length],
              fill: false,
            })),
          }

  const config = {
    type: p.kind,
    data,
    options: {
      plugins: {
        title: { display: true, text: v.title },
        legend: { display: round || p.series.length > 1 },
      },
      scales: round
        ? undefined
        : {
            x: { title: { display: !!v.xLabel, text: v.xLabel ?? '' } },
            y: {
              beginAtZero: p.kind === 'bar',
              title: { display: !!v.yLabel, text: v.yLabel ?? '' },
            },
          },
    },
  }

  const url = `https://quickchart.io/chart?v=4&w=600&h=340&bkg=white&devicePixelRatio=2&c=${encodeURIComponent(JSON.stringify(config))}`
  return url.length > 7000 ? null : url
}
