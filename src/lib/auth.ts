
import { headers } from 'next/headers'
import { getPayloadClient } from '@/lib/articles'

export async function getCurrentUser() {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  return user
}