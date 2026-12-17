'use client'
import Script from 'next/script'
import { useEffect, useRef, useState } from 'react'

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: { sitekey: string }) => string
      reset: (id: string) => void
      remove: (id: string) => void
    }
  }
}

export function Turnstile({ resetKey }: { resetKey?: unknown }) {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || ''
  const ref = useRef<HTMLDivElement>(null)
  const widget = useRef<string | undefined>(undefined)
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing_key' | 'error'>(
    siteKey ? 'loading' : 'missing_key',
  )

  useEffect(() => {
    if (!siteKey) return
    let tries = 0
    const timer = setInterval(() => {
      if (window.turnstile && ref.current && !widget.current) {
        try {
          widget.current = window.turnstile.render(ref.current, {
            sitekey: siteKey,
          })
          setStatus('ready')
        } catch {
          setStatus('error')
        }
        clearInterval(timer)
      } else if (++tries > 50) {
        setStatus('error')
        clearInterval(timer)
      }
    }, 200)
    return () => {
      clearInterval(timer)
      if (widget.current) window.turnstile?.remove(widget.current)
      widget.current = undefined
    }
  }, [siteKey])

  // tokens are single-use: get a fresh one after every submit
  useEffect(() => {
    if (widget.current) window.turnstile?.reset(widget.current)
  }, [resetKey])

  if (status === 'missing_key') {
    if (process.env.NODE_ENV !== 'production') {
      return null
    }
    return (
      <p role="alert" className="my-2 text-xs font-mono text-amber-700 dark:text-amber-400">
        Security check is unavailable (Turnstile site key is not configured).
      </p>
    )
  }

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onError={() => setStatus('error')}
      />
      <div ref={ref} className="my-2" />
      {status === 'error' && (
        <p role="alert" className="my-2 text-xs font-mono text-red-700 dark:text-red-400">
          Security challenge failed to load. Please refresh and try again.
        </p>
      )}
    </>
  )
}
