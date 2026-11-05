/**
 * abbrev.ts
 * Short competition names for chart headers and labels. A competition's own "Short name" wins;
 * otherwise the standard initials are applied: KPL, NSL, WPL, WNSL, Div 1/2/3, AFCON, CAF CL,
 * CAF CC, WC, "Qual." for qualifiers, zones as East/West, and the FKF prefix dropped. No imports.
 */
const RULES: [RegExp, string][] = [
  [/^FKF\s+/i, ''],
  [/\bWomen['\u2019]?s? National Super League\b/i, 'WNSL'],
  [/\bWomen['\u2019]?s? Premier League\b/i, 'WPL'],
  [/\bKenya Premier League\b/i, 'KPL'],
  [/\bNational Super League\b/i, 'NSL'],
  [/\bNational Division (\d)\b/i, 'Div $1'],
  [/\bDivision (?:One|1)\b/i, 'Div 1'],
  [/\bDivision (?:Two|2)\b/i, 'Div 2'],
  [/\bDivision (?:Three|3)\b/i, 'Div 3'],
  [/\bEastern Zone\b/i, 'East'],
  [/\bWestern Zone\b/i, 'West'],
  [/\bNorthern Zone\b/i, 'North'],
  [/\bSouthern Zone\b/i, 'South'],
  [/\bAfrica Cup of Nations\b/i, 'AFCON'],
  [/\bCAF Champions League\b/i, 'CAF CL'],
  [/\bCAF Confederation Cup\b/i, 'CAF CC'],
  [/\bUEFA Champions League\b/i, 'UCL'],
  [/\bWorld Cup\b/i, 'WC'],
  [/\bQualifiers?\b/i, 'Qual.'],
  [/\s*[\u2013\u2014-]\s*/g, ' \u00B7 '],
]

export function shortComp(name: unknown, short?: unknown): string {
  const own = String(short ?? '').trim()
  if (own) return own
  let t = String(name ?? '').trim()
  for (const [rx, to] of RULES) t = t.replace(rx, to)
  return t.replace(/\s+/g, ' ').trim()
}
