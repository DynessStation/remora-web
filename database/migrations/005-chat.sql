-- Chat pengunjung <-> admin (buatan sendiri). Hanya menambah tabel baru.
CREATE TABLE IF NOT EXISTS chat_thread (
  id bigint NOT NULL AUTO_INCREMENT,
  token_hash char(64) NOT NULL,               -- sha256 token rahasia milik browser pengunjung
  name varchar(80) DEFAULT NULL,
  contact varchar(120) DEFAULT NULL,          -- email / WA, opsional
  page varchar(255) DEFAULT NULL,             -- halaman saat chat dimulai
  status tinyint NOT NULL DEFAULT 1,          -- 1 aktif, 2 diarsipkan
  unread_admin int NOT NULL DEFAULT 0,        -- pesan pengunjung yang belum dibaca admin
  unread_visitor int NOT NULL DEFAULT 0,
  last_message_at datetime NOT NULL,
  created_at datetime NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_chat_token (token_hash),
  KEY idx_chat_last (status, last_message_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS chat_message (
  id bigint NOT NULL AUTO_INCREMENT,
  thread_id bigint NOT NULL,
  sender enum('visitor','admin') NOT NULL,
  account_id bigint DEFAULT NULL,
  body text NOT NULL,
  created_at datetime NOT NULL,
  PRIMARY KEY (id),
  KEY idx_chat_msg (thread_id, id),
  CONSTRAINT fk_chat_msg_thread FOREIGN KEY (thread_id) REFERENCES chat_thread (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
