/**
 * DataStoryBlock.tsx
 * Pacer Dark Theme.
 */
import Link from 'next/link'
import type { Article } from '@/payload-types'
import { Label } from './HomeBlocks'
import { VisualBlock } from './VisualBlock'
import { populatedVisuals } from '@/lib/visualData'
import { imgOf } from '@/lib/format'

export function DataStoryBlock({
  a,
  label = 'Data story of the week',
}: {
  a?: Article
  label?: string
}) {
  if (!a) return null
  const visual = populatedVisuals(a)[0]
  const hero = imgOf(a)

  return (
    <section className="border-t border-dotted border-white/15 py-8">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
        <Label>{label}</Label>
        <Link
          href="/data"
          className="font-mono text-[11px] uppercase tracking-widest text-[#83c68e] hover:underline"
        >
          All data stories →
        </Link>
      </div>
      <div className="grid gap-8 md:grid-cols-[2fr_3fr]">
        <div className="min-w-0">
          <Link href={`/article/${a.slug}`}>
            <h2 className="font-display text-[28px] sm:text-[38px] uppercase leading-tight text-white hover:underline">
              {a.title}
            </h2>
          </Link>
          {a.excerpt && <p className="mt-4 font-sans text-[15px] text-white/60">{a.excerpt}</p>}
          <Link
            href={`/article/${a.slug}`}
            className="mt-6 inline-block font-mono text-[13px] uppercase tracking-widest bg-white/10 text-white px-6 py-3 hover:bg-white/20 transition-colors"
          >
            Read the full story
          </Link>
        </div>
        <div className="min-w-0">
          {visual ? (
            <VisualBlock visual={visual} compact />
          ) : (
            hero && (
              <img
                src={hero}
                alt={a.title}
                className="aspect-[16/10] w-full object-cover border border-dotted border-white/15"
              />
            )
          )}
        </div>
      </div>
    </section>
  )
}
