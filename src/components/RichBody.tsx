/**
 * RichBody.tsx
 * Renders an article's rich text.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { RichText, type JSXConvertersFunction } from '@payloadcms/richtext-lexical/react'
import type { ComponentProps } from 'react'
import type { Visual } from '@/payload-types'
import { resolveEmbed } from '@/lib/socialEmbed'
import { parseTable } from '@/lib/tableData'
import { EmbedFrame } from './EmbedFrame'
import { VisualBlock } from './VisualBlock'
import { DataTable } from './DataTable'

type Props = {
  data: ComponentProps<typeof RichText>['data']
  visuals: Map<number, Visual>
}

export function RichBody({ data, visuals }: Props) {
  const converters: JSXConvertersFunction = ({ defaultConverters }) =>
    ({
      ...defaultConverters,
      blocks: {
        embed: ({ node }: { node: { fields: any } }) => {
          const f = node.fields
          const r = resolveEmbed(String(f.url ?? ''))
          if (!r) return null
          return (
            <figure className="my-10">
              <EmbedFrame
                src={r.src}
                height={Number(f.height) || r.height}
                provider={r.provider}
                href={String(f.url)}
                title={f.caption || `${r.provider} content`}
              />
              {f.caption && (
                <figcaption className="kicker mt-3 border-l-2 border-rule pl-3 text-neutral-500">
                  {f.caption}
                </figcaption>
              )}
            </figure>
          )
        },

        visual: ({ node }: { node: { fields: any } }) => {
          const v = node.fields.visual
          const id = Number(typeof v === 'object' && v ? v.id : v)
          const visual = visuals.get(id)
          return visual ? <VisualBlock visual={visual} /> : null
        },

        dataTable: ({ node }: { node: { fields: any } }) => {
          const f = node.fields
          const t = parseTable(String(f.data ?? ''))
          if (!t.ok) return null
          return (
            <figure className="my-10">
              <DataTable
                rows={t.rows}
                headerRow={f.headerRow !== false}
                firstColumnHeader={!!f.firstColumnHeader}
                striped={f.striped !== false}
                sortable={f.sortable !== false}
                footerRow={!!f.footerRow}
                caption={f.caption}
              />
              {f.source && (
                <figcaption className="kicker mt-3 text-right text-neutral-500">
                  Source: {f.source}
                </figcaption>
              )}
            </figure>
          )
        },

        pullQuote: ({ node }: { node: { fields: any } }) => (
          <blockquote className="my-12 border-l-4 border-accent pl-6 py-2">
            <p className="headline text-3xl md:text-4xl leading-[1.1] text-balance">
              “{node.fields.quote}”
            </p>
            {node.fields.attribution && (
              <footer className="kicker mt-4 text-neutral-500 font-bold tracking-widest">
                {node.fields.attribution}
              </footer>
            )}
          </blockquote>
        ),
      },
    }) as any

  return <RichText data={data} converters={converters} />
}
