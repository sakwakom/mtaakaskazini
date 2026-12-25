/**
 * brandLogoDataUri.ts
 * Server-only helper that safely converts a Payload `media` document into a base64 data URI
 * so VisualsBuilder SVG -> Canvas -> PNG exports never hit CORS tainting.
 * Strictly allows PNG, JPG, and WebP <= 1 MB from local media disk (no arbitrary SSRF fetches).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import fs from 'node:fs/promises'
import path from 'node:path'
import { ALLOWED_BRAND_LOGO_MIMES, MAX_BRAND_LOGO_BYTES, validateBrandLogoMeta } from './scoutingPermissions'

export async function resolveBrandLogoDataUri(
  payload: any,
  brandLogoField: unknown,
): Promise<{ dataUri: string | null; logoId: string | null }> {
  if (!brandLogoField) return { dataUri: null, logoId: null }

  try {
    let mediaDoc: any = null
    if (typeof brandLogoField === 'object' && (brandLogoField as any).filename) {
      mediaDoc = brandLogoField
    } else {
      const id = typeof brandLogoField === 'object' ? (brandLogoField as any).id : brandLogoField
      if (!id) return { dataUri: null, logoId: null }
      mediaDoc = await payload
        .findByID({ collection: 'media', id, depth: 0, overrideAccess: true })
        .catch(() => null)
    }

    if (!mediaDoc?.id) return { dataUri: null, logoId: null }
    const logoId = String(mediaDoc.id)
    const mime = String(mediaDoc.mimeType ?? '').toLowerCase()
    const check = validateBrandLogoMeta({ mimeType: mime, filesize: mediaDoc.filesize })
    if (!check.ok || !ALLOWED_BRAND_LOGO_MIMES.has(mime)) {
      return { dataUri: null, logoId }
    }

    const filename = path.basename(String(mediaDoc.filename ?? ''))
    if (!filename) return { dataUri: null, logoId }

    // Read strictly from local media folder (resolve + containment guard)
    const mediaRoot = path.resolve(process.cwd(), 'media')
    const candidate = path.resolve(mediaRoot, filename)
    if (!candidate.startsWith(mediaRoot + path.sep)) {
      return { dataUri: null, logoId }
    }

    const buf = await fs.readFile(candidate).catch(() => null)
    if (!buf || buf.byteLength === 0 || buf.byteLength > MAX_BRAND_LOGO_BYTES) {
      return { dataUri: null, logoId }
    }

    return {
      dataUri: `data:${mime};base64,${buf.toString('base64')}`,
      logoId,
    }
  } catch {
    return { dataUri: null, logoId: null }
  }
}
