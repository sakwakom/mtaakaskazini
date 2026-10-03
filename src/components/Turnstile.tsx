
'use client'
import Script from 'next/script'
import { useEffect, useRef } from 'react'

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
  const ref = useRef<HTMLDivElement>(null)
  const widget = useRef<string | undefined>(undefined)

  useEffect(() => {
    let tries = 0
    const timer = setInterval(() => {
      if (window.turnstile && ref.current && !widget.current) {
        widget.current = window.turnstile.render(ref.current, {
          sitekey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY!,
        })
        clearInterval(timer)
      } else if (++tries > 50) clearInterval(timer)
    }, 200)
    return () => {
      clearInterval(timer)
      if (widget.current) window.turnstile?.remove(widget.current)
      widget.current = undefined
    }
  }, [])

  // tokens are single-use: get a fresh one after every submit
  useEffect(() => {
    if (widget.current) window.turnstile?.reset(widget.current)
  }, [resetKey])

  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" />
      <div ref={ref} className="my-2" />
    </>
  )
}