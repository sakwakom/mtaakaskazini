'use client'
/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * CompetitionAwareNumber.tsx (admin)
 * A number field on a match that only shows when it applies to the competition picked on the match.
 * Set on the field: custom: { showWhen: 'rugby' | 'knockout' }.
 *  rugby    : the competition's sport slug contains "rugby".
 *  knockout : the competition's knock-out rule is single-elimination, or stage-then-knockout and the
 *             match's round is not a Gameweek or Group round.
 * A field that already holds a value always stays visible, so saved data is never hidden.
 */
import React, { useEffect, useState } from 'react'
import { NumberField, useFormFields } from '@payloadcms/ui'

export default function CompetitionAwareNumber(props: any) {
  const mode: string = props.field?.custom?.showWhen ?? 'rugby'
  const path: string = props.path
  const compRaw = useFormFields(([f]) => (f as any)?.competition?.value)
  const round = useFormFields(([f]) => (f as any)?.round?.value)
  const own = useFormFields(([f]) => (f as any)?.[path]?.value)
  const compId = compRaw && typeof compRaw === 'object' ? (compRaw as any).id : compRaw
  const [info, setInfo] = useState<{ slug: string; rule: string } | null>(null)

  useEffect(() => {
    if (!compId) {
      setInfo(null)
      return
    }
    let off = false
    fetch('/api/competitions/' + compId + '?depth=1', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (off) return
        setInfo(
          d
            ? {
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
  }, [compId])

  const hasValue = own !== null && own !== undefined && own !== ''
  let show = false
  if (info) {
    if (mode === 'rugby') show = /rugby/i.test(info.slug)
    else {
      const r = String(round ?? '')
      const leagueRound = /^(gameweek|group)/i.test(r)
      show = info.rule === 'single-elimination' || (info.rule === 'stage-then-knockout' && !!r && !leagueRound)
    }
  }
  if (!show && !hasValue) return null
  return <NumberField {...props} />
}