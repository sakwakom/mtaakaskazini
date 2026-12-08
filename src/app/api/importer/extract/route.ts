/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { isAdmin, isStaff } from '@/access/roles'
import { enforceRateLimit, RateLimitError } from '@/lib/importer/resilience'

export type ExtractMode = 'lineup' | 'fixtures' | 'events'

const MAX_FILE_BYTES = 8 * 1024 * 1024
const MAX_BATCH_FILES = 5
const IMAGE_MIME_RE = /^image\/(png|jpeg|jpg|webp|gif)$/i
const ALLOWED_TEXT_EXT_RE = /\.(txt|csv|tsv|pdf)$/i

const clientIp = (req: NextRequest) =>
  req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
  req.headers.get('x-real-ip') ||
  'local'

function buildModePrompt(mode: ExtractMode): string {
  if (mode === 'fixtures') {
    return 'Extract match fixtures cleanly with home team, away team, date/time, round, and venue/stadium if present. Return plain structured lines without markdown fences.'
  }
  if (mode === 'events') {
    return 'Extract match events (goals, assists, cards, substitutions) with minute, team/side, and player name(s). Return plain structured lines without markdown fences.'
  }
  return 'Extract the team lineup cleanly: starters first (with shirt number and player name if shown), then substitutes (marked SUB). Return plain text without markdown fences.'
}

async function extractPdfText(buffer: Buffer): Promise<string> {
  try {
    const pkgName = 'pdf-parse'
    const mod: any = await (Function('p', 'return import(p)')(pkgName) as Promise<any>).catch(() => null)
    const fn = mod?.default ?? mod
    if (typeof fn === 'function') {
      const res = await fn(buffer)
      if (res?.text?.trim()) return String(res.text)
    }
  } catch {
    // Fallback below
  }
  const matches = buffer.toString('latin1').match(/\(([^()\\]{2,})\)/g) ?? []
  return matches
    .map((m) => m.slice(1, -1))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
}

async function runVisionExtraction(buffer: Buffer, mimeType: string, mode: ExtractMode): Promise<string> {
  const prompt = buildModePrompt(mode)
  const base64 = buffer.toString('base64')
  const normalizedMime = IMAGE_MIME_RE.test(mimeType) ? mimeType.toLowerCase() : 'image/png'

  if (process.env.OPENAI_API_KEY) {
    const model = process.env.IMPORTER_VLM_MODEL || 'gpt-4o-mini'
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              {
                type: 'image_url',
                image_url: { url: `data:${normalizedMime};base64,${base64}` },
              },
            ],
          },
        ],
      }),
    })
    if (!res.ok) {
      const errText = await res.text().catch(() => '')
      throw new Error(`Vision extraction failed (${res.status}): ${errText.slice(0, 200)}`)
    }
    const json: any = await res.json()
    return String(json?.choices?.[0]?.message?.content ?? '').trim()
  }

  if (process.env.GEMINI_API_KEY) {
    const model = process.env.IMPORTER_GEMINI_MODEL || 'gemini-2.5-flash'
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              { inlineData: { mimeType: normalizedMime, data: base64 } },
            ],
          },
        ],
      }),
    })
    if (!res.ok) {
      const errText = await res.text().catch(() => '')
      throw new Error(`Gemini vision extraction failed (${res.status}): ${errText.slice(0, 200)}`)
    }
    const json: any = await res.json()
    const parts: any[] = json?.candidates?.[0]?.content?.parts ?? []
    return parts
      .map((p) => (typeof p?.text === 'string' ? p.text : ''))
      .join('\n')
      .trim()
  }

  throw Object.assign(
    new Error('Vision extraction is not configured. Set OPENAI_API_KEY or GEMINI_API_KEY.'),
    { status: 503 },
  )
}

async function extractSingleFile(
  file: File,
  mode: ExtractMode,
  userIsAdmin: boolean,
): Promise<{ text: string; sourceType: 'csv' | 'pdf' | 'image' | 'text' }> {
  if (file.size > MAX_FILE_BYTES) {
    throw Object.assign(new Error(`"${file.name}" exceeds the 8 MB per-file limit.`), { status: 400 })
  }
  const mime = (file.type || '').toLowerCase()
  const name = file.name || ''

  if (IMAGE_MIME_RE.test(mime)) {
    if (!userIsAdmin) {
      throw Object.assign(new Error('Only admins can paste or upload images.'), { status: 403 })
    }
    const buf = Buffer.from(await file.arrayBuffer())
    const text = await runVisionExtraction(buf, mime, mode)
    return { text, sourceType: 'image' }
  }
  if (mime === 'application/pdf' || /\.pdf$/i.test(name)) {
    const buf = Buffer.from(await file.arrayBuffer())
    const text = await extractPdfText(buf)
    return { text, sourceType: 'pdf' }
  }
  if (
    mime === 'text/csv' ||
    mime === 'text/tab-separated-values' ||
    mime === 'text/plain' ||
    ALLOWED_TEXT_EXT_RE.test(name)
  ) {
    const sourceType = /\.csv$/i.test(name) || mime === 'text/csv' ? 'csv' : 'text'
    const text = await file.text()
    return { text, sourceType }
  }

  throw Object.assign(
    new Error(
      userIsAdmin
        ? 'Allowed formats: image (PNG/JPG/WebP), PDF, CSV, or plain text.'
        : 'Allowed formats for staff: PDF, CSV, or plain text.',
    ),
    { status: 400 },
  )
}

export async function POST(req: NextRequest) {
  try {
    const payload = await getPayload({ config: configPromise })
    const { user } = await payload.auth({ headers: req.headers })
    if (!user || !isStaff(user)) {
      return NextResponse.json({ error: 'Staff access required.' }, { status: 403 })
    }

    enforceRateLimit(`extract:${user.id}:${clientIp(req)}`, 20, 60_000)

    const userIsAdmin = isAdmin(user)
    const ct = req.headers.get('content-type') || ''

    let mode: ExtractMode = 'lineup'
    let sourceType: 'text' | 'csv' | 'pdf' | 'image' | 'batch' = 'text'
    let rawText = ''
    let fileCount = 0

    if (ct.includes('multipart/form-data')) {
      const form = await req.formData()
      const m = String(form.get('mode') || 'lineup')
      mode = m === 'fixtures' || m === 'events' ? m : 'lineup'

      const multiFiles = form
        .getAll('files')
        .filter((item): item is File => item instanceof File && item.size > 0)
      const singleFile = form.get('file')
      const files: File[] =
        multiFiles.length > 0
          ? multiFiles
          : singleFile instanceof File && singleFile.size > 0
            ? [singleFile]
            : []

      const textInput = String(form.get('text') || '')

      if (files.length > 0) {
        if (files.length > MAX_BATCH_FILES) {
          return NextResponse.json(
            { error: `Maximum ${MAX_BATCH_FILES} files allowed per import batch.` },
            { status: 400 },
          )
        }

        const extractedParts: string[] = []
        const types = new Set<'csv' | 'pdf' | 'image' | 'text'>()
        for (const f of files) {
          const out = await extractSingleFile(f, mode, userIsAdmin)
          const cleaned = out.text.replace(/^```(?:json|text|csv)?\s*/i, '').replace(/\s*```$/i, '').trim()
          if (cleaned) extractedParts.push(cleaned)
          types.add(out.sourceType)
        }

        fileCount = files.length
        sourceType = files.length > 1 ? 'batch' : ([...types][0] ?? 'text')
        rawText = extractedParts.join('\n')
      } else if (textInput.trim()) {
        rawText = textInput
      } else {
        return NextResponse.json({ error: 'Provide up to 5 files or text.' }, { status: 400 })
      }
    } else {
      const body = await req.json()
      const m = String(body?.mode || 'lineup')
      mode = m === 'fixtures' || m === 'events' ? m : 'lineup'

      if (body?.imageBase64) {
        if (!userIsAdmin) {
          return NextResponse.json(
            { error: 'Only admins can paste or upload images.' },
            { status: 403 },
          )
        }
        const mime = String(body?.mimeType || 'image/png').toLowerCase()
        if (!IMAGE_MIME_RE.test(mime)) {
          return NextResponse.json({ error: 'Invalid image type.' }, { status: 400 })
        }
        sourceType = 'image'
        fileCount = 1
        rawText = await runVisionExtraction(Buffer.from(String(body.imageBase64), 'base64'), mime, mode)
      } else {
        rawText = String(body?.text || '')
      }
    }

    if (!rawText.trim()) {
      return NextResponse.json({ error: 'No readable content found.' }, { status: 422 })
    }

    const cleanedText = rawText.replace(/^```(?:json|text|csv)?\s*/i, '').replace(/\s*```$/i, '').trim()

    return NextResponse.json({
      ok: true,
      mode,
      sourceType,
      fileCount,
      maxBatchFiles: MAX_BATCH_FILES,
      isAdmin: userIsAdmin,
      extractedText: cleanedText,
    })
  } catch (err: any) {
    if (err instanceof RateLimitError) {
      return NextResponse.json(
        { error: err.message },
        { status: 429, headers: { 'Retry-After': String(err.retryAfterSeconds) } },
      )
    }
    const status = typeof err?.status === 'number' ? err.status : 500
    return NextResponse.json({ error: String(err?.message ?? err) }, { status })
  }
}
