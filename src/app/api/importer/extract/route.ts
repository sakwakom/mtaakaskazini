/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { isAdmin, isStaff } from '@/access/roles'
import { enforceRateLimit, RateLimitError } from '@/lib/importer/resilience'

export type ExtractMode = 'lineup' | 'fixtures' | 'events'

const MAX_FILE_BYTES = 8 * 1024 * 1024
const IMAGE_MIME_RE = /^image\/(png|jpeg|jpg|webp|gif)$/i
const ALLOWED_TEXT_EXT_RE = /\.(txt|csv|tsv|pdf)$/i

const clientIp = (req: NextRequest) =>
  req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
  req.headers.get('x-real-ip') ||
  'local'

function promptForMode(mode: ExtractMode): string {
  if (mode === 'lineup') {
    return [
      'Extract the team sheet from this image into clean plain text.',
      '- One starter per line: "<shirtNumber>. <Player Name>" (omit shirt number if not shown).',
      '- Add "(GK)" if a goalkeeper badge/glove icon is shown, and "(C)" or "(VC)" for captain/vice-captain.',
      '- Include "Substitutes:" followed by comma-separated substitute names.',
      '- Do not invent names or numbers. Output plain text only, no markdown fences.',
    ].join('\n')
  }
  if (mode === 'fixtures') {
    return [
      'Extract fixtures from this schedule/matchday graphic as a JSON array.',
      'Each item: {"round": string, "date": "YYYY-MM-DD", "time": "HH:MM", "homeTeam": string, "awayTeam": string, "stadium": string, "county": string}.',
      'Convert times like "12 Noon" -> "12:00", "2pm" -> "14:00", "4pm" -> "16:00". Output JSON array only.',
    ].join('\n')
  }
  return [
    'Extract match timeline events from this image as a JSON array in chronological order.',
    'Each item: {"side": "home" | "away", "minute": number, "type": "goal" | "own-goal" | "penalty" | "assist" | "yellow" | "second-yellow" | "red" | "sub", "player": string, "playerOff": string}.',
    '- Left column = "home", right column = "away".',
    '- For substitutions, set type="sub", player="<player coming ON>", playerOff="<player coming OFF>".',
    '- Emit {"type": "assist", "side": ..., "minute": ..., "player": "<assister name>"} so assists pair to goals even when minutes differ.',
    'Output JSON array only, no markdown fences.',
  ].join('\n')
}

async function extractPdfText(buffer: Buffer): Promise<string> {
  try {
    const pkgName = 'pdf-parse'; const mod: any = await (Function('p', 'return import(p)')(pkgName) as Promise<any>).catch(() => null)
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

async function runVisionExtraction(
  mimeType: string,
  base64Data: string,
  mode: ExtractMode,
): Promise<string> {
  const prompt = promptForMode(mode)

  if (process.env.OPENAI_API_KEY) {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: process.env.IMPORTER_VISION_MODEL || 'gpt-4o-mini',
        temperature: 0,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              { type: 'image_url', image_url: { url: `data:${mimeType};base64,${base64Data}` } },
            ],
          },
        ],
      }),
    })
    if (!res.ok) {
      throw new Error(`Vision API error (${res.status}): ${(await res.text()).slice(0, 200)}`)
    }
    const json = await res.json()
    return String(json?.choices?.[0]?.message?.content ?? '').trim()
  }

  if (process.env.ANTHROPIC_API_KEY) {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: process.env.IMPORTER_VISION_MODEL || 'claude-3-5-sonnet-latest',
        max_tokens: 2048,
        temperature: 0,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'image', source: { type: 'base64', media_type: mimeType, data: base64Data } },
              { type: 'text', text: prompt },
            ],
          },
        ],
      }),
    })
    if (!res.ok) {
      throw new Error(`Vision API error (${res.status}): ${(await res.text()).slice(0, 200)}`)
    }
    const json = await res.json()
    const block = (json?.content ?? []).find((c: any) => c.type === 'text')
    return String(block?.text ?? '').trim()
  }

  throw new Error('Set OPENAI_API_KEY or ANTHROPIC_API_KEY in environment to extract images.')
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
    let sourceType: 'text' | 'csv' | 'pdf' | 'image' = 'text'
    let rawText = ''

    if (ct.includes('multipart/form-data')) {
      const form = await req.formData()
      const m = String(form.get('mode') || 'lineup')
      mode = m === 'fixtures' || m === 'events' ? m : 'lineup'

      const file = form.get('file')
      const textInput = String(form.get('text') || '')

      if (file && file instanceof File) {
        if (file.size > MAX_FILE_BYTES) {
          return NextResponse.json({ error: 'File exceeds 8 MB limit.' }, { status: 400 })
        }
        const mime = (file.type || '').toLowerCase()
        const name = file.name || ''

        if (IMAGE_MIME_RE.test(mime)) {
          if (!userIsAdmin) {
            return NextResponse.json(
              { error: 'Only admins can paste or upload images.' },
              { status: 403 },
            )
          }
          sourceType = 'image'
          const buf = Buffer.from(await file.arrayBuffer())
          rawText = await runVisionExtraction(mime, buf.toString('base64'), mode)
        } else if (mime === 'application/pdf' || /\.pdf$/i.test(name)) {
          sourceType = 'pdf'
          const buf = Buffer.from(await file.arrayBuffer())
          rawText = await extractPdfText(buf)
        } else if (
          mime === 'text/csv' ||
          mime === 'text/tab-separated-values' ||
          mime === 'text/plain' ||
          ALLOWED_TEXT_EXT_RE.test(name)
        ) {
          sourceType = /\.csv$/i.test(name) || mime === 'text/csv' ? 'csv' : 'text'
          rawText = await file.text()
        } else {
          return NextResponse.json(
            {
              error: userIsAdmin
                ? 'Allowed formats: image (PNG/JPG/WebP), PDF, CSV, or plain text.'
                : 'Allowed formats for staff: PDF, CSV, or plain text.',
            },
            { status: 400 },
          )
        }
      } else if (textInput.trim()) {
        rawText = textInput
      } else {
        return NextResponse.json({ error: 'Provide a file or text.' }, { status: 400 })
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
        rawText = await runVisionExtraction(mime, String(body.imageBase64), mode)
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
    return NextResponse.json({ error: String(err?.message ?? err) }, { status: 500 })
  }
}