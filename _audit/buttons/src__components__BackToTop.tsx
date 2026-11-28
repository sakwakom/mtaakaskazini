/**
 * BackToTop.tsx (client component)
 * A round "back to top" button that appears after scrolling down. Scrolls smoothly, or at once
 * for readers who prefer reduced motion.
 */
'use client'
import { useEffect, useState } from 'react'

export function BackToTop() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const on = () => setShow(window.scrollY > 600)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  if (!show) return null
  return (
    <button
      aria-label="Back to top"
      onClick={() =>
        window.scrollTo({
          top: 0,
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ? 'auto'
            : 'smooth',
        })
      }
      className="fixed bottom-4 right-4 z-40 flex h-11 w-11 items-center justify-center border border-white/40 bg-brand text-xl text-white shadow-lg hover:bg-accent"
    >
      ↑
    </button>
  )
}
