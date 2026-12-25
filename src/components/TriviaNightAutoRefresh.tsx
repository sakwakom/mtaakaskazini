'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

/**
 * Lightweight DB-polling refresh for Live Trivia Night screens (avoids a separate WebSocket server).
 */
export function TriviaNightAutoRefresh({
  active,
  intervalMs = 5000,
}: {
  active: boolean
  intervalMs?: number
}) {
  const router = useRouter()

  useEffect(() => {
    if (!active) return
    const timer = window.setInterval(() => {
      router.refresh()
    }, intervalMs)
    return () => window.clearInterval(timer)
  }, [active, intervalMs, router])

  return null
}
