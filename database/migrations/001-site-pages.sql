-- Migrasi 001: konten halaman website yang bisa diatur dari admin.
-- Hanya MENAMBAH tabel baru, tidak mengubah tabel lama. Aman dijalankan ulang.
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS site_page (
  id BIGINT NOT NULL AUTO_INCREMENT,
  slug VARCHAR(100) NOT NULL,
  name VARCHAR(150) NOT NULL,
  title VARCHAR(255) NOT NULL,
  meta_description TEXT NULL,
  keywords TEXT NULL,
  og_title VARCHAR(255) NULL,
  og_description TEXT NULL,
  og_image VARCHAR(500) NULL,
  status TINYINT NOT NULL DEFAULT 1,
  updated_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_site_page_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_section (
  id BIGINT NOT NULL AUTO_INCREMENT,
  page_id BIGINT NOT NULL,
  section_key VARCHAR(100) NOT NULL,
  label VARCHAR(150) NOT NULL,
  type VARCHAR(50) NOT NULL,
  data LONGTEXT NOT NULL,
  roworder INT NOT NULL DEFAULT 0,
  status TINYINT NOT NULL DEFAULT 1,
  updated_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  KEY idx_site_section_page (page_id, roworder),
  CONSTRAINT fk_site_section_page FOREIGN KEY (page_id) REFERENCES site_page (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_setting (
  setting_key VARCHAR(100) NOT NULL,
  value LONGTEXT NOT NULL,
  updated_at DATETIME NOT NULL,
  PRIMARY KEY (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
