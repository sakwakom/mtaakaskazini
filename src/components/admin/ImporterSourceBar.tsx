'use client'

import React, { useEffect, useRef, useState } from 'react'

type ExtractMode = 'lineup' | 'fixtures' | 'events'

const MAX_BATCH_FILES = 5
const MAX_FILE_BYTES = 8 * 1024 * 1024
const IMAGE_MIME_RE = /^image\/(png|jpeg|jpg|webp|gif)$/i

type Props = {
  mode: ExtractMode
  isAdmin?: boolean
  resetSignal?: number
  onExtracted: (
    text: string,
    meta: { sourceType: string; fileCount?: number; chunks?: string[] },
  ) => void
}

export function ImporterSourceBar({ mode, isAdmin = false, resetSignal = 0, onExtracted }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [busy, setBusy] = useState(false)
  const [loaded, setLoaded] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [appliedResetSignal, setAppliedResetSignal] = useState(resetSignal)

  if (resetSignal !== appliedResetSignal) {
    setAppliedResetSignal(resetSignal)
    if (resetSignal > 0) {
      setLoaded(null)
      setError(null)
    }
  }

  useEffect(() => {
    if (resetSignal > 0 && inputRef.current) {
      inputRef.current.value = ''
    }
  }, [resetSignal])

  async function handleFiles(fileList: File[]) {
    if (!fileList.length) return
    if (fileList.length > MAX_BATCH_FILES) {
      setError(`Limit exceeded: select up to ${MAX_BATCH_FILES} files at once.`)
      return
    }
    const oversized = fileList.find((f) => f.size > MAX_FILE_BYTES)
    if (oversized) {
      setError(`"${oversized.name}" exceeds the 8 MB per-file limit.`)
      return
    }
    const hasImage = fileList.some((f) => IMAGE_MIME_RE.test(f.type) || f.type.startsWith('image/'))
    if (hasImage && !isAdmin) {
      setError('Only admins can paste or upload images. Use plain text, PDF, or CSV.')
      return
    }

    setBusy(true)
    setError(null)

    try {
      const form = new FormData()
      form.append('mode', mode)
      for (const f of fileList) {
        form.append('files', f)
      }

      const res = await fetch('/api/importer/extract', {
        method: 'POST',
        body: form,
        credentials: 'include',
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data?.ok) {
        throw new Error(String(data?.error || `Extraction failed (${res.status})`))
      }

      const combined = String(data.extractedText ?? '').trim()
      if (!combined) {
        setError('No readable text found in selected file(s).')
        return
      }

      const resolvedType = String(data.sourceType ?? (fileList.length > 1 ? 'batch' : 'text'))
      const chunks = combined.split(/\n{2,}/).filter(Boolean)
      const summary =
        fileList.length === 1
          ? `${fileList[0].name} (${resolvedType})`
          : `${fileList.length} files (${resolvedType})`
      setLoaded(summary)
      onExtracted(combined, { sourceType: resolvedType, fileCount: fileList.length, chunks })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Extraction error.')
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  function onPaste(e: React.ClipboardEvent<HTMLDivElement>) {
    const imgItems = Array.from(e.clipboardData?.items ?? []).filter((it) => it.type.startsWith('image/'))
    if (!imgItems.length) return
    e.preventDefault()
    if (!isAdmin) {
      setError('Only admins can paste images. Paste text or upload CSV/PDF.')
      return
    }
    if (imgItems.length > MAX_BATCH_FILES) {
      setError(`Limit exceeded: paste up to ${MAX_BATCH_FILES} images at once.`)
      return
    }
    const files: File[] = []
    imgItems.forEach((item, idx) => {
      const blob = item.getAsFile()
      if (blob) {
        const ext = blob.type.split('/')[1] || 'png'
        files.push(new File([blob], `clipboard-${idx + 1}.${ext}`, { type: blob.type }))
      }
    })
    if (files.length) void handleFiles(files)
  }

  const accept = isAdmin
    ? 'image/png,image/jpeg,image/webp,.pdf,.csv,.tsv,.txt'
    : '.pdf,.csv,.tsv,.txt,text/plain,text/csv,application/pdf'

  return (
    <div
      onPaste={onPaste}
      style={{
        padding: '12px 16px',
        borderRadius: 6,
        border: '1px dashed #3b6650',
        background: '#121d18',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        fontSize: 13,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={accept}
          onChange={(e) => {
            const list = Array.from(e.target.files ?? [])
            if (list.length) void handleFiles(list)
          }}
          style={{ fontSize: 13 }}
        />
        <span style={{ color: '#9fb3a8', fontSize: 13 }}>
          {isAdmin
            ? `Admin: paste screenshot (Ctrl+V) or upload up to ${MAX_BATCH_FILES} Images, PDFs, CSVs, or TXTs (8 MB max each)`
            : `Staff: upload up to ${MAX_BATCH_FILES} PDFs, CSVs, or TXTs (8 MB max each)`}
        </span>
      </div>
      {busy && <span style={{ color: '#83c68e', fontWeight: 600, fontSize: 13 }}>Extracting...</span>}
      {!busy && loaded && <span style={{ color: '#83c68e', fontSize: 13 }}>Loaded: {loaded}</span>}
      {error && <span style={{ color: '#fca5a5', width: '100%', fontSize: 13 }}>{error}</span>}
    </div>
  )
}
