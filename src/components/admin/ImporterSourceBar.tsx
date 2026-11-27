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

type OcrWord = {
  text?: string
  bbox?: { x0: number; y0: number; x1: number; y1: number }
}

function preprocessImageToCanvas(
  img: HTMLImageElement,
  scale = 2.0,
): HTMLCanvasElement {
  const w = Math.max(1, Math.round(img.naturalWidth * scale))
  const h = Math.max(1, Math.round(img.naturalHeight * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas

  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, w, h)
  return canvas
}

function rotateCanvas90CW(src: HTMLCanvasElement): HTMLCanvasElement {
  const dst = document.createElement('canvas')
  dst.width = src.height
  dst.height = src.width
  const ctx = dst.getContext('2d')
  if (!ctx) return dst
  ctx.translate(dst.width, 0)
  ctx.rotate(Math.PI / 2)
  ctx.drawImage(src, 0, 0)
  return dst
}

function sanitizeLineupOcrText(raw: string): string {
  const starters: string[] = []
  const subs: string[] = []
  const seen = new Set<string>()
  let inSubs = false

  const addUnique = (list: string[], entry: string) => {
    const cleanEntry = entry.replace(/\s+/g, ' ').trim()
    const m = cleanEntry.match(/^(\d{1,3})[.,]?\s+([A-Za-z][A-Za-z .'-]{1,40})$/)
    if (!m) return
    const num = Number(m[1])
    if (!Number.isInteger(num) || num < 1 || num > 99) return
    const name = m[2].trim()
    if (name.length < 2) return
    const key = `${num}:${name.toLowerCase().replace(/[^a-z]/g, '')}`
    if (seen.has(key)) return
    seen.add(key)
    list.push(`${num}. ${name}`)
  }

  for (const rawLine of raw.split(/\r?\n/)) {
    const cleaned = rawLine
      .replace(/^[|_\\/~•·*#"'“”‘’<>[\]{}()]+/, '')
      .replace(/[|_\\/~•·*#"'“”‘’<>[\]{}()]+$/, '')
      .replace(/\s+/g, ' ')
      .trim()

    if (!cleaned) continue

    if (/\b(?:substitutes?|subs)\b/i.test(cleaned)) {
      inSubs = true
      const afterHeader = cleaned.replace(/^.*?\b(?:substitutes?|subs)\b[:\s-]*/i, '').trim()
      if (afterHeader) {
        for (const seg of afterHeader.split(/[|,•]/)) {
          addUnique(subs, seg)
        }
      }
      continue
    }

    if (
      /^(betika|azam|azamtv|sportpesa|league|starting\\s*xi|ng\\s*xi|kdf|headcoach|head\\s*coach|coach)$/i.test(
        cleaned,
      )
    ) {
      continue
    }

    const target = inSubs ? subs : starters

    // Pipe-delimited lines (e.g. "19. T. Odhiambo| 39. A. Masinde| 20. B. Owuor|")
    if (cleaned.includes('|')) {
      for (const seg of cleaned.split('|')) {
        addUnique(target, seg)
      }
      continue
    }

    // Two-column lines (e.g. "31. WEKESA 10. T. OTIENO")
    const twoColMatches = [
      ...cleaned.matchAll(
        /(\d{1,3}[.,]?\s+[A-Za-z][A-Za-z .'-]{1,35}?)(?=\s+\d{1,3}[.,]?\s+[A-Za-z]|$)/g,
      ),
    ]
    if (twoColMatches.length >= 2) {
      for (const m of twoColMatches) {
        addUnique(target, m[1])
      }
      continue
    }

    // Single numbered player entry anywhere on line (e.g. "23. Ricks Omondi" or "12. KAYCI C")
    const numPlayer = cleaned.match(/(?:^|\s)(\d{1,3}[.,]?\s+[A-Za-z][A-Za-z .'-]{1,40})$/)
    if (numPlayer) {
      addUnique(target, numPlayer[1])
    }
  }

  const out: string[] = []
  if (starters.length) {
    out.push('Starting XI:')
    out.push(...starters)
  }
  if (subs.length) {
    out.push('Substitutes:')
    out.push(...subs)
  }
  return out.join('\n').trim()
}

async function loadImageFromFile(file: File): Promise<{ img: HTMLImageElement; url: string }> {
  const url = URL.createObjectURL(file)
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve({ img, url })
    img.onerror = (err) => {
      URL.revokeObjectURL(url)
      reject(err)
    }
    img.src = url
  })
}

function buildLayoutAwareTimelineText(words: OcrWord[], imgWidth: number): string {
  const cleanWords = words
    .map((w) => ({
      text: String(w.text ?? '').trim(),
      x0: w.bbox?.x0 ?? 0,
      y0: w.bbox?.y0 ?? 0,
      x1: w.bbox?.x1 ?? 0,
      y1: w.bbox?.y1 ?? 0,
    }))
    .filter((w) => w.text.length > 0 && w.x1 > w.x0 && w.y1 > w.y0)

  if (!cleanWords.length || imgWidth <= 0) return ''

  const midX = imgWidth * 0.5
  const leftWords = cleanWords.filter((w) => (w.x0 + w.x1) / 2 < midX)
  const rightWords = cleanWords.filter((w) => (w.x0 + w.x1) / 2 >= midX)

  const clusterSide = (groupWords: typeof cleanWords, side: 'home' | 'away'): string[] => {
    const sortedByY = [...groupWords].sort((a, b) => (a.y0 + a.y1) / 2 - (b.y0 + b.y1) / 2)
    type LineCluster = {
      yTop: number
      yBot: number
      words: typeof cleanWords
    }
    const clusters: LineCluster[] = []

    for (const w of sortedByY) {
      const cy = (w.y0 + w.y1) / 2
      const h = Math.max(12, w.y1 - w.y0)
      const target = clusters.find((c) => {
        const cCenter = (c.yTop + c.yBot) / 2
        return Math.abs(cy - cCenter) <= Math.max(14, h * 0.65)
      })
      if (target) {
        target.words.push(w)
        target.yTop = Math.min(target.yTop, w.y0)
        target.yBot = Math.max(target.yBot, w.y1)
      } else {
        clusters.push({ yTop: w.y0, yBot: w.y1, words: [w] })
      }
    }

    const lines: string[] = []
    for (const c of clusters) {
      const lineWords = [...c.words].sort((a, b) => a.x0 - b.x0)
      const text = lineWords.map((w) => w.text).join(' ').trim()
      if (!text) continue
      lines.push(`[${side}] ${text}`)
    }
    return lines
  }

  return [...clusterSide(leftWords, 'home'), ...clusterSide(rightWords, 'away')].join('\n')
}

async function recognizeImageWithLayout(
  file: File,
  worker: {
    recognize: (
      img: HTMLCanvasElement | File | Blob,
      opts?: Record<string, unknown>,
      output?: Record<string, unknown>,
    ) => Promise<{ data?: { text?: string; words?: OcrWord[] } }>
  },
  mode: ExtractMode,
): Promise<string> {
  if (typeof document === 'undefined') {
    const res = await worker.recognize(file)
    return String(res?.data?.text ?? '').trim()
  }

  const { img, url } = await loadImageFromFile(file)
  const canvas = preprocessImageToCanvas(img, mode === 'lineup' ? 2.0 : 2.2)
  URL.revokeObjectURL(url)

  try {
    if (mode === 'lineup') {
      // Pass 1: full horizontal pass (reads horizontal lists & bottom SUBS)
      const pass1 = await worker.recognize(canvas)
      const text1 = String(pass1?.data?.text ?? '').trim()

      // Pass 2: 90° clockwise rotated pass (reads vertical rotated player names on portrait-grid posters)
      const rotCanvas = rotateCanvas90CW(canvas)
      const passRot = await worker.recognize(rotCanvas)
      const textRot = String(passRot?.data?.text ?? '').trim()
      rotCanvas.width = 0
      rotCanvas.height = 0

      // Pass 3: high-contrast binarized horizontal pass (reads white-on-dark badges & bars)
      const ctx = canvas.getContext('2d')
      let textBin = ''
      if (ctx) {
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const d = imgData.data
        for (let i = 0; i < d.length; i += 4) {
          const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
          const v = lum > 150 ? 0 : 255
          d[i] = v
          d[i + 1] = v
          d[i + 2] = v
        }
        ctx.putImageData(imgData, 0, 0)
        const passBin = await worker.recognize(canvas)
        textBin = String(passBin?.data?.text ?? '').trim()
      }

      const filtered = sanitizeLineupOcrText(`${textRot}\n${text1}\n${textBin}`)
      if (filtered) return filtered
      return text1 || textRot || textBin
    }

    const res = await worker.recognize(canvas, {}, { blocks: true, text: true })
    const rawText = String(res?.data?.text ?? '').trim()
    const words = Array.isArray(res?.data?.words) ? res.data.words : []
    const layoutText = buildLayoutAwareTimelineText(words, canvas.width)
    if (layoutText.trim()) return layoutText.trim()
    return rawText
  } finally {
    canvas.width = 0
    canvas.height = 0
  }
}

async function extractPdfClient(
  file: File,
  ocrWorker: {
    recognize: (
      img: HTMLCanvasElement | File | Blob,
      opts?: Record<string, unknown>,
      output?: Record<string, unknown>,
    ) => Promise<{ data?: { text?: string } }>
  } | null,
): Promise<string> {
  const pdfjs = await import('pdfjs-dist')
  const data = new Uint8Array(await file.arrayBuffer())
  const doc = await pdfjs.getDocument({ data }).promise
  const pagesText: string[] = []

  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p)
    const content = await page.getTextContent()
    const strings = (content.items ?? [])
      .map((item: unknown) =>
        typeof item === 'object' && item !== null && 'str' in item
          ? String((item as { str?: string }).str ?? '')
          : '',
      )
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()

    if (strings.length >= 12) {
      pagesText.push(strings)
    } else if (ocrWorker && typeof document !== 'undefined') {
      const viewport = page.getViewport({ scale: 2 })
      const canvas = document.createElement('canvas')
      canvas.width = Math.ceil(viewport.width)
      canvas.height = Math.ceil(viewport.height)
      const ctx = canvas.getContext('2d')
      if (ctx) {
        await page.render({ canvasContext: ctx, viewport, canvas }).promise
        const ocr = await ocrWorker.recognize(canvas)
        const ocrText = String(ocr?.data?.text ?? '').trim()
        if (ocrText) pagesText.push(ocrText)
      }
      canvas.width = 0
      canvas.height = 0
    }
  }

  return pagesText.join('\n').trim()
}

export function ImporterSourceBar({ mode, isAdmin: isAdminProp, resetSignal = 0, onExtracted }: Props) {
  const [isAdmin, setIsAdmin] = useState<boolean>(Boolean(isAdminProp))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loaded, setLoaded] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (resetSignal > 0) {
      setError(null)
      setLoaded(null)
      if (inputRef.current) inputRef.current.value = ''
    }
  }, [resetSignal])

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
        setIsAdmin(
          Boolean(
            u.role === 'admin' ||
              (Array.isArray(u.roles) && u.roles.includes('admin')) ||
              isAdminProp,
          ),
        )
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [isAdminProp])

  async function handleFiles(fileList: File[]) {
    if (!fileList.length) return
    if (fileList.length > MAX_BATCH_FILES) {
      setError(`Limit exceeded: select up to ${MAX_BATCH_FILES} files per batch.`)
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

    let tesseractWorker: {
      recognize: (
        img: HTMLCanvasElement | File | Blob,
        opts?: Record<string, unknown>,
        output?: Record<string, unknown>,
      ) => Promise<{ data?: { text?: string; words?: OcrWord[] } }>
      terminate: () => Promise<unknown>
    } | null = null

    try {
      const needsOcr =
        hasImage ||
        fileList.some((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name))

      if (needsOcr) {
        const { createWorker } = await import('tesseract.js')
        tesseractWorker = await createWorker('eng')
      }

      const chunks: string[] = []
      const types = new Set<string>()

      for (const f of fileList) {
        const mime = (f.type || '').toLowerCase()
        const name = f.name || ''

        if (IMAGE_MIME_RE.test(mime) || mime.startsWith('image/')) {
          if (!tesseractWorker) {
            throw new Error('OCR worker unavailable for image.')
          }
          const txt = await recognizeImageWithLayout(f, tesseractWorker, mode)
          if (txt) chunks.push(txt)
          types.add('image-ocr')
        } else if (mime === 'application/pdf' || /\.pdf$/i.test(name)) {
          const txt = await extractPdfClient(f, tesseractWorker)
          if (txt) chunks.push(txt)
          types.add('pdf')
        } else if (
          mime === 'text/csv' ||
          mime === 'text/tab-separated-values' ||
          mime === 'text/plain' ||
          /\.(txt|csv|tsv)$/i.test(name)
        ) {
          const txt = (await f.text()).trim()
          if (txt) chunks.push(txt)
          types.add(/\.csv$/i.test(name) || mime === 'text/csv' ? 'csv' : 'text')
        } else {
          throw new Error(
            isAdmin
              ? `Unsupported file "${name}". Use Image, PDF, CSV, or TXT.`
              : `Unsupported file "${name}". Use PDF, CSV, or TXT.`,
          )
        }
      }

      const combined = chunks.join('\n').trim()
      if (!combined) {
        setError('No readable text found in selected file(s).')
        return
      }

      const resolvedType = fileList.length > 1 ? 'batch' : ([...types][0] ?? 'text')
      const summary =
        fileList.length === 1
          ? `${fileList[0].name} (${resolvedType})`
          : `${fileList.length} files (${resolvedType})`
      setLoaded(summary)
      onExtracted(combined, { sourceType: resolvedType, fileCount: fileList.length, chunks })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Extraction error.')
    } finally {
      if (tesseractWorker) {
        await tesseractWorker.terminate().catch(() => {})
      }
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
      {busy && <span style={{ color: '#83c68e', fontWeight: 600, fontSize: 13 }}>Running local OCR...</span>}
      {!busy && loaded && <span style={{ color: '#83c68e', fontSize: 13 }}>Loaded: {loaded}</span>}
      {error && <span style={{ color: '#fca5a5', width: '100%', fontSize: 13 }}>{error}</span>}
    </div>
  )
}