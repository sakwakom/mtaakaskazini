$u8 = [Text.UTF8Encoding]::new($false)
function Rd($p) { [IO.File]::ReadAllText((Resolve-Path -LiteralPath $p).Path, $u8) }
function Wr($p, $t) { [IO.File]::WriteAllText((Resolve-Path -LiteralPath $p).Path, $t, $u8) }
function Edit($path, $pairs) {
  if (-not (Test-Path -LiteralPath $path)) { "$path : not found, tell me"; return }
  $pairs = @($pairs); if ($pairs[0] -is [string]) { $pairs = @(,$pairs) }
  $t = Rd $path
  foreach ($p in $pairs) { $s = $p[0].Substring(0, [Math]::Min(45, $p[0].Length)); if ($t.Contains($p[0])) { $t = $t.Replace($p[0], $p[1]); "  ok: $s" } else { "  NOT FOUND: $s" } }
  Wr $path $t; "$path : done"
}
function Swp($path, $pattern, $text, $label) { $t = Rd $path; $r = [regex]$pattern; if (-not $r.IsMatch($t)) { "  NOT FOUND: $label"; return }; $ev = [Text.RegularExpressions.MatchEvaluator]{ param($m) $text }; Wr $path ($r.Replace($t, $ev, 1)); "  ok: $label" }
function Ins($path, $pattern, $text, $label) { $t = Rd $path; $r = [regex]$pattern; if (-not $r.IsMatch($t)) { "  NOT FOUND: $label"; return }; $ev = [Text.RegularExpressions.MatchEvaluator]{ param($m) $text + $m.Value }; Wr $path ($r.Replace($t, $ev, 1)); "  ok: $label" }

# Match round: fixed list (API matches exempt)
Swp "src/collections/Matches.ts" "name: 'round',\s*type: 'text'," "name: 'round',`n              type: 'select',`n              options: ROUND_OPTIONS," "round field"
Edit "src/collections/Matches.ts" @(
  @("import { promoFields } from '../lib/promoFields'", "import { promoFields } from '../lib/promoFields'`nimport { ROUND_OPTIONS, ROUND_VALUES } from '../lib/fixedLists'"),
  @("if (String(v ?? '').trim()) return true", "if (String(v ?? '').trim())`n    return siblingData?.apiFixtureId || req?.context?.skipStadiumCheck || ROUND_VALUES.includes(String(v)) ? true : 'Pick the round or gameweek from the list.'")
)

# Competition season: fixed list
Swp "src/collections/Competitions.ts" "name: 'season',\s*type: 'text'," "name: 'season',`n      type: 'select',`n      options: SEASON_OPTIONS," "season field"
Edit "src/collections/Competitions.ts" @(,@("import { FORMATS } from '../lib/lineupFormats'", "import { FORMATS } from '../lib/lineupFormats'`nimport { SEASON_OPTIONS } from '../lib/fixedLists'"))

# Team country: dropdown
Swp "src/collections/Teams.ts" "name: 'country',\s*type: 'text',\s*admin: \{ description: `"[^`"]*`" \}," "name: 'country',`n      type: 'select',`n      options: COUNTRY_OPTIONS,`n      hooks: { beforeValidate: [({ value }: { value?: unknown }) => (value ? (matchCountry(value) ?? value) : value)] },`n      admin: { description: 'Pick the country. Choose Kenya to pick the team\u2019s county from the list.' }," "team country"
Edit "src/collections/Teams.ts" @(,@("import { FORMATS } from '../lib/lineupFormats'", "import { FORMATS } from '../lib/lineupFormats'`nimport { COUNTRY_OPTIONS, matchCountry } from '../lib/countries'"))

# Squad players: injuries list on the player profile
$inj = @'
    {
      name: 'injuries',
      type: 'array',
      label: 'Injuries (as reported by the club)',
      labels: { singular: 'Injury', plural: 'Injuries' },
      admin: { description: 'Injuries the club has reported for this player. Only one can be open (no return date) at a time. This is club-reported data, so it is not complete.' },
      validate: ((rows: any) => (Array.isArray(rows) && rows.filter((r: any) => !r?.returnedOn).length > 1 ? 'Only one injury can be open (no return date) at a time. Add the return date to the earlier one.' : true)) as any,
      fields: [
        { name: 'type', type: 'relationship', relationTo: 'injury-types', required: true, label: 'Type of injury', admin: { description: 'Pick from the list, or use the + button to add a new type. It joins the list for everyone.' } },
        {
          type: 'row',
          fields: [
            { name: 'reportedOn', type: 'date', required: true, label: 'Date reported', admin: { date: { pickerAppearance: 'dayOnly' } }, validate: ((v: unknown) => (!v || Date.parse(String(v)) <= Date.now() + 86400000 ? true : 'The report date cannot be in the future.')) as any },
            { name: 'returnedOn', type: 'date', label: 'Date of return (empty while out)', admin: { date: { pickerAppearance: 'dayOnly' } }, validate: ((v: unknown, { siblingData }: any) => (!v || !siblingData?.reportedOn || String(v).slice(0, 10) >= String(siblingData.reportedOn).slice(0, 10) ? true : 'The return date cannot be before the date reported.')) as any },
          ],
        },
        { name: 'note', type: 'text', label: 'Note (optional)' },
      ],
    },

'@
Ins "src/collections/SquadPlayers.ts" "(?m)^[ \t]*\{\s*\r?\n\s*name: 'apiPlayerId'," $inj "squad injuries"

# Register the injury types collection
Edit "src/payload.config.ts" @(
  @("import { TicketClicks } from './collections/TicketClicks'", "import { TicketClicks } from './collections/TicketClicks'`nimport { InjuryTypes } from './collections/InjuryTypes'"),
  @("    TicketClicks,", "    TicketClicks,`n    InjuryTypes,")
)

# Analyst menu: Injuries
Edit "src/lib/analystMenu.ts" @(,@("(view ?? 'usage')", "(view ?? (p === '/sports/injuries' ? 'current' : 'usage'))"))
[IO.File]::AppendAllText((Resolve-Path "src/lib/analystMenu.ts").Path, "`nANALYST.push({`n  key: 'injuries',`n  label: 'Injuries',`n  href: '/sports/injuries',`n  match: ['/sports/injuries'],`n  children: [`n    { label: 'Currently out', href: '/sports/injuries?view=current' },`n    { label: 'Duration out', href: '/sports/injuries?view=duration' },`n    { label: 'Injury types', href: '/sports/injuries?view=types' },`n  ],`n})`n", $u8); "  ok: analyst injuries group"
Edit "src/app/sitemap.ts" @(,@("'/sports/coaches',", "'/sports/coaches',`n  '/sports/injuries',"))

# Livescores: football first in the calendar popover and calendar page
Edit "src/components/MatchCalendar.tsx" @(,@('const sportQ = sport ? `&sport=${sport}` : ''''', 'const sportQ = sport ? `&sport=${sport}` : ''&sport=all'''.Replace("''", "'")))
$sortSports = "const sports = [...(sportsRes.docs as any[])].sort((a, b) => (/^football$/i.test(a.slug) ? 0 : /rugby/i.test(a.slug) ? 1 : /basket/i.test(a.slug) ? 2 : 3) - (/^football$/i.test(b.slug) ? 0 : /rugby/i.test(b.slug) ? 1 : /basket/i.test(b.slug) ? 2 : 3) || a.name.localeCompare(b.name))"
Edit "src/app/(frontend)/livescores/calendar/page.tsx" @(,@("const sports = sportsRes.docs as any[]", $sortSports))

# Players page: Nationality tab with a treemap
$nat = @'
{view === 'nationality' && (() => {
            const counts = new Map<string, number>()
            for (const p of sorted) { const n = String(p.nationality ?? '').trim() || 'Not set'; counts.set(n, (counts.get(n) ?? 0) + 1) }
            const all = [...counts.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)
            const head = all.slice(0, 20)
            const rest = all.slice(20).reduce((n, x) => n + x.value, 0)
            const items = rest ? [...head, { label: `Other (${all.length - 20} nationalities)`, value: rest }] : head
            const known = all.filter((x) => x.label !== 'Not set')
            const knownN = known.reduce((n, x) => n + x.value, 0)
            const home = matchNationality(active.country)
            const foreign = home ? known.filter((x) => x.label !== home).reduce((n, x) => n + x.value, 0) : null
            return (
              <ChartCard id="nationality" title="Players by nationality" what={`Where the ${sorted.length} players in ${active.name} come from, from the nationality on each squad record. Block size shows how many.`} how="Hover, tap or press Tab on a block to read the nationality, the count and its share. Fill in nationality on squad players to shrink the Not set block." quick={foreign !== null && knownN ? `${foreign} of ${knownN} players with a nationality (${Math.round((foreign / knownN) * 100)}%) are not ${home}.` : all[0] ? `${all[0].label} is the biggest group: ${all[0].value} players.` : undefined} kicker="Treemap">
                <Treemap items={items} name="Players by nationality" />
              </ChartCard>
            )
          })()}
          
'@
Edit "src/app/(frontend)/sports/players/page.tsx" @(
  @("['charts', 'Charts'],", "['charts', 'Charts'], ['nationality', 'Nationality'],"),
  @("import { Scatter } from '@/components/Scatter'", "import { Scatter } from '@/components/Scatter'`nimport { Treemap } from '@/components/Treemap'`nimport { matchNationality } from '@/lib/countries'")
)
Ins "src/app/(frontend)/sports/players/page.tsx" "\{view === 'top' && \(" $nat "nationality view"

npx tsc --noEmit