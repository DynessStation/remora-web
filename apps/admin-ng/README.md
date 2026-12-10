# Admin Remora

Panel admin website remora.co.id, dibangun dengan template [ng-alain](https://github.com/ng-alain/ng-alain) (Angular 22 + ng-zorro-antd).

## Menjalankan

```bash
npm install
npx ng serve --port 4200      # butuh API di http://localhost:9100 (lihat tools/preview)
npx ng build                  # hasil di dist/remora-admin/browser
```

Alamat API dan website diatur di `src/environments/environment*.ts`.

## Struktur

- `src/app/core` — API (`api.ts`), interceptor HTTP, startup (menu sidebar ada di `startup.service.ts`)
- `src/app/layout` — layout ng-alain (basic, passport)
- `src/app/routes` — halaman: dashboard, halaman website, pengaturan, running text, produk, kategori, berita, galeri, mitra
- `src/app/shared` — modul bersama dan komponen `app-image-field`

Ikon ng-zorro harus didaftarkan: jalankan `npm run icon` setelah menambah ikon di template,
dan tambahkan ikon yang dipakai lewat data (menu, binding) ke `src/style-icons.ts`.
