# jobs-num-fix.ps1 - fixes the one type error in src\app\(frontend)\jobs\analysis\page.tsx
# Run:  powershell -ExecutionPolicy Bypass -File .\patches\jobs-num-fix.ps1
# Changes ONE line: a job with no pay now has no "pay" key instead of pay: null.
# FacetTable already reads r.num[key] ?? 0 and checks typeof number before sorting, so behaviour is unchanged.
# Writes nothing unless the line is found exactly once. Backup: page.tsx.bak-num
& {
  Set-StrictMode -Version Latest
  $ErrorActionPreference = 'Stop'
  Set-Location C:\Projects\mtaakaskazini
  $path = Join-Path (Get-Location).Path 'src\app\(frontend)\jobs\analysis\page.tsx'
  if (-not (Test-Path -LiteralPath $path)) { Write-Host 'STOP: page.tsx not found' -ForegroundColor Red; return }
  $text = [IO.File]::ReadAllText($path)
  $old = '    num: { pay: x.cur === cur && x.hi !== null ? Math.round(x.hi) : null },'
  $new = '    num: x.cur === cur && x.hi !== null ? { pay: Math.round(x.hi) } : ({} as Record<string, number>),'
  if ($text.Contains($new)) { Write-Host 'Already fixed: nothing to do.' -ForegroundColor Yellow; return }
  $n = ([regex]::Matches($text, [regex]::Escape($old))).Count
  if ($n -ne 1) { Write-Host "STOP: line found $n times (need exactly 1). Nothing written." -ForegroundColor Red; return }
  $patched = $text.Replace($old, $new)
  if ($patched.Length -le $text.Length) { throw 'patched file is not longer: refusing to write' }
  Copy-Item -LiteralPath $path -Destination ($path + '.bak-num') -Force
  [IO.File]::WriteAllText($path, $patched, [System.Text.UTF8Encoding]::new($false))
  Write-Host 'Fixed jobs/analysis/page.tsx (backup: page.tsx.bak-num).' -ForegroundColor Green
  Write-Host 'Next, one at a time:  npx tsc --noEmit   then   powershell -ExecutionPolicy Bypass -File .\scripts\migrate-safe.ps1' -ForegroundColor Cyan
}
