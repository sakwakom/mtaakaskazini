<#
  Kaskazini Intel — UI request dump (READ-ONLY).

  Prints every file I asked for across the 8 UI requests, with line numbers,
  grouped by section. Run once in the VSCode terminal, then paste each
  section's output back into chat.

  Usage (PowerShell):
      .\get-files.ps1
  Or, to also save a transcript (recommended — output is long):
      .\get-files.ps1 *> ki_dump.txt
      notepad ki_dump.txt

  Honors PROJECT_NOTES rules:
    - Read-only; never writes to repo files.
    - -LiteralPath / [IO.File] everywhere so (frontend), [id], [slug] paths
      are NOT wildcard-expanded by Select-String / Get-ChildItem.
    - UTF-8 BOM-aware read via [IO.File]::ReadAllBytes + $u8 (no BOM on write).
    - No secrets (DATABASE_URI, CRON_SECRET) read or printed.
    - No helper named after aliases (Rd/Sc/Gc/Ls/Rm); no $p/$P case pairs.

  If a file is missing, the section prints NOT FOUND; tell me which ones.
  If a candidate filename is wrong (e.g. MatchTimeline lives elsewhere),
  the SCAN blocks will reveal the real path.
#>

$ErrorActionPreference = 'Stop'
$u8 = [Text.UTF8Encoding]::new($false)

# Project root. Edit if you cloned somewhere else.
$root = 'C:\Projects\mtaakaskazini'
Set-Location -LiteralPath $root

Write-Output ""
Write-Output "Project root: $root"
Write-Output "Run time:     $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"

# ---------------- helpers ----------------

function Get-FileLines {
    param([string]$Path)
    # BOM-aware UTF-8 read. Select-String would wildcard-expand [id]/[slug]
    # in paths, so we read bytes directly and decode ourselves.
    $bytes = [IO.File]::ReadAllBytes($Path)
    if ($bytes.Length -eq 0) { return @() }
    $offset = 0
    if ($bytes.Length -ge 3 -and $bytes[0] -eq 0xEF -and $bytes[1] -eq 0xBB -and $bytes[2] -eq 0xBF) {
        $offset = 3
    }
    $text = $u8.GetString($bytes, $offset, $bytes.Length - $offset)
    $text = $text -replace "`r`n", "`n"
    $text = $text -replace "`r", "`n"
    return $text -split "`n"
}

function Show-File {
    param([string]$Rel)
    $full = Join-Path $root $Rel
    Write-Output ""
    Write-Output "### FILE: $Rel"
    if (-not (Test-Path -LiteralPath $full)) {
        Write-Output "NOT FOUND"
        return
    }
    $lines = Get-FileLines -Path $full
    $i = 1
    foreach ($line in $lines) {
        Write-Output ("{0,5}: {1}" -f $i, $line)
        $i++
    }
}

function Show-Grep {
    param([string]$Rel, [string]$Pattern)
    $full = Join-Path $root $Rel
    Write-Output ""
    Write-Output "### GREP $Rel  /$Pattern/"
    if (-not (Test-Path -LiteralPath $full)) {
        Write-Output "NOT FOUND"
        return
    }
    $lines = Get-FileLines -Path $full
    $i = 1
    $found = $false
    foreach ($line in $lines) {
        if ($line -match $Pattern) {
            Write-Output ("{0}: {1}" -f $i, $line.Trim())
            $found = $true
        }
        $i++
    }
    if (-not $found) { Write-Output "NO MATCHES" }
}

function Show-DirScan {
    param([string]$Dir, [string]$Pattern, [string]$FileExt = '*.tsx')
    $full = Join-Path $root $Dir
    Write-Output ""
    Write-Output "### SCAN $Dir  /$Pattern/  ($FileExt)"
    if (-not (Test-Path -LiteralPath $full)) {
        Write-Output "DIR NOT FOUND"
        return
    }
    $files = [IO.Directory]::GetFiles($full, $FileExt, 'AllDirectories')
    foreach ($f in $files) {
        $rel = $f.Substring($root.Length + 1)
        $lines = Get-FileLines -Path $f
        $i = 1
        $hits = @()
        foreach ($line in $lines) {
            if ($line -match $Pattern) {
                $hits += ("{0}: {1}" -f $i, $line.Trim())
            }
            $i++
        }
        if ($hits.Count -gt 0) {
            Write-Output "FILE: $rel"
            foreach ($h in $hits) { Write-Output "  $h" }
        }
    }
}

function Show-DirList {
    param([string]$Dir, [string]$FileExt = '*.tsx')
    $full = Join-Path $root $Dir
    Write-Output ""
    Write-Output "### DIR $Dir  ($FileExt, recursive)"
    if (-not (Test-Path -LiteralPath $full)) {
        Write-Output "DIR NOT FOUND"
        return
    }
    $files = [IO.Directory]::GetFiles($full, $FileExt, 'AllDirectories')
    if ($files.Count -eq 0) {
        Write-Output "(empty)"
        return
    }
    foreach ($f in $files) {
        Write-Output ($f.Substring($root.Length + 1))
    }
}

function Show-Section {
    param([string]$Title)
    Write-Output ""
    Write-Output ("=" * 78)
    Write-Output ("=== $Title")
    Write-Output ("=" * 78)
}

# ---------------- 1. SCATTER: club logo marker ----------------
Show-Section "1. SCATTER: club logo marker (team stats)"
Show-File -Rel "src\components\Scatter.tsx"
Show-DirScan -Dir "src\components" -Pattern '\bScatter\b'
Show-Grep -Rel "src\collections\Teams.ts" -Pattern "logo|crest|image|upload"

# ---------------- 2. LIVESCORES: whole result row opens /match/[id] ----------------
Show-Section "2. LIVESCORES: whole result row opens /match/[id]"
Show-DirScan -Dir "src" -Pattern 'Livescores|livescores'
Show-File -Rel "src\components\Livescores.tsx"

# ---------------- 3+4. EVENT ICONS: ball / in-out / cards / boot legend ----------------
Show-Section "3+4. EVENT ICONS: ball (goal), in/out (subs), card symbols, boot legend"
Show-File -Rel "src\components\AssistIcon.tsx"
Show-Grep -Rel "src\lib\matchLists.ts" -Pattern "EVENTS_FOR_SPORT"
Show-Grep -Rel "src\collections\Matches.ts" -Pattern "events|cardColor|subIn|subOut|playerRef"
Show-File -Rel "src\components\MatchTimeline.tsx"
Show-DirScan -Dir "src\components" -Pattern '\bevents\b|timeline'

# ---------------- 5. MISSED PENALTIES chart after 'Penalties won' ----------------
Show-Section "5. MISSED PENALTIES chart after 'Penalties won'"
Show-Grep -Rel "src\lib\teamStats.ts" -Pattern "penaltyMissers|penaltiesWon"
Show-File -Rel "src\lib\teamStats.ts"

# ---------------- 6. RED-CARD CHART hover: player + shirt number ----------------
Show-Section "6. RED-CARD CHART hover: player + shirt number"
Show-Grep -Rel "src\lib\teamStats.ts" -Pattern "redCards|cards|shirtNumber|squadNumber"
Show-Grep -Rel "src\collections\Matches.ts" -Pattern "events|shirtNumber|number|lineup"
Show-Grep -Rel "src\collections\Players.ts" -Pattern "shirtNumber|squadNumber|number"

# ---------------- 7. RUGBY TABLE TF and B columns ----------------
Show-Section "7. RUGBY TABLE TF and B columns (styling check)"
Show-File -Rel "src\components\StandingsTabs.tsx"
Show-DirList -Dir "src\app\(frontend)\sports\rugby"
Show-DirScan -Dir "src" -Pattern 'rugby|standings|triesFor|bonusPoints?|\bTF\b'
Write-Output ""
Write-Output "NOTE: Tell me what TF and B stand for (Try For / Bonus / Bye?)."
Write-Output "      Once you point me at the rugby table file I will print it in full."

# ---------------- 8. PARKING + STREAMING on /match/[id] ----------------
Show-Section "8. PARKING + STREAMING on /match/[id]"
Show-File -Rel "src\app\(frontend)\match\[id]\page.tsx"
Show-Grep -Rel "src\collections\Matches.ts" -Pattern "parking|streaming|broadcast"

Write-Output ""
Write-Output ("=" * 78)
Write-Output "DONE."
Write-Output "Paste each section back into chat (one per message if long)."
Write-Output "Tip: rerun as  .\get-files.ps1 *> ki_dump.txt  to save the transcript."
Write-Output ("=" * 78)
