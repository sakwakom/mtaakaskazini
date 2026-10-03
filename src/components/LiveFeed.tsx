'use client'
import { useEffect, useState } from 'react'

type Entry = {
  id: number
  kind: string
  body: string
  pinned: boolean
  createdAt: string
  image: string | null
  youtube: string | null
}

const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-KE', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Nairobi',
  })

export function LiveFeed({ articleId }: { articleId: number }) {
  const [entries, setEntries] = useState<Entry[] | null>(null)

  useEffect(() => {
    let stop = false
    async function load() {
      if (document.visibilityState !== 'visible') return
      try {
        const res = await fetch(`/live/${articleId}`, { cache: 'no-store' })
        const data = await res.json()
        if (!stop) setEntries(data.entries)
      } catch {}
    }
    load()
    const t = setInterval(load, 15000)
    return () => {
      stop = true
      clearInterval(t)
    }
  }, [articleId])

  return (
    <section className="my-8 border-t-4 border-red-600 pt-4" aria-live="polite">
      <h3 className="kicker mb-4 inline-block bg-red-600 px-2 py-1 text-white">● Live updates</h3>
      {entries === null && <p className="kicker">Loading...</p>}
      {entries?.length === 0 && (
        <p className="kicker text-neutral-500">Updates will appear here.</p>
      )}
      {entries?.map((e) => (
        <div
          key={e.id}
          className={`border-b border-rule py-4 ${e.kind === 'breaking' ? 'bg-red-50 px-3' : ''} ${e.pinned ? 'border-l-4 border-ink pl-3' : ''}`}
        >
          <p className="kicker text-neutral-500">
            {clock(e.createdAt)}
            {e.pinned && ' · Pinned'}
            {e.kind === 'key' && ' · Key moment'}
            {e.kind === 'breaking' && ' · Breaking'}
            {e.kind === 'result' && ' · Result'}
          </p>
          <p className="mt-1 whitespace-pre-wrap text-lg">{e.body}</p>
          {e.image && <img src={e.image} alt="" className="mt-3 w-full" />}
          {e.youtube && (
            <iframe
              className="mt-3 aspect-video w-full"
              src={`https://www.youtube-nocookie.com/embed/${e.youtube}`}
              title="Video"
              allow="encrypted-media; picture-in-picture"
              allowFullScreen
              loading="lazy"
            />
          )}
        </div>
      ))}
    </section>
  )
}
