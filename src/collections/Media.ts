import { APIError, type CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024

const ALLOWED_SIGNATURES: Array<{ mime: string; matches: (buf: Buffer) => boolean }> = [
  {
    mime: 'image/jpeg',
    matches: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    mime: 'image/png',
    matches: (b) =>
      b.length >= 4 && b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])),
  },
  {
    mime: 'image/webp',
    matches: (b) =>
      b.length >= 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP',
  },
  {
    mime: 'image/gif',
    matches: (b) => {
      const hdr = b.toString('ascii', 0, 6)
      return hdr === 'GIF87a' || hdr === 'GIF89a'
    },
  },
]

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: () => true,
    create: ({ req }) => isStaff(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeOperation: [
      ({ operation, req }) => {
        if ((operation === 'create' || operation === 'update') && req.file) {
          const { data, mimetype, size } = req.file
          if (typeof size === 'number' && size > MAX_UPLOAD_BYTES) {
            throw new APIError('Uploaded media file exceeds the 5 MB limit.', 400)
          }
          if (Buffer.isBuffer(data)) {
            if (data.length > MAX_UPLOAD_BYTES) {
              throw new APIError('Uploaded media file exceeds the 5 MB limit.', 400)
            }
            const matched = ALLOWED_SIGNATURES.find(
              (sig) => sig.mime === mimetype && sig.matches(data),
            )
            if (!matched) {
              throw new APIError('Unsupported or invalid image format. Use JPG, PNG, WebP, or GIF.', 400)
            }
          }
        }
      },
    ],
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
  ],
  upload: {
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  },
}
