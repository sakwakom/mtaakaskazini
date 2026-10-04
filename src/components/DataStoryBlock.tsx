/**
 * DataStoryBlock.tsx
 * The homepage "Data story of the week" band, also the lead block on /data.
 * Shows a short summary on the left, the story's first visual (interactive) on the
 * right, and a link to the full story.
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
    <section className="border-t-4 border-ink py-6">
      <div className="mb-4 flex items-baseline justify-between">
        <Label>{label}</Label>
        <Link href="/data" className="kicker hover:underline">
          All data stories →
        </Link>
      </div>
      <div className="grid gap-8 md:grid-cols-[2fr_3fr]">
        <div>
          <Link href={`/article/${a.slug}`}>
            <h2 className="headline text-4xl hover:underline md:text-5xl">{a.title}</h2>
          </Link>
          {a.excerpt && <p className="mt-3 text-lg text-neutral-700">{a.excerpt}</p>}
          <Link
            href={`/article/${a.slug}`}
            className="kicker mt-4 inline-block bg-ink px-4 py-3 text-white hover:bg-accent"
          >
            Read the full story
          </Link>
        </div>
        <div>
          {visual ? (
            <VisualBlock visual={visual} compact />
          ) : (
            hero && <img src={hero} alt={a.title} className="aspect-[16/10] w-full object-cover" />
          )}
        </div>
      </div>
    </section>
  )
}
