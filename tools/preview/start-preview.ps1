# Jalankan preview lokal: database salinan (MariaDB XAMPP, port 3307), API (9100),
# website baru Astro (4321), admin baru Angular (4200), serta versi lama website (5500) dan admin (5600).
# Sekali saja sebelumnya: npm install di apps/web dan apps/admin-ng, lalu salin apps/web/.env.example ke apps/web/.env
# (isi API_URL=http://127.0.0.1:9100 dan PUBLIC_API_URL=http://localhost:9100).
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
Start-Process powershell -ArgumentList '-NoExit', '-Command', "cd '$repo\apps\web'; npm run dev"
Start-Process powershell -ArgumentList '-NoExit', '-Command', "cd '$repo\apps\admin-ng'; npx ng serve --port 4200"
Start-Sleep 15
Start-Process 'http://localhost:4321'
Start-Process 'http://localhost:4200'
