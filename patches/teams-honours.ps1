# teams-honours.ps1 - adds the "Trophy history" list to the Teams collection (src\collections\Teams.ts).
# Run:  powershell -ExecutionPolicy Bypass -File .\patches\teams-honours.ps1
# ONE field is added (an array: trophy, times won, seasons). It writes nothing unless both anchors match
# exactly once and the field is not already there. A backup is kept (Teams.ts.bak-honours).
# It does NOT create the migration: after it finishes, run the commands it prints, one at a time.
& {
  Set-StrictMode -Version Latest
  $ErrorActionPreference = 'Stop'
  Set-Location C:\Projects\mtaakaskazini
  $u8 = [System.Text.UTF8Encoding]::new($false)
  $path = Join-Path (Get-Location).Path 'src\collections\Teams.ts'
  if (-not (Test-Path -LiteralPath $path)) { Write-Host 'STOP: src\collections\Teams.ts not found' -ForegroundColor Red; return }
  $text = [IO.File]::ReadAllText($path)
  $nl = if ($text.Contains("`r`n")) { "`r`n" } else { "`n" }

  if ($text.Contains("name: 'honours'")) { Write-Host 'Already has the honours field: nothing to do.' -ForegroundColor Yellow; return }

  $anchorField = "    { name: 'apiTeamId', type: 'number', index: true, label: 'API-Football team ID (optional)' },"
  $anchorDoc = ' * register teams later. Public can read; staff add and edit; editors can delete.'
  $nField = ([regex]::Matches($text, [regex]::Escape($anchorField))).Count
  $nDoc = ([regex]::Matches($text, [regex]::Escape($anchorDoc))).Count
  if ($nField -ne 1 -or $nDoc -ne 1) {
    Write-Host "STOP: anchors found field=$nField doc=$nDoc (each must be exactly 1). Nothing was written." -ForegroundColor Red
    return
  }

  $lines = @(
    $anchorField,
    "    {",
    "      name: 'honours',",
    "      type: 'array',",
    "      label: 'Trophy history',",
    "      labels: { singular: 'Trophy', plural: 'Trophies' },",
    "      admin: {",
    "        description:",
    "          'Trophies the club has won, shown on its club page. One row per trophy, e.g. Premier League, times won 13, seasons 1968, 1970. Leave empty if none.',",
    "      },",
    "      fields: [",
    "        { name: 'trophy', type: 'text', required: true, label: 'Trophy' },",
    "        { name: 'titles', type: 'number', min: 1, label: 'Times won' },",
    "        { name: 'years', type: 'text', label: 'Seasons won (optional)', admin: { description: 'e.g. 2018, 2019, 2023' } },",
    "      ],",
    "    },"
  )
  $newField = $lines -join $nl
  $newDoc = $anchorDoc + ' The honours list is the club page trophy history.'

  $patched = $text.Replace($anchorField, $newField).Replace($anchorDoc, $newDoc)
  if ($patched.Length -le $text.Length + 300) { throw 'patched file is not longer than expected: refusing to write' }
  Copy-Item -LiteralPath $path -Destination ($path + '.bak-honours') -Force
  [IO.File]::WriteAllText($path, $patched, $u8)
  Write-Host 'Added the honours field to Teams.ts (backup: Teams.ts.bak-honours).' -ForegroundColor Green
  Write-Host ''
  Write-Host 'Next, one at a time (the first is read-only):' -ForegroundColor Cyan
  Write-Host '  git diff --stat'
  Write-Host '  npx tsc --noEmit'
  Write-Host '  powershell -File .\scripts\backup.ps1'
  Write-Host '  npx payload migrate:create add_team_honours'
  Write-Host 'Then open the new file in src\migrations and send me its up() SQL BEFORE you run migrate-safe.' -ForegroundColor Cyan
  Write-Host 'It must only CREATE TABLE teams_honours and its index/foreign key. Any DROP means stop.' -ForegroundColor Cyan
}
