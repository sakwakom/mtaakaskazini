'use client'
/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * EventTypeField.tsx (admin)
 * The Type select on a match event row. Lists only the event types of the match's sport (from the
 * competition picked on the match). Shows every type until a competition is chosen. A saved value
 * that no longer fits stays visible. A fresh row's default "goal" moves to the sport's first type.
 */
import React, { useEffect, useState } from 'react'
import { SelectInput, useField, useFormFields } from '@payloadcms/ui'
import { EVENT_TYPES, EVENTS_FOR_SPORT, sportKind } from '../../lib/matchLists'

export default function EventTypeField(props: any) {
  const path: string = props.path
  const { value, setValue, showError, errorMessage } = useField<string>({ path })
  const compRaw = useFormFields(([fields]) => (fields as any)?.competition?.value)
  const compId = compRaw && typeof compRaw === 'object' ? (compRaw as any).id : compRaw
  const [slug, setSlug] = useState<string | null>(null)

  useEffect(() => {
    if (!compId) {
      setSlug(null)
      return
    }
    let off = false
    fetch('/api/competitions/' + compId + '?depth=1', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!off) setSlug(d && d.sport && typeof d.sport === 'object' ? String(d.sport.slug ?? '') : null)
      })
      .catch(() => {
        if (!off) setSlug(null)
      })
    return () => {
      off = true
    }
  }, [compId])

  const allowed = slug === null ? null : EVENTS_FOR_SPORT[sportKind(slug)]
  const list = allowed ? EVENT_TYPES.filter((o) => allowed.includes(o.value) || o.value === value) : EVENT_TYPES.filter((o) => o.value !== 'assist' || o.value === value)

  useEffect(() => {
    if (allowed && value === 'goal' && !allowed.includes('goal')) setValue(allowed[0])
  }, [allowed, value, setValue])

  const onChange = (o: any) => {
    const v = Array.isArray(o) ? o[0]?.value : o?.value
    setValue(v ?? 'goal')
  }

  const sel: any = {
    path,
    name: path,
    label: props.field?.label || 'Type',
    required: true,
    options: list.map((o) => ({ label: o.label, value: o.value })),
    value: value ?? '',
    onChange,
    showError,
    errorMessage,
    isClearable: false,
    readOnly: Boolean(props.readOnly),
  }
  return <SelectInput {...sel} />
}
