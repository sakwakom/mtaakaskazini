/**
 * countries.ts
 * Fixed lists for drop-downs: every country with its nationality word (about 190), plus the regions
 * used for continental and world competitions. Kenya, Uganda and Tanzania are listed first.
 * matchCountry() and matchNationality() tidy old typed values (capitals, spacing, a few common
 * alternatives such as Ivory Coast or USA) and return null when nothing matches, so the old value is
 * left as it was. No imports.
 */
const RAW = `Algeria|Algerian;Angola|Angolan;Benin|Beninese;Botswana|Motswana;Burkina Faso|Burkinabe;Burundi|Burundian;Cameroon|Cameroonian;Cape Verde|Cape Verdean;Central African Republic|Central African;Chad|Chadian;Comoros|Comorian;Congo|Congolese;DR Congo|Congolese (DR);Côte d'Ivoire|Ivorian;Djibouti|Djiboutian;Egypt|Egyptian;Equatorial Guinea|Equatorial Guinean;Eritrea|Eritrean;Eswatini|Swazi;Ethiopia|Ethiopian;Gabon|Gabonese;Gambia|Gambian;Ghana|Ghanaian;Guinea|Guinean;Guinea-Bissau|Bissau-Guinean;Kenya|Kenyan;Lesotho|Basotho;Liberia|Liberian;Libya|Libyan;Madagascar|Malagasy;Malawi|Malawian;Mali|Malian;Mauritania|Mauritanian;Mauritius|Mauritian;Morocco|Moroccan;Mozambique|Mozambican;Namibia|Namibian;Niger|Nigerien;Nigeria|Nigerian;Rwanda|Rwandan;Sao Tome and Principe|Sao Tomean;Senegal|Senegalese;Seychelles|Seychellois;Sierra Leone|Sierra Leonean;Somalia|Somali;South Africa|South African;South Sudan|South Sudanese;Sudan|Sudanese;Tanzania|Tanzanian;Togo|Togolese;Tunisia|Tunisian;Uganda|Ugandan;Zambia|Zambian;Zimbabwe|Zimbabwean;Albania|Albanian;Andorra|Andorran;Armenia|Armenian;Austria|Austrian;Azerbaijan|Azerbaijani;Belarus|Belarusian;Belgium|Belgian;Bosnia and Herzegovina|Bosnian;Bulgaria|Bulgarian;Croatia|Croatian;Cyprus|Cypriot;Czech Republic|Czech;Denmark|Danish;England|English;Estonia|Estonian;Finland|Finnish;France|French;Georgia|Georgian;Germany|German;Greece|Greek;Hungary|Hungarian;Iceland|Icelandic;Ireland|Irish;Italy|Italian;Kosovo|Kosovan;Latvia|Latvian;Liechtenstein|Liechtensteiner;Lithuania|Lithuanian;Luxembourg|Luxembourgish;Malta|Maltese;Moldova|Moldovan;Monaco|Monegasque;Montenegro|Montenegrin;Netherlands|Dutch;North Macedonia|Macedonian;Northern Ireland|Northern Irish;Norway|Norwegian;Poland|Polish;Portugal|Portuguese;Romania|Romanian;Russia|Russian;San Marino|Sammarinese;Scotland|Scottish;Serbia|Serbian;Slovakia|Slovak;Slovenia|Slovenian;Spain|Spanish;Sweden|Swedish;Switzerland|Swiss;Turkey|Turkish;Ukraine|Ukrainian;Wales|Welsh;Afghanistan|Afghan;Bahrain|Bahraini;Bangladesh|Bangladeshi;Bhutan|Bhutanese;Brunei|Bruneian;Cambodia|Cambodian;China|Chinese;India|Indian;Indonesia|Indonesian;Iran|Iranian;Iraq|Iraqi;Israel|Israeli;Japan|Japanese;Jordan|Jordanian;Kazakhstan|Kazakh;Kuwait|Kuwaiti;Kyrgyzstan|Kyrgyz;Laos|Laotian;Lebanon|Lebanese;Malaysia|Malaysian;Maldives|Maldivian;Mongolia|Mongolian;Myanmar|Burmese;Nepal|Nepalese;North Korea|North Korean;Oman|Omani;Pakistan|Pakistani;Palestine|Palestinian;Philippines|Filipino;Qatar|Qatari;Saudi Arabia|Saudi;Singapore|Singaporean;South Korea|South Korean;Sri Lanka|Sri Lankan;Syria|Syrian;Tajikistan|Tajik;Thailand|Thai;Timor-Leste|Timorese;Turkmenistan|Turkmen;United Arab Emirates|Emirati;Uzbekistan|Uzbek;Vietnam|Vietnamese;Yemen|Yemeni;Antigua and Barbuda|Antiguan;Argentina|Argentine;Bahamas|Bahamian;Barbados|Barbadian;Belize|Belizean;Bolivia|Bolivian;Brazil|Brazilian;Canada|Canadian;Chile|Chilean;Colombia|Colombian;Costa Rica|Costa Rican;Cuba|Cuban;Dominican Republic|Dominican;Ecuador|Ecuadorian;El Salvador|Salvadoran;Grenada|Grenadian;Guatemala|Guatemalan;Guyana|Guyanese;Haiti|Haitian;Honduras|Honduran;Jamaica|Jamaican;Mexico|Mexican;Nicaragua|Nicaraguan;Panama|Panamanian;Paraguay|Paraguayan;Peru|Peruvian;Saint Lucia|Saint Lucian;Suriname|Surinamese;Trinidad and Tobago|Trinidadian;United States|American;Uruguay|Uruguayan;Venezuela|Venezuelan;Australia|Australian;Fiji|Fijian;Kiribati|I-Kiribati;Marshall Islands|Marshallese;Micronesia|Micronesian;Nauru|Nauruan;New Zealand|New Zealander;Palau|Palauan;Papua New Guinea|Papua New Guinean;Samoa|Samoan;Solomon Islands|Solomon Islander;Tonga|Tongan;Tuvalu|Tuvaluan;Vanuatu|Ni-Vanuatu`

const PIN = ['Kenya', 'Uganda', 'Tanzania']
const pinned = (a: string, b: string) => {
  const x = PIN.indexOf(a),
    y = PIN.indexOf(b)
  return (x < 0 ? 99 : x) - (y < 0 ? 99 : y) || a.localeCompare(b)
}
export const COUNTRIES = RAW.split(';')
  .map((s) => {
    const [name, demonym] = s.split('|')
    return { name, demonym }
  })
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
  cotedivoire: "Côte d'Ivoire",
  drc: 'DR Congo',
  democraticrepublicofthecongo: 'DR Congo',
  usa: 'United States',
  us: 'United States',
  america: 'United States',
  uae: 'United Arab Emirates',
  swaziland: 'Eswatini',
  czechia: 'Czech Republic',
  uk: 'England',
}

export function matchCountry(v: unknown): string | null {
  const k = norm(v)
  if (!k) return null
  return (
    [...REGIONS, ...COUNTRIES.map((c) => c.name)].find((n) => norm(n) === k) ?? ALIAS[k] ?? null
  )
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
