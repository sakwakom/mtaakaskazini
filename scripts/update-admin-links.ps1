# update-admin-links.ps1
$Root = ".\src"
$changeCount = 0

Write-Host "Scanning for '/admin' links to update..." -ForegroundColor Cyan

# Find all frontend code files
$files = Get-ChildItem -Path $Root -Recurse -Include *.ts, *.tsx, *.js, *.jsx -File

foreach ($file in $files) {
    # Skip the Payload internal app folder
    if ($file.FullName -match "\(payload\)") { continue }

    # Use -LiteralPath to avoid breaking on folders like [slug] or [id]
    $content = Get-Content -LiteralPath $file.FullName -Raw
    $originalContent = $content

    # Regex explanation: 
    # Look for '/admin' but ONLY if it is surrounded by quotes or slashes (e.g. '/admin' or "/admin/collections").
    # This naturally skips '/admin-dashboard' because the character after 'admin' is a hyphen '-', not a quote or slash.
    $content = $content -replace "(?<=['""``])\/admin(?=['""``\/])", "/Kaskazini"

    # Check if the file actually changed
    if ($content -ne $originalContent) {
        # Save back using -LiteralPath
        Set-Content -LiteralPath $file.FullName -Value $content -NoNewline
        Write-Host "Updated: $($file.FullName)" -ForegroundColor Green
        $changeCount++
    }
}

if ($changeCount -eq 0) {
    Write-Host "`nNo files needed updating." -ForegroundColor Yellow
} else {
    Write-Host "`nSUCCESS: Updated $changeCount files to use /Kaskazini." -ForegroundColor Magenta
}