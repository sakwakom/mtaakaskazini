/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { authenticateRequest, jsonError } from '@/lib/dataEngine/auth'

export async function POST(req: Request) {
  const { payload, user } = await authenticateRequest(req)
  if (!user) return jsonError('Sign in first.', 401)

  const currentRoles: string[] = Array.isArray(user.roles) ? user.roles : [user.role || 'reader']
  if (currentRoles.includes('team-agent') || currentRoles.includes('super-agent')) {
    return NextResponse.json({ onboarded: true, roles: currentRoles })
  }

  const nextRoles = Array.from(new Set([...currentRoles, 'team-agent']))
  await payload.update({
    collection: 'users',
    id: user.id,
    data: { roles: nextRoles } as any,
    overrideAccess: true,
  })

  return NextResponse.json({ onboarded: true, roles: nextRoles })
}