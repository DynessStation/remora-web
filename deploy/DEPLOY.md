# Deploy ke VPS (CloudPanel)

Tiga site CloudPanel memakai repo yang sama, masing-masing hanya menyajikan satu folder `apps/`.

| Site | Site user | Root directory (CloudPanel) |
| --- | --- | --- |
| www.remora.co.id | `remora` | `remora-web/apps/website` |
| webadmin.remora.co.id | `remora-webadmin` | `remora-web/apps/admin` |
| webapi.remora.co.id (Node 22, port 9100) | `remora-webapi` | tidak dipakai (nginx proxy ke 127.0.0.1:9100) |

## Pertama kali (per site)

```bash
cd ~/htdocs
git clone https://github.com/<akun>/remora-web.git
```

Khusus API:

```bash
cd ~/htdocs/remora-web/apps/api
cp .env.example .env   # isi nilainya, harus sama dengan produksi
npm ci --omit=dev
```

API dijalankan pm2 milik user `remora-webapi` (bukan root) dengan Node 22 dari nvm:

```bash
nvm use 22
pm2 start app.js --name remora-api --time && pm2 save
# crontab user: @reboot ~/.nvm/versions/node/v22.21.1/bin/pm2 resurrect
```

Port 9100 tertulis langsung di vhost webapi (`deploy/nginx/webapi.remora.co.id.conf`), jadi `PORT` di `.env` harus 9100.

`IMAGES_DIR` di `.env` diarahkan ke folder upload yang sudah ada (mis. `/home/remora-webapi/htdocs/remorawebapi/images`), supaya file lama tetap terbaca.

## Update rutin

```bash
cd ~/htdocs/remora-web && git pull
# API saja:
cd apps/api && npm ci --omit=dev && nvm use 22 && pm2 restart remora-api
```

Website, admin, dan API sebaiknya di-update bersamaan: website galeri sekarang memakai `/client/galery`, dan admin wajib mengirim token login.

## Sebelum deploy apa pun
1. Backup database (`mysqldump`) dan folder `images/`.
2. Catat commit yang sedang jalan supaya bisa `git checkout <commit>` kalau perlu rollback.
