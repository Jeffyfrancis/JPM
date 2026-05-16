param(
  [string]$Url = $env:VITE_SUPABASE_URL,
  [string]$Key = $env:VITE_SUPABASE_ANON_KEY,
  [string]$DbDir = (Join-Path $PSScriptRoot ".." "Database")
)

if (-not $Url -or -not $Key) {
  Write-Error "Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY env vars, or pass -Url and -Key."
  exit 1
}

if (-not (Test-Path $DbDir)) {
  Write-Error "Database folder not found: $DbDir"
  exit 1
}

$endpoint = "$Url/rest/v1/collections"
$headers = @{
  "apikey"        = $Key
  "Authorization" = "Bearer $Key"
  "Content-Type"  = "application/json"
  "Prefer"        = "resolution=merge-duplicates,return=minimal"
}

$files = Get-ChildItem -Path $DbDir -Filter "*.json"
Write-Host "Uploading $($files.Count) collections to Supabase..."

foreach ($f in $files) {
  $name = [System.IO.Path]::GetFileNameWithoutExtension($f.Name)
  $raw  = (Get-Content -Raw -Path $f.FullName).Trim()
  if (-not $raw) { $raw = '[]' }
  # Build JSON body manually so PowerShell never reshapes single-element arrays or [] -> null.
  $nameJson = $name | ConvertTo-Json
  $body = '{"name":' + $nameJson + ',"data":' + $raw + '}'
  try {
    Invoke-RestMethod -Method Post -Uri $endpoint -Headers $headers -Body $body | Out-Null
    Write-Host "  [OK] $name ($([math]::Round($f.Length / 1KB, 1)) KB)"
  } catch {
    Write-Host "  [FAIL] $name : $($_.Exception.Message)" -ForegroundColor Red
  }
}

Write-Host "Done."
