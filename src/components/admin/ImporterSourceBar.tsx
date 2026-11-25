'use client'

import React, { useEffect, useRef, useState } from 'react'

type ExtractMode = 'lineup' | 'fixtures' | 'events'

type Props = {
  mode: ExtractMode
  isAdmin?: boolean
  onExtracted: (text: string, meta: { sourceType: string }) => void
}

export function ImporterSourceBar({ mode, isAdmin: isAdminProp, onExtracted }: Props) {
  const [isAdmin, setIsAdmin] = useState<boolean>(Boolean(isAdminProp))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loaded, setLoaded] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (typeof isAdminProp === 'boolean') {
      setIsAdmin(isAdminProp)
      return
    }
    let active = true
    fetch('/api/users/me', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data?.user) return
        const u = data.user
        setIsAdmin(Boolean(u.role === 'admin' || (Array.isArray(u.roles) && u.roles.includes('admin'))))
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [isAdminProp])

  async function handleFile(file: File) {
    if (file.type.startsWith('image/') && !isAdmin) {
      setError('Only admins can paste or upload images. Use plain text, PDF, or CSV.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const fd = new FormData()
      fd.append('mode', mode)
      fd.append('file', file)
      const res = await fetch('/api/importer/extract', { method: 'POST', credentials: 'include', body: fd })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Extraction failed.')
        return
      }
      setLoaded(`${file.name} (${data.sourceType})`)
      onExtracted(String(data.extractedText ?? ''), { sourceType: String(data.sourceType ?? 'file') })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Extraction error.')
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  function onPaste(e: React.ClipboardEvent<HTMLDivElement>) {
    const imgItem = Array.from(e.clipboardData?.items ?? []).find((it) => it.type.startsWith('image/'))
    if (!imgItem) return
    e.preventDefault()
    if (!isAdmin) {
      setError('Only admins can paste images. Paste text or upload CSV/PDF.')
      return
    }
    const blob = imgItem.getAsFile()
    if (blob) {
      const ext = blob.type.split('/')[1] || 'png'
      void handleFile(new File([blob], `clipboard.${ext}`, { type: blob.type }))
    }
  }

  const accept = isAdmin
    ? 'image/png,image/jpeg,image/webp,.pdf,.csv,.tsv,.txt'
    : '.pdf,.csv,.tsv,.txt,text/plain,text/csv,application/pdf'

  return (
    <div
      onPaste={onPaste}
      style={{
        marginTop: 8,
        padding: '8px 10px',
        borderRadius: 6,
        border: '1px dashed #3b6650',
        background: '#121d18',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        fontSize: 12,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void handleFile(f)
          }}
          style={{ fontSize: 11 }}
        />
        <span style={{ color: '#9fb3a8' }}>
          {isAdmin
            ? 'Admin: paste screenshot (Ctrl+V) or upload Image, PDF, CSV, TXT'
            : 'Staff: paste text or upload PDF, CSV, TXT'}
        </span>
      </div>
      {busy && <span style={{ color: '#83c68e', fontWeight: 600 }}>Extracting...</span>}
      {!busy && loaded && <span style={{ color: '#83c68e' }}>Loaded: {loaded}</span>}
      {error && <span style={{ color: '#fca5a5', width: '100%' }}>{error}</span>}
    </div>
  )
}