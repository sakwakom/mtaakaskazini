/**
 * counties.ts
 * The 47 counties of Kenya, in alphabetical order, as options for a select field, plus helpers:
 * isKenya() says whether a country value means Kenya, and matchCounty() turns a typed county (any
 * capitalisation, with or without the word "County", with or without spaces and hyphens) into its
 * official spelling, or null. Pure data (no imports), so collections, pages and import scripts can
 * all use it.
 */
export const KENYA_COUNTIES = [
  'Baringo',
  'Bomet',
  'Bungoma',
  'Busia',
  'Elgeyo-Marakwet',
  'Embu',
  'Garissa',
  'Homa Bay',
  'Isiolo',
  'Kajiado',
  'Kakamega',
  'Kericho',
  'Kiambu',
  'Kilifi',
  'Kirinyaga',
  'Kisii',
  'Kisumu',
  'Kitui',
  'Kwale',
  'Laikipia',
  'Lamu',
  'Machakos',
  'Makueni',
  'Mandera',
  'Marsabit',
  'Meru',
  'Migori',
  'Mombasa',
  "Murang'a",
  'Nairobi',
  'Nakuru',
  'Nandi',
  'Narok',
  'Nyamira',
  'Nyandarua',
  'Nyeri',
  'Samburu',
  'Siaya',
  'Taita-Taveta',
  'Tana River',
  'Tharaka-Nithi',
  'Trans-Nzoia',
  'Turkana',
  'Uasin Gishu',
  'Vihiga',
  'Wajir',
  'West Pokot',
]

export const COUNTY_OPTIONS = KENYA_COUNTIES.map((c) => ({ label: c, value: c }))

/** True when the country value means Kenya ("Kenya", " kenya ", "KE"). */
export const isKenya = (country: unknown) => {
  const c = String(country ?? '')
    .trim()
    .toLowerCase()
  return c === 'kenya' || c === 'ke'
}

const squash = (s: string) =>
  s
    .toLowerCase()
    .replace(/\bcounty\b/g, '')
    .replace(/[^a-z]/g, '')
const BY_KEY = new Map<string, string>(KENYA_COUNTIES.map((c) => [squash(c), c]))

/** "nairobi county", "Homabay", "Murang'a" or "muranga" become the official spelling; unknown gives null. */
export const matchCounty = (raw: unknown): string | null =>
  BY_KEY.get(squash(String(raw ?? ''))) ?? null
