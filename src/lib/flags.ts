/**
 * flags.ts
 * Flag images for nationalities. flagFor("Kenyan") or flagFor("Kenya") gives { code, url, country }.
 * Squad players store a nationality word (Kenyan); countries.ts maps each word to its country, and
 * this file maps each country to its ISO code. Images come from flagcdn.com (a plain <img>, so no
 * Next image config is needed). Unknown values return null and the page simply shows no flag.
 */
import { COUNTRIES } from './countries'

const ISO: Record<string, string> = {
  Algeria: 'dz', Angola: 'ao', Benin: 'bj', Botswana: 'bw', 'Burkina Faso': 'bf', Burundi: 'bi',
  Cameroon: 'cm', 'Cape Verde': 'cv', 'Central African Republic': 'cf', Chad: 'td', Comoros: 'km',
  Congo: 'cg', 'DR Congo': 'cd', "C\u00f4te d'Ivoire": 'ci', Djibouti: 'dj', Egypt: 'eg',
  'Equatorial Guinea': 'gq', Eritrea: 'er', Eswatini: 'sz', Ethiopia: 'et', Gabon: 'ga',
  Gambia: 'gm', Ghana: 'gh', Guinea: 'gn', 'Guinea-Bissau': 'gw', Kenya: 'ke', Lesotho: 'ls',
  Liberia: 'lr', Libya: 'ly', Madagascar: 'mg', Malawi: 'mw', Mali: 'ml', Mauritania: 'mr',
  Mauritius: 'mu', Morocco: 'ma', Mozambique: 'mz', Namibia: 'na', Niger: 'ne', Nigeria: 'ng',
  Rwanda: 'rw', 'Sao Tome and Principe': 'st', Senegal: 'sn', Seychelles: 'sc',
  'Sierra Leone': 'sl', Somalia: 'so', 'South Africa': 'za', 'South Sudan': 'ss', Sudan: 'sd',
  Tanzania: 'tz', Togo: 'tg', Tunisia: 'tn', Uganda: 'ug', Zambia: 'zm', Zimbabwe: 'zw',
  Albania: 'al', Andorra: 'ad', Armenia: 'am', Austria: 'at', Azerbaijan: 'az', Belarus: 'by',
  Belgium: 'be', 'Bosnia and Herzegovina': 'ba', Bulgaria: 'bg', Croatia: 'hr', Cyprus: 'cy',
  'Czech Republic': 'cz', Denmark: 'dk', England: 'gb-eng', Estonia: 'ee', Finland: 'fi',
  France: 'fr', Georgia: 'ge', Germany: 'de', Greece: 'gr', Hungary: 'hu', Iceland: 'is',
  Ireland: 'ie', Italy: 'it', Kosovo: 'xk', Latvia: 'lv', Liechtenstein: 'li', Lithuania: 'lt',
  Luxembourg: 'lu', Malta: 'mt', Moldova: 'md', Monaco: 'mc', Montenegro: 'me',
  Netherlands: 'nl', 'North Macedonia': 'mk', 'Northern Ireland': 'gb-nir', Norway: 'no',
  Poland: 'pl', Portugal: 'pt', Romania: 'ro', Russia: 'ru', 'San Marino': 'sm',
  Scotland: 'gb-sct', Serbia: 'rs', Slovakia: 'sk', Slovenia: 'si', Spain: 'es', Sweden: 'se',
  Switzerland: 'ch', Turkey: 'tr', Ukraine: 'ua', Wales: 'gb-wls', Afghanistan: 'af',
  Bahrain: 'bh', Bangladesh: 'bd', Bhutan: 'bt', Brunei: 'bn', Cambodia: 'kh', China: 'cn',
  India: 'in', Indonesia: 'id', Iran: 'ir', Iraq: 'iq', Israel: 'il', Japan: 'jp', Jordan: 'jo',
  Kazakhstan: 'kz', Kuwait: 'kw', Kyrgyzstan: 'kg', Laos: 'la', Lebanon: 'lb', Malaysia: 'my',
  Maldives: 'mv', Mongolia: 'mn', Myanmar: 'mm', Nepal: 'np', 'North Korea': 'kp', Oman: 'om',
  Pakistan: 'pk', Palestine: 'ps', Philippines: 'ph', Qatar: 'qa', 'Saudi Arabia': 'sa',
  Singapore: 'sg', 'South Korea': 'kr', 'Sri Lanka': 'lk', Syria: 'sy', Tajikistan: 'tj',
  Thailand: 'th', 'Timor-Leste': 'tl', Turkmenistan: 'tm', 'United Arab Emirates': 'ae',
  Uzbekistan: 'uz', Vietnam: 'vn', Yemen: 'ye', 'Antigua and Barbuda': 'ag', Argentina: 'ar',
  Bahamas: 'bs', Barbados: 'bb', Belize: 'bz', Bolivia: 'bo', Brazil: 'br', Canada: 'ca',
  Chile: 'cl', Colombia: 'co', 'Costa Rica': 'cr', Cuba: 'cu', 'Dominican Republic': 'do',
  Ecuador: 'ec', 'El Salvador': 'sv', Grenada: 'gd', Guatemala: 'gt', Guyana: 'gy', Haiti: 'ht',
  Honduras: 'hn', Jamaica: 'jm', Mexico: 'mx', Nicaragua: 'ni', Panama: 'pa', Paraguay: 'py',
  Peru: 'pe', 'Saint Lucia': 'lc', Suriname: 'sr', 'Trinidad and Tobago': 'tt',
  'United States': 'us', Uruguay: 'uy', Venezuela: 've', Australia: 'au', Fiji: 'fj',
  Kiribati: 'ki', 'Marshall Islands': 'mh', Micronesia: 'fm', Nauru: 'nr', 'New Zealand': 'nz',
  Palau: 'pw', 'Papua New Guinea': 'pg', Samoa: 'ws', 'Solomon Islands': 'sb', Tonga: 'to',
  Tuvalu: 'tv', Vanuatu: 'vu',
}

const norm = (s: unknown) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/[^a-z]/g, '')

const BY_WORD = new Map<string, string>()
for (const c of COUNTRIES) {
  BY_WORD.set(norm(c.name), c.name)
  BY_WORD.set(norm(c.demonym), c.name)
}

export type Flag = { code: string; url: string; country: string }

/** Flag for a nationality word ("Kenyan") or a country name ("Kenya"); null when not recognised. */
export function flagFor(value: unknown): Flag | null {
  const country = BY_WORD.get(norm(value))
  const code = country ? ISO[country] : undefined
  if (!country || !code) return null
  return { code, country, url: `https://flagcdn.com/w40/${code}.png` }
}

export const FLAG_COUNTRIES = Object.keys(ISO)
