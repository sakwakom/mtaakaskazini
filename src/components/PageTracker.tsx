/**
 * PageTracker.tsx (client component)
 * The built-in tracker. On every page change it sends one "view" message to /hit, then
 * measures how far the reader scrolls (on articles: through the article text) and how
 * long the tab is visible, and sends that when the reader leaves or hides the tab.
 * Uses sessionStorage only (an anonymous random ID that disappears when the tab closes),
 * so no cookies. Respects Do Not Track and Global Privacy Control.
 */
'use client'
import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

const SKIP = [
  '/stats',
  '/gate-report',
  '/import-fixtures',
  '/login',
  '/signup',
  '/verify-email',
  '/unsubscribe',
  'gate-analysis',
]

const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`

function getSession(): string {
  try {
    let s = sessionStorage.getItem('mk_s')
    if (!s) {
      s = uid()
      sessionStorage.setItem('mk_s', s)
    }
    return s
  } catch {
    return uid()
  }
}

function send(body: object) {
  const data = JSON.stringify(body)
  if (navigator.sendBeacon) {
    navigator.sendBeacon('/hit', new Blob([data], { type: 'application/json' }))
  } else {
    fetch('/hit', {
      method: 'POST',
      body: data,
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
    }).catch(() => {})
  }
}

export function PageTracker({ enabled }: { enabled: boolean }) {
  const path = usePathname()

  useEffect(() => {
    if (!enabled || !path) return
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean }
    if (nav.doNotTrack === '1' || nav.globalPrivacyControl) return
    if (SKIP.some((p) => path === p || path.startsWith(`${p}/`))) return

    const pvid = uid()
    const session = getSession()

    // the referrer only belongs to the first page of a visit
    let first = false
    try {
      first = !sessionStorage.getItem('mk_f')
      sessionStorage.setItem('mk_f', '1')
    } catch {}
    const utm = new URLSearchParams(window.location.search).get('utm_source') ?? ''

    send({
      t: 'view',
      pvid,
      session,
      path,
      ref: first ? document.referrer : '',
      utm: first ? utm : '',
    })

    let maxScroll = 0
    let active = 0
    let since = document.visibilityState === 'visible' ? Date.now() : 0
    let raf = 0

    const measure = () => {
      raf = 0
      const el = document.querySelector('.prose-article') as HTMLElement | null
      let ratio: number
      if (el && el.offsetHeight > 0) {
        ratio = (window.innerHeight - el.getBoundingClientRect().top) / el.offsetHeight
      } else {
        const d = document.documentElement
        ratio = (window.scrollY + window.innerHeight) / Math.max(d.scrollHeight, 1)
      }
      maxScroll = Math.max(maxScroll, Math.min(100, Math.max(0, Math.round(ratio * 100))))
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure)
    }

    const seconds = () => Math.round((active + (since ? Date.now() - since : 0)) / 1000)
    const flush = () => {
      measure()
      send({ t: 'ping', pvid, scroll: maxScroll, seconds: seconds() })
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        if (since) active += Date.now() - since
        since = 0
        flush()
      } else {
        since = Date.now()
      }
    }

    const first1s = setTimeout(measure, 1000) // short pages are fully visible straight away
    window.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', flush)

    return () => {
      clearTimeout(first1s)
      if (raf) cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', flush)
      flush() // reader moved to another page
    }
  }, [path, enabled])

  return null
}
