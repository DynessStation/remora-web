-- Migrasi 004: riwayat slug artikel (link lama tetap jalan) dan data analitik kunjungan.
-- Hanya menambah tabel/kolom. Jalankan SEKALI, setelah data-fixes/002.
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS news_slug_history (
  id BIGINT NOT NULL AUTO_INCREMENT,
  news_id BIGINT NOT NULL,
  slug VARCHAR(255) NOT NULL,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  KEY ix_news_slug_history_slug (slug),
  KEY ix_news_slug_history_news (news_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO news_slug_history (news_id, slug, created_at)
SELECT n.id, n.slug_old, NOW() FROM news n
WHERE n.slug_old IS NOT NULL AND n.slug_old <> n.slug
  AND NOT EXISTS (SELECT 1 FROM news_slug_history h WHERE h.news_id = n.id AND h.slug = n.slug_old);

CREATE UNIQUE INDEX uq_news_slug ON news (slug);
CREATE UNIQUE INDEX uq_product_slug ON product (slug);

ALTER TABLE visitors
  ADD COLUMN path VARCHAR(255) NULL AFTER user_agent,
  ADD COLUMN referrer VARCHAR(255) NULL AFTER path,
  ADD COLUMN device VARCHAR(20) NULL AFTER referrer,
  ADD KEY ix_visitors_created (created_at);
