
import { headers } from 'next/headers'
import type { Payload } from 'payload'
import { getPayloadClient } from '@/lib/articles'
import { PREVIEW_AGENT_USER, isMockPreviewActive } from '@/lib/dataEngine/previewSeed'

export async function getCurrentUser() {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  return user
}

export async function getDataEngineUser(existingPayload?: Payload) {
  const payload = existingPayload ?? (await getPayloadClient())
  const { user } = await payload.auth({ headers: await headers() })
  if (user) return user
  if (isMockPreviewActive(payload)) return PREVIEW_AGENT_USER
  return null
}