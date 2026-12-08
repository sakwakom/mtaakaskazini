'use client'
/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState } from 'react'
import { NumberField, useFormFields } from '@payloadcms/ui'

export default function CompetitionAwareNumber(props: any) {
  const mode: string = props.field?.custom?.showWhen ?? 'rugby'
  const path: string = props.path
  const compRaw = useFormFields(([f]) => (f as any)?.competition?.value)
  const round = useFormFields(([f]) => (f as any)?.round?.value)
  const own = useFormFields(([f]) => (f as any)?.[path]?.value)
  const compId = compRaw && typeof compRaw === 'object' ? (compRaw as any).id : compRaw
  const compKey = compId ? String(compId) : ''
  const [info, setInfo] = useState<{ key: string; slug: string; rule: string } | null>(null)

  useEffect(() => {
    if (!compKey) return
    let off = false
    fetch('/api/competitions/' + compKey + '?depth=1', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (off) return
        setInfo(
          d
            ? {
                key: compKey,
                slug: d.sport && typeof d.sport === 'object' ? String(d.sport.slug ?? '') : '',
                rule: String(d.eliminationRule ?? 'none'),
              }
            : null,
        )
      })
      .catch(() => {
        if (!off) setInfo(null)
      })
    return () => {
      off = true
    }
  }, [compKey])

  const activeInfo = compKey && info?.key === compKey ? info : null
  const hasValue = own !== null && own !== undefined && own !== ''
  let show = false
  if (activeInfo) {
    if (mode === 'rugby') show = /rugby/i.test(activeInfo.slug)
    else {
      const r = String(round ?? '')
      const leagueRound = /^(gameweek|group)/i.test(r)
      show =
        activeInfo.rule === 'single-elimination' ||
        (activeInfo.rule === 'stage-then-knockout' && !!r && !leagueRound)
    }
  }
  if (!show && !hasValue) return null
  return <NumberField {...props} />
}
