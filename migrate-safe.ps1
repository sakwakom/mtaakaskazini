<#
 migrate-safe.ps1: the only way to apply migrations.
 Order: type-check, schema lock test, migration guard, backup to two places, status, confirm, migrate, types, type-check.
 Any failing step stops everything.
#>
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
function Step($label, [scriptblock]$run) {
  Write-Host "`n== $label" -ForegroundColor Cyan
  & $run
  if ($LASTEXITCODE -ne 0) { throw "Stopped: $label failed (exit $LASTEXITCODE)" }
}
Step 'tsc'                { npx tsc --noEmit }
Step 'schema lock'        { npx vitest run tests/int/schemaLock.int.spec.ts }
Step 'migration guard'    { node scripts/migration-guard.mjs }
Step 'backup (2 places)'  { powershell -NoProfile -ExecutionPolicy Bypass -File scripts/backup.ps1 -Tag before-migration }
Step 'migrate:status'     { npx payload migrate:status }
$answer = Read-Host "`nType MIGRATE to apply the pending migrations"
if ($answer -ne 'MIGRATE') { Write-Host 'Cancelled.'; exit 1 }
Step 'migrate'            { npx payload migrate }
Step 'generate types'     { npm run generate:types }
Step 'tsc after'          { npx tsc --noEmit }
Write-Host "`nDone. Commit now: git add -A ; git commit -m 'after migration'" -ForegroundColor Green
