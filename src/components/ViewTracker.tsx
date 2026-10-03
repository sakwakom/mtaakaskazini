'use client'
import { useEffect } from 'react'

export function ViewTracker({ id }: { id: number | string }) {
  useEffect(() => {
    fetch('/track-view', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    }).catch(() => {})
  }, [id])
  return null
}
