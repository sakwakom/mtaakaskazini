/**
 * countries.ts
 * Fixed lists for drop-downs: countries (all 54 African countries plus the main rugby and football
 * nations) with their nationality words, and the continents and "World" for competitions. Kenya,
 * Uganda and Tanzania are listed first. matchCountry() and matchNationality() tidy old typed values
 * (capitals, spacing, a few common alternatives such as Ivory Coast or USA); they return null when
 * nothing matches, so the old value is left as it was. No imports.
 */
const RAW = `Algeria|Algerian;Angola|Angolan;Argentina|Argentine;Australia|Australian;Belgium|Belgian;Benin|Beninese;Botswana|Motswana;Brazil|Brazilian;Burkina Faso|Burkinabe;Burundi|Burundian;Cameroon|Cameroonian;Canada|Canadian;Cape Verde|Cape Verdean;Central African Republic|Central African;Chad|Chadian;China|Chinese;Comoros|Comorian;Congo|Congolese;Côte d'Ivoire|Ivorian;DR Congo|Congolese (DR);Djibouti|Djiboutian;Egypt|Egyptian;England|English;Equatorial Guinea|Equatorial Guinean;Eritrea|Eritrean;Eswatini|Swazi;Ethiopia|Ethiopian;Fiji|Fijian;France|French;Gabon|Gabonese;Gambia|Gambian;Germany|German;Ghana|Ghanaian;Guinea|Guinean;Guinea-Bissau|Bissau-Guinean;India|Indian;Ireland|Irish;Italy|Italian;Jamaica|Jamaican;Japan|Japanese;Kenya|Kenyan;Lesotho|Basotho;Liberia|Liberian;Libya|Libyan;Madagascar|Malagasy;Malawi|Malawian;Mali|Malian;Mauritania|Mauritanian;Mauritius|Mauritian;Morocco|Moroccan;Mozambique|Mozambican;Namibia|Namibian;Netherlands|Dutch;New Zealand|New Zealander;Niger|Nigerien;Nigeria|Nigerian;Portugal|Portuguese;Rwanda|Rwandan;Samoa|Samoan;Saudi Arabia|Saudi;Scotland|Scottish;Sao Tome and Principe|Sao Tomean;Senegal|Senegalese;Seychelles|Seychellois;Sierra Leone|Sierra Leonean;Somalia|Somali;South Africa|South African;South Sudan|South Sudanese;Spain|Spanish;Sudan|Sudanese;Tanzania|Tanzanian;Togo|Togolese;Tonga|Tongan;Tunisia|Tunisian;Uganda|Ugandan;United Arab Emirates|Emirati;United States|American;Wales|Welsh;Zambia|Zambian;Zimbabwe|Zimbabwean`

const PIN = ['Kenya', 'Uganda', 'Tanzania']
const pairs = RAW.split(';').map((s) => s.split('|') as [string, string])
const pinned = (a: string, b: string) => {
  const x = PIN.indexOf(a),
    y = PIN.indexOf(b)
  return (x < 0 ? 99 : x) - (y < 0 ? 99 : y) || a.localeCompare(b)
}

export const COUNTRIES = pairs
  .map(([name, demonym]) => ({ name, demonym }))
  .sort((a, b) => pinned(a.name, b.name))
export const REGIONS = [
  'Africa',
  'East Africa',
  'World',
  'Europe',
  'Asia',
  'South America',
  'North America',
  'Oceania',
]

export const COUNTRY_OPTIONS = COUNTRIES.map((c) => ({ label: c.name, value: c.name }))
export const COMPETITION_COUNTRY_OPTIONS = [
  ...REGIONS.map((r) => ({ label: r, value: r })),
  ...COUNTRY_OPTIONS,
]
export const NATIONALITY_OPTIONS = COUNTRIES.map((c) => ({ label: c.demonym, value: c.demonym }))

const norm = (s: unknown) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/[^a-z]/g, '')
const ALIAS: Record<string, string> = {
  ivorycoast: "Côte d'Ivoire",
  drc: 'DR Congo',
  democraticrepublicofthecongo: 'DR Congo',
  usa: 'United States',
  us: 'United States',
  america: 'United States',
  uae: 'United Arab Emirates',
  swaziland: 'Eswatini',
  gambiathe: 'Gambia',
}

export function matchCountry(v: unknown): string | null {
  const k = norm(v)
  if (!k) return null
  const all = [...REGIONS, ...COUNTRIES.map((c) => c.name)]
  return all.find((n) => norm(n) === k) ?? ALIAS[k] ?? null
}

/** "kenyan", "Kenya" and "KENYAN " all give "Kenyan". */
export function matchNationality(v: unknown): string | null {
  const k = norm(v)
  if (!k) return null
  const hit = COUNTRIES.find((c) => norm(c.demonym) === k || norm(c.name) === k)
  if (hit) return hit.demonym
  const alias = ALIAS[k]
  return alias ? (COUNTRIES.find((c) => c.name === alias)?.demonym ?? null) : null
}
