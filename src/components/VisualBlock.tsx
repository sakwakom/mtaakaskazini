/**
 * VisualBlock.tsx
 * Renders any Visual (chart, map, timeline or embed) with its title, caption and data
 * source. Used on article pages, the Data page and the homepage Data story block.
 * Pass compact to hide the title (used where a story headline already sits above).
 */
import type { Visual } from '@/payload-types'
import { parseChartData, type ChartKind } from '@/lib/visualData'
import { VisualChart } from './VisualChart'
import { VisualMap } from './VisualMap'
import { VisualTimeline } from './VisualTimeline'
import { VisualEmbed } from './VisualEmbed'

const KIND_LABEL: Record<string, string> = {
  chart: 'Chart',
  map: 'Map',
  timeline: 'Timeline',
  embed: 'Interactive',
}

function Body({ v }: { v: Visual }) {
  if (v.kind === 'chart') {
    const p = parseChartData((v.chartType ?? 'line') as ChartKind, v.chartData ?? '')
    if (!p.ok) return <p className="kicker text-neutral-500">This chart is being updated.</p>
    return (
      <VisualChart
        kind={p.kind}
        labels={p.labels}
        series={p.series}
        points={p.points}
        xLabel={v.xLabel}
        yLabel={v.yLabel}
        csv={v.chartData ?? ''}
        title={v.title}
        alt={v.altText}
      />
    )
  }

  if (v.kind === 'map') {
    const points = (v.points ?? []).map((p) => ({
      label: p.label,
      lat: p.lat,
      lng: p.lng,
      value: p.value ?? null,
      description: p.description ?? null,
    }))
    return points.length ? <VisualMap points={points} valueLabel={v.valueLabel} /> : null
  }

  if (v.kind === 'timeline') {
    const events = (v.timeline ?? []).map((e) => ({
      date: e.date,
      title: e.title,
      body: e.body ?? null,
      image: typeof e.image === 'object' && e.image ? (e.image.url ?? null) : null,
    }))
    return events.length ? <VisualTimeline events={events} /> : null
  }

  if (v.kind === 'embed' && v.embedUrl)
    return <VisualEmbed url={v.embedUrl} height={v.embedHeight} title={v.title} />
  return null
}

export function VisualBlock({ visual, compact = false }: { visual: Visual; compact?: boolean }) {
  const safeSource =
    visual.sourceUrl && /^https?:\/\//i.test(visual.sourceUrl) ? visual.sourceUrl : null
  return (
    <figure className="my-8 border-t-4 border-ink pt-3">
      <p className="kicker text-neutral-500">{KIND_LABEL[visual.kind] ?? 'Data'}</p>
      {!compact && <h3 className="headline mb-3 text-2xl md:text-3xl">{visual.title}</h3>}
      <Body v={visual} />
      {(visual.caption || visual.source) && (
        <figcaption className="kicker mt-3 text-neutral-500">
          {visual.caption}
          {visual.caption && visual.source ? ' · ' : ''}
          {visual.source && (
            <>
              Source:{' '}
              {safeSource ? (
                <a
                  href={safeSource}
                  className="underline"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {visual.source}
                </a>
              ) : (
                visual.source
              )}
            </>
          )}
        </figcaption>
      )}
    </figure>
  )
}
