-- Judul header halaman FAQ di seed salah ("Karir"). Dijaga nilai lama.
SET NAMES utf8mb4;
UPDATE site_section SET data = JSON_SET(data, '$.title', 'FAQ'), updated_at = NOW()
WHERE section_key = 'faq-10' AND type = 'page_header' AND JSON_UNQUOTE(JSON_EXTRACT(data, '$.title')) = 'Karir';
