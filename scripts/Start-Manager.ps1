$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root
$Node = Get-Command node -ErrorAction SilentlyContinue
if (-not $Node) {
  Write-Host 'Node.js 20+ nebyl nalezen. Nainstaluj jej z https://nodejs.org/' -ForegroundColor Red
  exit 1
}
$Version = (& node -p "Number(process.versions.node.split('.')[0])")
if ([int]$Version -lt 20) {
  Write-Host 'Je potřeba Node.js 20 nebo novější.' -ForegroundColor Red
  exit 1
}
Write-Host ''
Write-Host 'Samsung TV Custom App Manager' -ForegroundColor White
Write-Host 'Otevírám http://127.0.0.1:4177' -ForegroundColor Cyan
Write-Host 'Server zastavíš klávesami Ctrl+C.' -ForegroundColor DarkGray
Write-Host ''
& node (Join-Path $Root 'server/server.js')
