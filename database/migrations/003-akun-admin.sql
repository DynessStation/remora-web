-- Migrasi 003: manajemen akun admin dan hak akses.
-- - password_hash (scrypt) menggantikan password terenkripsi lama secara bertahap:
--   saat akun login berhasil dengan cara lama, hash baru langsung disimpan.
-- - role: superadmin (semua + kelola akun), admin (semua kecuali akun), editor (konten saja).
-- - token_version: naik saat password diganti / akun dinonaktifkan, sesi lama otomatis keluar.
-- Hanya menambah kolom. Jalankan SEKALI.
SET NAMES utf8mb4;

ALTER TABLE account
  ADD COLUMN email VARCHAR(255) NULL AFTER name,
  ADD COLUMN password_hash VARCHAR(255) NULL AFTER password,
  ADD COLUMN role VARCHAR(20) NOT NULL DEFAULT 'admin' AFTER level,
  ADD COLUMN token_version INT NOT NULL DEFAULT 0 AFTER role,
  ADD COLUMN last_login_at DATETIME NULL AFTER created_at,
  ADD COLUMN updated_at DATETIME NULL AFTER last_login_at;

-- Akun lama level 1 menjadi superadmin supaya tetap bisa mengelola semua.
UPDATE account SET role = 'superadmin' WHERE level = 1;

CREATE UNIQUE INDEX uq_account_username ON account (username);
