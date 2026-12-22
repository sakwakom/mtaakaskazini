import { NextResponse } from 'next/server'
import { getPayloadClient } from '@/lib/articles'

export const idOf = (v: unknown): number | string | null =>
  v && typeof v === 'object' ? ((v as any).id ?? (v as any).value ?? null) : ((v as any) ?? null)

export const parseId = (raw: string): number | string =>
  /^\d+$/.test(raw) ? Number(raw) : raw

import { PREVIEW_AGENT_USER, isMockPreviewActive } from './previewSeed'

export async function authenticateRequest(req: Request) {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: req.headers })
  if (!user && isMockPreviewActive(payload)) {
    return { payload, user: PREVIEW_AGENT_USER as any }
  }
  return { payload, user: user as any }
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status })
}