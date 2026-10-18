/**
 * upload.ts
 * Hero image helpers for forms. readImage() checks an uploaded file (JPG, PNG or WebP by its file
 * signature, up to 3 MB) before any other work; storeImage() saves it to the Media library and
 * returns its id. A missing file is fine: image is null.
 */
import { getPayloadClient } from './articles'

const MAX = 3 * 1024 * 1024
const KINDS = [
  {
    type: 'image/jpeg',
    ext: 'jpg',
    ok: (b: Buffer) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    type: 'image/png',
    ext: 'png',
    ok: (b: Buffer) => b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])),
  },
  {
    type: 'image/webp',
    ext: 'webp',
    ok: (b: Buffer) =>
      b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP',
  },
]

export type HeroImage = { buf: Buffer; type: string; ext: string }

export async function readImage(
  v: FormDataEntryValue | null,
): Promise<{ ok: true; image: HeroImage | null } | { ok: false; error: string }> {
  if (!(v instanceof File) || v.size === 0) return { ok: true, image: null }
  if (v.size > MAX) return { ok: false, error: 'The image is too large (3 MB at most).' }
  const buf = Buffer.from(await v.arrayBuffer())
  const kind = KINDS.find((k) => k.type === v.type && k.ok(buf))
  return kind
    ? { ok: true, image: { buf, type: kind.type, ext: kind.ext } }
    : { ok: false, error: 'Use a JPG, PNG or WebP image.' }
}

export async function storeImage(img: HeroImage, alt: string): Promise<number> {
  const payload = await getPayloadClient()
  const doc = await payload.create({
    collection: 'media',
    data: { alt: alt.slice(0, 120) } as never,
    file: {
      data: img.buf,
      mimetype: img.type,
      name: `hero-${Date.now()}.${img.ext}`,
      size: img.buf.length,
    },
    overrideAccess: true,
  })
  return doc.id as number
}
