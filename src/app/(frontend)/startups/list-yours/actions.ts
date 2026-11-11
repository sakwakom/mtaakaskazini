'use server'
/**
 * actions.ts
 * Saves a public startup submission as PENDING for an editor. Checks the required fields, links and
 * founded year, blocks a repeated name, ignores bots (a hidden field), and allows 3 submissions per hour
 * per visitor. The contact email is stored for staff only. Returns a message for the form.
 */
import { headers } from 'next/headers'
import { getPayloadClient } from '@/lib/articles'
import { matchCountry } from '@/lib/countries'
import { TEAM_SIZES } from '@/collections/Startups'

export type FormState = { ok: boolean; message: string }
const seen = new Map<string, number[]>()
const url = (v: string) => !v || /^https?:\/\//i.test(v)

export async function submitStartup(_: FormState, f: FormData): Promise<FormState> {
  if (String(f.get('company_site') ?? '')) return { ok: true, message: 'Thank you.' }
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local'
  const now = Date.now(),
    hits = (seen.get(ip) ?? []).filter((t) => now - t < 3600_000)
  if (hits.length >= 3)
    return {
      ok: false,
      message: 'Too many submissions from this connection. Try again in an hour.',
    }
  const g = (k: string) => String(f.get(k) ?? '').trim()
  const name = g('name'),
    tagline = g('tagline'),
    email = g('email'),
    website = g('website'),
    niche = Number(g('niche')),
    year = Number(g('founded'))
  if (name.length < 2 || name.length > 80)
    return { ok: false, message: 'Enter the startup name (2 to 80 characters).' }
  if (tagline.length < 10 || tagline.length > 160)
    return { ok: false, message: 'The one-line description needs 10 to 160 characters.' }
  if (!niche) return { ok: false, message: 'Choose a sector.' }
  if (!/^\S+@\S+\.\S+$/.test(email)) return { ok: false, message: 'Enter a valid contact email.' }
  if (!url(website) || !url(g('linkedin')))
    return { ok: false, message: 'Links must start with https://' }
  if (year && (year < 1990 || year > new Date().getFullYear()))
    return { ok: false, message: 'Check the founded year.' }
  const founderName = g('founderName')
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
  const size = TEAM_SIZES.includes(g('size')) ? g('size') : undefined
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
      linkedin: g('linkedin') || undefined,
      description: g('description').slice(0, 1200) || undefined,
      country: matchCountry(g('country')) ?? undefined,
      city: g('city') || undefined,
      foundedYear: year || undefined,
      teamSize: size,
      bootstrapped: f.get('bootstrapped') === 'on',
      seeking: f.get('seeking') === 'on',
      seekingNote: g('seekingNote').slice(0, 400) || undefined,
      founders: founderName
        ? [
            {
              name: founderName,
              role: g('founderRole') || undefined,
              bio: g('founderBio').slice(0, 600) || undefined,
            },
          ]
        : [],
    } as any,
  })
  seen.set(ip, [...hits, now])
  return {
    ok: true,
    message:
      'Thank you. Your startup is waiting for review by an editor and will appear once approved.',
  }
}
