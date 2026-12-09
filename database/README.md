# Database

`schema.sql` hanya berisi struktur tabel `dbremoraweb` (tanpa data). Data produksi tidak pernah masuk repo karena berisi data pribadi (tabel `partner`, `visitors`, `account`).

Catatan:
- API memakai fungsi MySQL `FC_encrypt` dan `FC_decrypt` untuk mengacak ID. Fungsi ini belum ada di `schema.sql` dan perlu diekspor dari server (tanpa data).
- 9 tabel masih `latin1`. Konversi ke `utf8mb4` dilakukan lewat file di `migrations/` setelah backup.
