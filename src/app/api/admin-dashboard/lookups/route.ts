import { NextResponse } from 'next/server'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'

export async function GET(req: Request) {
  const user = await getCurrentUser()
  if (!user) return new Response('Unauthorized', { status: 401 })

  const { searchParams } = new URL(req.url)
  const collection = searchParams.get('collection')
  if (!collection) return new Response('Missing collection', { status: 400 })

  const payload = await getPayloadClient()
  const result = await payload.find({
    collection: collection as any,
    limit: 1000,
    depth: 0,
    overrideAccess: true,
    sort: 'name',
  })

  return NextResponse.json(
    result.docs.map((d: any) => ({
      value: d.id,
      label: d.name || d.title || d.id,
    }))
  )
}