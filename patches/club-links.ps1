# club-links.ps1 - links team crests and names to the club page (/sports/teams/[id]).
# Run:  powershell -ExecutionPolicy Bypass -File .\patches\club-links.ps1
# Edits 5 files (13 small edits). NOTHING is written unless every anchor matches exactly once in every file.
#   competitionData.ts   loadCompetition() also returns teamLinks (team name -> /sports/teams/id)
#   CompetitionView.tsx  passes teamLinks to the standings as links
#   StandingsTabs.tsx    crest links to the club; the name button still expands results; "Club page" link in the panel
#   match/[id]/page.tsx  crests and team names link to the club
#   sports/teams/page.tsx team names in the county table are underlined like the other links on that page
# Backups go to patches\backups\ (not into src).
& {
  Set-StrictMode -Version Latest
  $ErrorActionPreference = 'Stop'
  Set-Location C:\Projects\mtaakaskazini
  $root = (Get-Location).Path
  $strict = [System.Text.UTF8Encoding]::new($false, $true)
  $plain = [System.Text.UTF8Encoding]::new($false)
  function Get-Lf([string]$s) { return ($s -replace "`r`n", "`n") }

  $edits = New-Object System.Collections.ArrayList
  $o0 = @'
  const logos: Record<string, string> = {}
  for (const t of teams.docs as any[])
    if (t.logo?.url) {
      logos[
        String(t.displayName || t.name)
          .trim()
          .toLowerCase()
      ] = t.logo.url
    }
'@
  $n0 = @'
  const logos: Record<string, string> = {}
  const teamLinks: Record<string, string> = {}
  for (const t of teams.docs as any[]) {
    const key = String(t.displayName || t.name)
      .trim()
      .toLowerCase()
    teamLinks[key] = `/sports/teams/${t.id}`
    if (t.logo?.url) logos[key] = t.logo.url
  }
'@
  [void]$edits.Add(@{ File = 'src\lib\competitionData.ts'; Old = $o0; New = $n0 })

  $o1 = @'
    logos,
    precomputed: {
'@
  $n1 = @'
    logos,
    teamLinks,
    precomputed: {
'@
  [void]$edits.Add(@{ File = 'src\lib\competitionData.ts'; Old = $o1; New = $n1 })

  $o2 = @'
          statuses={extras.statuses}
          logos={data.logos ?? {}}
'@
  $n2 = @'
          statuses={extras.statuses}
          logos={data.logos ?? {}}
          links={data.teamLinks ?? {}}
'@
  [void]$edits.Add(@{ File = 'src\components\CompetitionView.tsx'; Old = $o2; New = $n2 })

  $o3 = @'
import { useState, Fragment } from 'react'
'@
  $n3 = @'
import { useState, Fragment } from 'react'
import Link from 'next/link'
'@
  [void]$edits.Add(@{ File = 'src\components\StandingsTabs.tsx'; Old = $o3; New = $n3 })

  $o4 = @'
  statuses = {},
}: {
'@
  $n4 = @'
  statuses = {},
  links = {},
}: {
'@
  [void]$edits.Add(@{ File = 'src\components\StandingsTabs.tsx'; Old = $o4; New = $n4 })

  $o5 = @'
  statuses?: Record<string, StatusInfo>
}) {
'@
  $n5 = @'
  statuses?: Record<string, StatusInfo>
  links?: Record<string, string>
}) {
'@
  [void]$edits.Add(@{ File = 'src\components\StandingsTabs.tsx'; Old = $o5; New = $n5 })

  $o6 = @'
          <button
            type="button"
            onClick={() => setOpen(null)}
            className="font-mono text-[11px] uppercase tracking-widest text-accent hover:underline"
          >
            Close
          </button>
'@
  $n6 = @'
          <div className="flex items-center gap-4">
            {links[teamName.trim().toLowerCase()] && (
              <Link
                href={links[teamName.trim().toLowerCase()]}
                className="font-mono text-[11px] uppercase tracking-widest text-accent hover:underline"
              >
                Club page
              </Link>
            )}
            <button
              type="button"
              onClick={() => setOpen(null)}
              className="font-mono text-[11px] uppercase tracking-widest text-accent hover:underline"
            >
              Close
            </button>
          </div>
'@
  [void]$edits.Add(@{ File = 'src\components\StandingsTabs.tsx'; Old = $o6; New = $n6 })

  $o7 = @'
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => setOpen(isOpen ? null : r.team)}
                          className="flex items-center gap-2 text-left hover:text-accent transition-colors"
                        >
                          <Logo team={r.team} />
                          {r.team}
                          {sub === 'league' && <StatusBadge s={statuses[r.team.trim().toLowerCase()]} />}
                        </button>
'@
  $n7 = @'
                        <div className="flex items-center gap-2">
                          {links[r.team.trim().toLowerCase()] ? (
                            <Link
                              href={links[r.team.trim().toLowerCase()]}
                              aria-label={`${r.team} club page`}
                              title="Club page"
                              className="-m-1 shrink-0 p-1"
                            >
                              <Logo team={r.team} />
                            </Link>
                          ) : (
                            <Logo team={r.team} />
                          )}
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            onClick={() => setOpen(isOpen ? null : r.team)}
                            className="flex items-center gap-2 text-left hover:text-accent transition-colors"
                          >
                            {r.team}
                            {sub === 'league' && <StatusBadge s={statuses[r.team.trim().toLowerCase()]} />}
                          </button>
                        </div>
'@
  [void]$edits.Add(@{ File = 'src\components\StandingsTabs.tsx'; Old = $o7; New = $n7 })

  $o8 = @'
  const Crest = ({ t, size = 80 }: { t: any; size?: number }) => {
    const u = logoOf(t)
    return u ? (
      <img src={u} alt="" style={{ width: size, height: size }} className="object-contain" />
    ) : (
      <span style={{ width: size, height: size }} aria-hidden="true" />
    )
  }
'@
  $n8 = @'
  const Crest = ({ t, size = 80 }: { t: any; size?: number }) => {
    const u = logoOf(t)
    const img = u ? (
      <img src={u} alt="" style={{ width: size, height: size }} className="object-contain" />
    ) : (
      <span style={{ width: size, height: size }} aria-hidden="true" />
    )
    const tid = idOf(t)
    return tid ? (
      <Link
        href={`/sports/teams/${tid}`}
        aria-label={`${nameOf(t) || 'Team'} club page`}
        title={`${nameOf(t) || 'Team'} club page`}
      >
        {img}
      </Link>
    ) : (
      img
    )
  }

  const TeamLink = ({ t, children }: { t: any; children: React.ReactNode }) => {
    const tid = idOf(t)
    return tid ? (
      <Link href={`/sports/teams/${tid}`} className="transition-colors hover:text-[#83c68e]">
        {children}
      </Link>
    ) : (
      <>{children}</>
    )
  }
'@
  [void]$edits.Add(@{ File = 'src\app\(frontend)\match\[id]\page.tsx'; Old = $o8; New = $n8 })

  $o9 = @'
<p className="type-title text-white leading-tight">{homeName}</p>
'@
  $n9 = @'
<p className="type-title text-white leading-tight">
            <TeamLink t={m.homeTeam}>{homeName}</TeamLink>
          </p>
'@
  [void]$edits.Add(@{ File = 'src\app\(frontend)\match\[id]\page.tsx'; Old = $o9; New = $n9 })

  $o10 = @'
<p className="type-title text-white leading-tight">{awayName}</p>
'@
  $n10 = @'
<p className="type-title text-white leading-tight">
            <TeamLink t={m.awayTeam}>{awayName}</TeamLink>
          </p>
'@
  [void]$edits.Add(@{ File = 'src\app\(frontend)\match\[id]\page.tsx'; Old = $o10; New = $n10 })

  $o11 = @'
<h3 className="type-title text-white">{s === 'home' ? homeName : awayName}</h3>
'@
  $n11 = @'
<h3 className="type-title text-white">
              <TeamLink t={s === 'home' ? m.homeTeam : m.awayTeam}>{s === 'home' ? homeName : awayName}</TeamLink>
            </h3>
'@
  [void]$edits.Add(@{ File = 'src\app\(frontend)\match\[id]\page.tsx'; Old = $o11; New = $n11 })

  $o12 = @'
className="hover:text-accent hover:underline">{t.name}</Link>
'@
  $n12 = @'
className="underline hover:text-accent">{t.name}</Link>
'@
  [void]$edits.Add(@{ File = 'src\app\(frontend)\sports\teams\page.tsx'; Old = $o12; New = $n12 })


  # ---- 1. check everything in memory first ----
  $problems = @()
  $work = [ordered]@{}
  $files = @($edits | ForEach-Object { $_.File } | Select-Object -Unique)
  foreach ($rel in $files) {
    $full = Join-Path $root $rel
    if (-not (Test-Path -LiteralPath $full)) { $problems += "missing: $rel"; continue }
    try { $raw = $strict.GetString([IO.File]::ReadAllBytes($full)) } catch { $problems += "not valid UTF-8, refusing to touch: $rel"; continue }
    $nl = if ($raw.Contains("`r`n")) { "`r`n" } else { "`n" }
    $work[$rel] = @{ Full = $full; Original = $raw; Text = $raw; Nl = $nl }
  }
  if ($problems.Count -eq 0) {
    $k = 0
    foreach ($e in $edits) {
      $k++
      $w = $work[$e.File]
      $old = (Get-Lf $e.Old).Replace("`n", $w.Nl)
      $new = (Get-Lf $e.New).Replace("`n", $w.Nl)
      $hits = ([regex]::Matches($w.Text, [regex]::Escape($old))).Count
      if ($w.Text.Contains($new) -and $hits -eq 0) { $problems += "edit $k already applied in $($e.File)"; continue }
      if ($hits -ne 1) { $problems += "edit $k found $hits times (need exactly 1) in $($e.File)"; continue }
      $w.Text = $w.Text.Replace($old, $new)
    }
  }
  if ($problems.Count -gt 0) {
    $problems | ForEach-Object { Write-Host "STOP: $_" -ForegroundColor Red }
    Write-Host 'Nothing was written.' -ForegroundColor Red
    return
  }
  foreach ($rel in $work.Keys) {
    $t = $work[$rel].Text; $o = $work[$rel].Original
    if ($t -ceq $o -or $t.Length -lt ($o.Length - 100)) { Write-Host "STOP: $rel is unchanged or shrank unexpectedly. Nothing was written." -ForegroundColor Red; return }
  }

  # ---- 2. backups, then write ----
  $bk = Join-Path $root 'patches\backups'
  [void][IO.Directory]::CreateDirectory($bk)
  $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
  foreach ($rel in $work.Keys) {
    $w = $work[$rel]
    $leaf = ($rel -replace '[\\/\[\]\(\)]', '_')
    [IO.File]::WriteAllText((Join-Path $bk ("$leaf.$stamp.bak")), $w.Original, $plain)
    [IO.File]::WriteAllText($w.Full, $w.Text, $plain)
    Write-Host "edited $rel" -ForegroundColor Green
  }
  Write-Host ''
  Write-Host 'Done. Backups are in patches\backups. Now, one at a time:  npx tsc --noEmit   then   npm run dev' -ForegroundColor Cyan
  Write-Host 'Check: a livescores standings table (crest opens the club, name still expands), a match page (crests and names).' -ForegroundColor Cyan
}
