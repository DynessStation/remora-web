# remora-web

Website resmi **PT Remora Era Mandiri**, produsen kampas rem non-asbes di Cikarang: [remora.co.id](https://www.remora.co.id).

Satu repo untuk tiga bagian:

| Folder | Isi | Live |
| --- | --- | --- |
| `apps/website` | Website company profile (HTML, Bootstrap, jQuery) | www.remora.co.id |
| `apps/admin` | Panel admin konten (template Datta Able) | webadmin.remora.co.id |
| `apps/api` | REST API Node.js + Express + MySQL | webapi.remora.co.id |
| `database` | Struktur tabel (tanpa data) dan migrasi | |
| `deploy` | Konfigurasi nginx dan langkah deploy | |

## Menjalankan API di lokal

```bash
cd apps/api
cp .env.example .env   # isi kredensial database lokal
npm install
npm run dev
```

Website dan admin adalah file statis; buka dengan server statis apa saja (mis. ekstensi Live Server di VS Code).

## Keamanan
- Semua secret ada di `apps/api/.env` dan tidak pernah di-commit.
- Endpoint `/adminweb/controlpanel/*` wajib token dari `/adminweb/akun/login`.
- File upload dan data database tidak disimpan di repo.

Dikembangkan oleh [Dynessstudio](https://dynessstudio.com).
