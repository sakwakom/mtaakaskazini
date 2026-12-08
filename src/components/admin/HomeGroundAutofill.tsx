'use client'
/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useRef, useState } from 'react'
import { useAllFormFields, useForm } from '@payloadcms/ui'

const idOf = (v: any) => (v && typeof v === 'object' ? (v.id ?? v.value) : v)

export default function HomeGroundAutofill() {
  const [fields] = useAllFormFields()
  const { dispatchFields, setModified } = useForm() as any
  const f: any = fields
  const homeRaw = idOf(f?.homeTeam?.value)
  const home = homeRaw ? String(homeRaw) : ''
  const stadiumRaw = idOf(f?.stadium?.value)
  const stadium = stadiumRaw ? String(stadiumRaw) : ''
  const neutral = f?.isNeutral?.value === true

  const stadiumNow = useRef(stadium)
  const neutralNow = useRef(neutral)
  const prevHome = useRef<string | null>(null)
  const lastAuto = useRef('')
  const [note, setNote] = useState('')

  useEffect(() => {
    stadiumNow.current = stadium
    neutralNow.current = neutral
  }, [stadium, neutral])

  useEffect(() => {
    if (prevHome.current === null) {
      prevHome.current = home
      return
    }
    if (home === prevHome.current) return
    prevHome.current = home
    if (!home || neutralNow.current) return
    const cur = stadiumNow.current
    if (cur && cur !== lastAuto.current) return
    let off = false
    ;(async () => {
      const res = await fetch(
        `/api/stadiums?where[homeTeams][equals]=${home}&where[active][not_equals]=false&sort=name&limit=20&depth=0`,
        { credentials: 'include' },
      )
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null)
      const list: any[] = res?.docs ?? []
      if (off || !list.length) return
      let pick = String(list[0].id)
      if (list.length > 1) {
        const ids = list.map((s) => s.id).join(',')
        const last = await fetch(
          `/api/matches?where[homeTeam][equals]=${home}&where[stadium][in]=${ids}&where[isNeutral][not_equals]=true&sort=-kickoff&limit=1&depth=0`,
          { credentials: 'include' },
        )
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null)
        const sid = idOf(last?.docs?.[0]?.stadium)
        if (sid) pick = String(sid)
      }
      if (off) return
      lastAuto.current = pick
      dispatchFields({ type: 'UPDATE', path: 'stadium', value: pick, valid: true })
      setModified?.(true)
      setNote(String(list.find((s) => String(s.id) === pick)?.name ?? ''))
    })()
    return () => {
      off = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [home])

  if (!home || neutral || !note) return null
  return (
    <p style={{ fontSize: 12, opacity: 0.75, margin: '4px 0 12px' }}>
      Home ground filled in: {note}. Change it on the Gate and tickets tab if the match is
      elsewhere.
    </p>
  )
}
