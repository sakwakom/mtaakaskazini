import { NextResponse } from 'next/server'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'

export async function GET() {
  const user: any = await getCurrentUser()
  if (!user || (user.role !== 'admin' && user.role !== 'editor')) {
    return new Response('Unauthorized', { status: 401 })
  }

  const payload = await getPayloadClient()
  const comps = await payload.find({
    collection: 'competitions',
    limit: 2000,
    depth: 1,
    overrideAccess: true,
  })

  // Build CSV rows
  const headers = ['ID', 'Name', 'Season', 'Series', 'Sport', 'Gender', 'Tier', 'Active']
  const rows = comps.docs.map((c: any) => {
    const sport = typeof c.sport === 'object' ? c.sport?.name : c.sport
    const gender = c.gender || ''
    return [
      c.id,
      `"${String(c.name).replace(/"/g, '""')}"`,
      `"${c.season || ''}"`,
      `"${c.series || ''}"`,
      `"${sport || ''}"`,
      `"${gender}"`,
      c.tier || '',
      c.active ? 'Yes' : 'No'
    ].join(',')
  })

  const csv = [headers.join(','), ...rows].join('\n')

  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': 'attachment; filename="kaskazini-competitions-export.csv"',
    },
  })
}