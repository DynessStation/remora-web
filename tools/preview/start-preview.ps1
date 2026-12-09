# Jalankan preview lokal: database salinan (MariaDB XAMPP, port 3307), API (9100), website (5500), admin (5600).
# Pemakaian:  powershell -ExecutionPolicy Bypass -File tools\preview\start-preview.ps1
# Berhenti:   tutup jendela-jendela yang terbuka.
$ErrorActionPreference = 'Stop'
$repo = Resolve-Path "$PSScriptRoot\..\.."
$dataDir = Join-Path (Split-Path $repo -Parent) '.preview-data\mysql'
$mysqld = 'C:\xampp\mysql\bin\mysqld.exe'

if (-not (Test-Path "$dataDir\my.ini")) { throw "Data preview belum ada di $dataDir. Lihat tools/preview/README.md" }

if (-not (Get-NetTCPConnection -LocalPort 3307 -State Listen -ErrorAction SilentlyContinue)) {
  Start-Process $mysqld -ArgumentList "--defaults-file=`"$dataDir\my.ini`"", '--bind-address=127.0.0.1' -WindowStyle Minimized
  Start-Sleep 3
}
if (-not (Get-NetTCPConnection -LocalPort 9100 -State Listen -ErrorAction SilentlyContinue)) {
  Start-Process powershell -ArgumentList '-NoExit', '-Command', "`$env:ENV_FILE='.env.preview'; cd '$repo\apps\api'; node --watch app.js"
}
Start-Process powershell -ArgumentList '-NoExit', '-Command', "cd '$repo'; node tools\preview\server.js"
Start-Sleep 2
Start-Process 'http://localhost:5500'
Start-Process 'http://localhost:5600/login.html'
