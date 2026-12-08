'use client'
/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState } from 'react'
import { SelectInput, useField, useFormFields } from '@payloadcms/ui'
import { EVENT_TYPES, EVENTS_FOR_SPORT, sportKind } from '../../lib/matchLists'

export default function EventTypeField(props: any) {
  const path: string = props.path
  const { value, setValue, showError, errorMessage } = useField<string>({ path })
  const compRaw = useFormFields(([fields]) => (fields as any)?.competition?.value)
  const compId = compRaw && typeof compRaw === 'object' ? (compRaw as any).id : compRaw
  const compKey = compId ? String(compId) : ''
  const [slugState, setSlugState] = useState<{ key: string; slug: string | null } | null>(null)

  useEffect(() => {
    if (!compKey) return
    let off = false
    fetch('/api/competitions/' + compKey + '?depth=1', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!off) {
          setSlugState({
            key: compKey,
            slug: d && d.sport && typeof d.sport === 'object' ? String(d.sport.slug ?? '') : null,
          })
        }
      })
      .catch(() => {
        if (!off) setSlugState({ key: compKey, slug: null })
      })
    return () => {
      off = true
    }
  }, [compKey])

  const slug = compKey && slugState?.key === compKey ? slugState.slug : null
  const allowed = slug === null ? null : EVENTS_FOR_SPORT[sportKind(slug)]
  const list = allowed
    ? EVENT_TYPES.filter((o) => allowed.includes(o.value) || o.value === value)
    : EVENT_TYPES.filter((o) => o.value !== 'assist' || o.value === value)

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
