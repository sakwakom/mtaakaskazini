'use server'
/**
 * actions.ts
 * Saves a public startup submission as PENDING for an editor. Checks the required fields, links and
 * founded year, blocks a repeated name, ignores bots (a hidden field), and allows 3 submissions per hour
 * per visitor. The contact email is stored for staff only. Returns a message for the form.
 */
import { headers } from 'next/headers'
import { z } from 'zod'
import { getPayloadClient } from '@/lib/articles'
import { rateLimited } from '@/lib/analytics'
import { matchCountry } from '@/lib/countries'
import { getClientIp } from '@/lib/requestIp'
import { TEAM_SIZES } from '@/collections/Startups'

export type FormState = { ok: boolean; message: string }

const StartupSubmitSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Enter the startup name (2 to 80 characters).')
      .max(80, 'Enter the startup name (2 to 80 characters).'),
    tagline: z
      .string()
      .trim()
      .min(10, 'The one-line description needs 10 to 160 characters.')
      .max(160, 'The one-line description needs 10 to 160 characters.'),
    niche: z.coerce.number().int().positive('Choose a sector.'),
    email: z.string().trim().email('Enter a valid contact email.').max(120),
    website: z
      .string()
      .trim()
      .refine((v) => !v || /^https?:\/\//i.test(v), 'Links must start with https://'),
    linkedin: z
      .string()
      .trim()
      .refine((v) => !v || /^https?:\/\//i.test(v), 'Links must start with https://'),
    foundedRaw: z.string().trim(),
    description: z.string().trim().max(1200),
    country: z.string().trim().max(80),
    city: z.string().trim().max(80),
    size: z.string().trim(),
    founderName: z.string().trim().max(80),
    founderRole: z.string().trim().max(80),
    founderBio: z.string().trim().max(600),
    seekingNote: z.string().trim().max(400),
  })
  .strict()

export async function submitStartup(_: FormState, f: FormData): Promise<FormState> {
  if (String(f.get('company_site') ?? '')) return { ok: true, message: 'Thank you.' }
  const ip = getClientIp(await headers())
  if (rateLimited(`startup:${ip}`, 3, 3_600_000))
    return {
      ok: false,
      message: 'Too many submissions from this connection. Try again in an hour.',
    }

  const g = (k: string) => String(f.get(k) ?? '').trim()
  const parsed = StartupSubmitSchema.safeParse({
    name: g('name'),
    tagline: g('tagline'),
    niche: g('niche'),
    email: g('email'),
    website: g('website'),
    linkedin: g('linkedin'),
    foundedRaw: g('founded'),
    description: g('description').slice(0, 1200),
    country: g('country'),
    city: g('city'),
    size: g('size'),
    founderName: g('founderName'),
    founderRole: g('founderRole'),
    founderBio: g('founderBio').slice(0, 600),
    seekingNote: g('seekingNote').slice(0, 400),
  })
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message || 'Check your form details.' }
  }

  const { name, tagline, email, website, linkedin, niche, foundedRaw, founderName } = parsed.data
  const year = foundedRaw ? Number(foundedRaw) : 0
  if (year && (year < 1990 || year > new Date().getFullYear()))
    return { ok: false, message: 'Check the founded year.' }
  const payload = await getPayloadClient()
  const dup = await payload.find({
    collection: 'startups',
    where: { name: { like: name } },
    limit: 5,
    depth: 0,
    overrideAccess: true,
  })
  if ((dup.docs as any[]).some((d) => String(d.name).trim().toLowerCase() === name.toLowerCase()))
    return {
      ok: false,
      message: 'A startup with this name is already listed or waiting for review.',
    }
  const size = TEAM_SIZES.includes(parsed.data.size) ? parsed.data.size : undefined
  await payload.create({
    collection: 'startups',
    overrideAccess: true,
    data: {
      name,
      tagline,
      status: 'pending',
      niche,
      contactEmail: email,
      website: website || undefined,
      linkedin: linkedin || undefined,
      description: parsed.data.description || undefined,
      country: matchCountry(parsed.data.country) ?? undefined,
      city: parsed.data.city || undefined,
      foundedYear: year || undefined,
      teamSize: size,
      bootstrapped: f.get('bootstrapped') === 'on',
      seeking: f.get('seeking') === 'on',
      seekingNote: parsed.data.seekingNote || undefined,
      founders: founderName
        ? [
            {
              name: founderName,
              role: parsed.data.founderRole || undefined,
              bio: parsed.data.founderBio || undefined,
            },
          ]
        : [],
    } as any,
  })
  return {
    ok: true,
    message:
      'Thank you. Your startup is waiting for review by an editor and will appear once approved.',
  }
}
