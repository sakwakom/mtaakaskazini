/**
 * /api/data-engine/scouting/branding
 * GET  - returns authenticated user's live scouting-tier capabilities + co-brand info + base64 logo
 * POST - updates co-brand name/handle/URL/logo (requires coBrandCards permission from admin global)
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server'
import { canAccessLabVisuals } from '@/access/roles'
import { getPayloadClient } from '@/lib/articles'
import { getDataEngineUser } from '@/lib/auth'
import { resolveBrandLogoDataUri } from '@/lib/dataEngine/brandLogoDataUri'
import {
  isValidBrandHttpsUrl,
  resolveScoutingCapabilities,
  sanitizeBrandHandle,
  validateBrandLogoMeta,
} from '@/lib/dataEngine/scoutingPermissions'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const payload = await getPayloadClient()
    const user: any = await getDataEngineUser(payload)
    if (!user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
    }
    if (!canAccessLabVisuals(user)) {
      return NextResponse.json({ error: 'Lab visuals access required.' }, { status: 403 })
    }

    const globalDoc = await payload
      .findGlobal({ slug: 'scouting-tier-permissions' as any, overrideAccess: true })
      .catch(() => null)
    const capabilities = resolveScoutingCapabilities(user, globalDoc as any)
    const logo = capabilities.coBrandCards
      ? await resolveBrandLogoDataUri(payload, user.brandLogo)
      : { dataUri: null, logoId: null }

    return NextResponse.json({
      capabilities,
      verifiedPro: Boolean(user.verifiedPro),
      branding: {
        displayName: String(user.brandDisplayName ?? '').slice(0, 60),
        handle: sanitizeBrandHandle(user.brandHandle),
        url: String(user.brandUrl ?? '').slice(0, 160),
        logoId: logo.logoId,
        logoDataUri: logo.dataUri,
      },
    })
  } catch {
    return NextResponse.json({ error: 'Could not load scouting branding.' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const payload = await getPayloadClient()
    const user: any = await getDataEngineUser(payload)
    if (!user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
    }
    if (!canAccessLabVisuals(user)) {
      return NextResponse.json({ error: 'Lab visuals access required.' }, { status: 403 })
    }

    const globalDoc = await payload
      .findGlobal({ slug: 'scouting-tier-permissions' as any, overrideAccess: true })
      .catch(() => null)
    const capabilities = resolveScoutingCapabilities(user, globalDoc as any)
    if (!capabilities.coBrandCards) {
      return NextResponse.json(
        { error: 'Co-branding is not enabled for your current scouting tier.' },
        { status: 403 },
      )
    }

    const body = await req.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 })
    }

    const displayName = String((body as any).displayName ?? '')
      .trim()
      .replace(/[<>&"]/g, '')
      .slice(0, 60)
    const handle = sanitizeBrandHandle((body as any).handle)
    const url = String((body as any).url ?? '').trim().slice(0, 160)

    if (!isValidBrandHttpsUrl(url)) {
      return NextResponse.json(
        { error: 'Brand website URL must be a valid public https:// link.' },
        { status: 400 },
      )
    }

    const patch: Record<string, any> = {
      brandDisplayName: displayName,
      brandHandle: handle,
      brandUrl: url,
    }

    if (Object.prototype.hasOwnProperty.call(body, 'brandLogoId')) {
      const rawLogoId = (body as any).brandLogoId
      if (!rawLogoId) {
        patch.brandLogo = null
      } else {
        const mediaDoc: any = await payload
          .findByID({ collection: 'media', id: rawLogoId, depth: 0, overrideAccess: true })
          .catch(() => null)
        if (!mediaDoc) {
          return NextResponse.json({ error: 'Logo media record not found.' }, { status: 400 })
        }
        const check = validateBrandLogoMeta({
          mimeType: mediaDoc.mimeType,
          filesize: mediaDoc.filesize,
        })
        if (!check.ok) {
          return NextResponse.json({ error: check.error }, { status: 400 })
        }
        patch.brandLogo = mediaDoc.id
      }
    }

    const updated: any = await payload.update({
      collection: 'users',
      id: user.id,
      data: patch as any,
      overrideAccess: true,
    })

    const logo = await resolveBrandLogoDataUri(payload, updated?.brandLogo)

    return NextResponse.json({
      ok: true,
      branding: {
        displayName,
        handle,
        url,
        logoId: logo.logoId,
        logoDataUri: logo.dataUri,
      },
    })
  } catch {
    return NextResponse.json({ error: 'Could not save scouting branding.' }, { status: 500 })
  }
}
