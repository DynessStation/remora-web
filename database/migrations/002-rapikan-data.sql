-- Migrasi 002: rapikan data lama.
-- - Semua tabel lama pindah ke utf8mb4 (emoji & karakter khusus aman).
-- - Kolom baru untuk SEO artikel, urutan galeri, slug produk, dan nama file asli
--   (file asli tidak dihapus; kolom *_original mencatat file sebelum dioptimasi).
-- Hanya MENAMBAH kolom dan mengubah charset. Tidak ada data yang dihapus.
-- Jalankan SEKALI (MySQL 8 tidak mendukung ADD COLUMN IF NOT EXISTS).
SET NAMES utf8mb4;

ALTER TABLE about CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE account CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE career CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE categoryproduct CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE contact CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE galery CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE news CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE partner CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE product CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE profile CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE runningtext CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE special CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE switch CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE visitors CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE news
  MODIFY title VARCHAR(255) NOT NULL,
  MODIFY slug VARCHAR(255) NOT NULL,
  MODIFY description VARCHAR(500) NOT NULL,
  MODIFY keyword VARCHAR(1000) NOT NULL,
  ADD COLUMN seo_title VARCHAR(255) NULL AFTER keyword,
  ADD COLUMN seo_description VARCHAR(500) NULL AFTER seo_title,
  ADD COLUMN slug_old VARCHAR(255) NULL AFTER slug,
  ADD COLUMN thumbnail_original VARCHAR(255) NULL AFTER thumbnail,
  ADD COLUMN updated_at DATETIME NULL AFTER created_at;

ALTER TABLE product
  ADD COLUMN slug VARCHAR(255) NULL AFTER name,
  ADD COLUMN image_original VARCHAR(255) NULL AFTER image;

ALTER TABLE galery
  ADD COLUMN roworder INT NOT NULL DEFAULT 0 AFTER size,
  ADD COLUMN poster VARCHAR(255) NULL AFTER filename,
  ADD COLUMN width INT NULL AFTER size,
  ADD COLUMN height INT NULL AFTER width,
  ADD COLUMN filename_original VARCHAR(255) NULL AFTER filename;

-- Urutan galeri awal: yang terbaru di depan (sama seperti tampilan sekarang).
UPDATE galery g JOIN (
  SELECT id, ROW_NUMBER() OVER (ORDER BY id DESC) rn FROM galery WHERE status = 1
) x ON x.id = g.id SET g.roworder = x.rn;

ALTER TABLE partner
  ADD COLUMN is_read TINYINT NOT NULL DEFAULT 0 AFTER status,
  ADD COLUMN replied_at DATETIME NULL AFTER is_read;
