param([string]$CloudflaredPath = (Join-Path $PSScriptRoot '..\..\work\cloudflared.exe'))
$ErrorActionPreference = 'Stop'
$resolved = [System.IO.Path]::GetFullPath($CloudflaredPath)
if (-not (Test-Path -LiteralPath $resolved -PathType Leaf)) {
    Write-Host 'Tsy hita ny cloudflared.exe.' -ForegroundColor Yellow
    Write-Host 'Sintomy amin’ny rohy ofisialy Cloudflare, dia tehirizo ao amin’ny work\cloudflared.exe:'
    Write-Host 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe'
    Read-Host 'Tsindrio Enter rehefa vonona'
    exit 1
}
try { $null = Invoke-WebRequest -Uri 'http://127.0.0.1:8080/' -UseBasicParsing -TimeoutSec 5 }
catch {
    Write-Host 'Tsy mandeha ny app eo an-toerana. Alefaso aloha ny Manomboka.bat.' -ForegroundColor Red
    Read-Host 'Tsindrio Enter rehefa vonona'
    exit 1
}
$email = Read-Host 'Ampidiro ny email nahazo alalana hiditra'
if ($email -notmatch '^[^\s@]+@[^\s@]+\.[^\s@]+$') { Write-Host 'Tsy mety ny endriky ny email.' -ForegroundColor Red; exit 1 }
Write-Host 'Mamorona rohy HTTPS vonjimaika. Ampidiro ny email nomena alalana.' -ForegroundColor Green
Write-Host 'Tazomy misokatra ity varavarankely ity; ajanony amin’ny Ctrl+C rehefa vita.'
& $resolved tunnel --url 'http://127.0.0.1:8080' --allowed-mail $email
