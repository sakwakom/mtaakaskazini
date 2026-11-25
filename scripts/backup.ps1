<#
 backup.ps1: timestamped database backup written to TWO places, verified, never overwriting.
   powershell -File scripts\backup.ps1 [-Tag before-migration] [-Second "D:\KaskaziniBackups"] [-Keep 14]
 The second place comes from -Second or the user variable KI_BACKUP_SECOND (another drive, a USB disk,
 or a OneDrive / Dropbox folder). The database URL is read from .env and is never printed.
 Checks: pg_restore can list the file, both copies have the same SHA256, and the new dump is not
 suddenly much smaller or has fewer tables than the previous one (that usually means data was lost).
 Files tagged *before* are never deleted by the retention rule.
#>
param(
  [string]$Tag = 'manual',
  [string]$Second = $env:KI_BACKUP_SECOND,
  [int]$Keep = 14
)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
$bin = 'C:\Program Files\PostgreSQL\17\bin'
$pgDump = Join-Path $bin 'pg_dump.exe'
$pgRestore = Join-Path $bin 'pg_restore.exe'
foreach ($x in $pgDump, $pgRestore) { if (-not (Test-Path $x)) { throw "Missing $x" } }
if (-not $Second) { throw 'No second location. Use -Second "D:\KaskaziniBackups" or set KI_BACKUP_SECOND (a different disk or a cloud folder).' }
if (-not (Test-Path '.env')) { throw '.env not found' }

# read the URL without printing it
$uri = $null
foreach ($line in [IO.File]::ReadAllLines((Resolve-Path '.env').Path)) {
  if ($line -match '^\s*(?:export\s+)?(DATABASE_URI|DATABASE_URL|POSTGRES_URL)\s*=\s*(.+?)\s*$') {
    $v = $Matches[2].Trim('"', "'")
    if ($v -match '^postgres(ql)?://') { $uri = $v; break }
  }
}
if (-not $uri) { throw 'No postgres URL found in .env (looked for DATABASE_URI, DATABASE_URL, POSTGRES_URL).' }

New-Item -ItemType Directory -Force -Path 'backups', $Second | Out-Null
$first = (Resolve-Path 'backups').Path
$second = (Resolve-Path $Second).Path
if ($first -eq $second) { throw 'The second location must be a different folder from backups\.' }
$safeTag = ($Tag -replace '[^A-Za-z0-9\-]', '')
$name = 'kaskazini_{0}_{1}.dump' -f (Get-Date -Format 'yyyyMMdd_HHmmss'), $safeTag
$file = Join-Path $first $name

$previous = Get-ChildItem $first -Filter 'kaskazini_*.dump' | Sort-Object LastWriteTime -Descending | Select-Object -First 1
$prevMeta = $null
if ($previous -and (Test-Path ($previous.FullName + '.json'))) { $prevMeta = Get-Content ($previous.FullName + '.json') -Raw | ConvertFrom-Json }

& $pgDump $uri --schema=public -F c -f $file
if ($LASTEXITCODE -ne 0) { if (Test-Path $file) { Remove-Item $file }; throw "pg_dump failed (exit $LASTEXITCODE)" }
$list = & $pgRestore --list $file
if ($LASTEXITCODE -ne 0) { throw 'pg_restore cannot read the new dump: do not trust it' }
$tables = @($list | Select-String 'TABLE DATA').Count
$bytes = (Get-Item $file).Length
$hash = (Get-FileHash $file -Algorithm SHA256).Hash

Copy-Item $file (Join-Path $second $name)
$hash2 = (Get-FileHash (Join-Path $second $name) -Algorithm SHA256).Hash
if ($hash -ne $hash2) { throw 'The second copy does not match the first (disk problem?). Back up again.' }
$meta = [pscustomobject]@{ name = $name; bytes = $bytes; tables = $tables; sha256 = $hash; taken = (Get-Date -Format 's') }
$meta | ConvertTo-Json | Set-Content -Path ($file + '.json') -Encoding UTF8
Copy-Item ($file + '.json') (Join-Path $second ($name + '.json'))

# shrink alarm
$alarm = $false
if ($prevMeta) {
  if ($tables -lt [int]$prevMeta.tables) { Write-Warning "Fewer tables than the last backup ($tables vs $($prevMeta.tables)): something may have been dropped."; $alarm = $true }
  if ($bytes -lt 0.8 * [double]$prevMeta.bytes) { Write-Warning "Backup is more than 20% smaller than the last one ($bytes vs $($prevMeta.bytes) bytes): check before you trust it."; $alarm = $true }
}

# retention (never touches files tagged *before*)
foreach ($dir in $first, $second) {
  Get-ChildItem $dir -Filter 'kaskazini_*.dump' | Where-Object { $_.Name -notmatch 'before' } |
    Sort-Object LastWriteTime -Descending | Select-Object -Skip $Keep |
    ForEach-Object { Remove-Item $_.FullName; Remove-Item ($_.FullName + '.json') -ErrorAction SilentlyContinue }
}
Write-Host ("Backed up {0} MB, {1} tables, verified in 2 places:" -f [math]::Round($bytes / 1MB, 2), $tables)
Write-Host "  $first"
Write-Host "  $second"
if ($alarm) { exit 2 }
