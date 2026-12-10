-- Halaman legal & kebijakan cookie (dibuat oleh tools/data/halaman-legal.mjs). Tidak menghapus data.
START TRANSACTION;
INSERT INTO site_page (slug, name, title, meta_description, status, updated_at)
  SELECT 'kebijakan-privasi', 'Kebijakan Privasi', 'Kebijakan Privasi | PT. REMORA ERA MANDIRI', 'Bagaimana PT. Remora Era Mandiri mengumpulkan, memakai, dan melindungi data pribadi pengunjung website.', 1, NOW() FROM DUAL
  WHERE NOT EXISTS (SELECT 1 FROM site_page WHERE slug = 'kebijakan-privasi');
INSERT INTO site_section (page_id, section_key, label, type, data, roworder, status, updated_at)
  SELECT p.id, 'kebijakan-privasi-10', 'Judul halaman', 'page_header', '{"title":"Kebijakan Privasi","subtitle":"Cara kami menjaga data Anda","image":"/img/carousel-bg-7.jpg"}', 10, 1, NOW() FROM site_page p
  WHERE p.slug = 'kebijakan-privasi' AND NOT EXISTS (SELECT 1 FROM site_section s WHERE s.page_id = p.id AND s.section_key = 'kebijakan-privasi-10');
INSERT INTO site_section (page_id, section_key, label, type, data, roworder, status, updated_at)
  SELECT p.id, 'kebijakan-privasi-20', 'Ringkasan', 'text', '{"title":"Ringkasan","body":"<p>PT. Remora Era Mandiri (\\"kami\\") menghormati privasi pengunjung remora.co.id. Halaman ini menjelaskan data apa yang kami kumpulkan, untuk apa, berapa lama disimpan, dan hak Anda, sesuai Undang-Undang No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.</p>"}', 20, 1, NOW() FROM site_page p
  WHERE p.slug = 'kebijakan-privasi' AND NOT EXISTS (SELECT 1 FROM site_section s WHERE s.page_id = p.id AND s.section_key = 'kebijakan-privasi-20');
INSERT INTO site_section (page_id, section_key, label, type, data, roworder, status, updated_at)
  SELECT p.id, 'kebijakan-privasi-30', 'Data yang kami kumpulkan', 'text', '{"title":"Data yang kami kumpulkan","body":"<ul><li><strong>Formulir kemitraan:</strong> nama, email, nomor telepon, kota, dan pesan yang Anda isi sendiri.</li><li><strong>Chat:</strong> nama (bila diisi) dan isi pesan yang Anda kirim ke tim kami.</li><li><strong>Statistik kunjungan:</strong> halaman yang dibuka dan jenis perangkat. Alamat IP, browser, dan asal kunjungan hanya dicatat bila Anda mengizinkan cookie analitik.</li></ul>"}', 30, 1, NOW() FROM site_page p
  WHERE p.slug = 'kebijakan-privasi' AND NOT EXISTS (SELECT 1 FROM site_section s WHERE s.page_id = p.id AND s.section_key = 'kebijakan-privasi-30');
INSERT INTO site_section (page_id, section_key, label, type, data, roworder, status, updated_at)
  SELECT p.id, 'kebijakan-privasi-40', 'Untuk apa data dipakai', 'text', '{"title":"Untuk apa data dipakai","body":"<ul><li>Menghubungi Anda kembali soal kemitraan, produk, atau pertanyaan.</li><li>Memahami halaman yang paling dibutuhkan pengunjung agar website lebih baik.</li><li>Menjaga keamanan website dari penyalahgunaan.</li></ul><p>Kami <strong>tidak menjual</strong> data Anda dan tidak membagikannya ke pihak lain, kecuali penyedia layanan yang membantu kami menjalankan website (hosting, email) atau bila diwajibkan hukum.</p>"}', 40, 1, NOW() FROM site_page p
  WHERE p.slug = 'kebijakan-privasi' AND NOT EXISTS (SELECT 1 FROM site_section s WHERE s.page_id = p.id AND s.section_key = 'kebijakan-privasi-40');
INSERT INTO site_section (page_id, section_key, label, type, data, roworder, status, updated_at)
  SELECT p.id, 'kebijakan-privasi-50', 'Berapa lama disimpan', 'text', '{"title":"Berapa lama disimpan","body":"<p>Data formulir dan chat disimpan selama masih dibutuhkan untuk menindaklanjuti permintaan Anda, paling lama 3 tahun. Statistik kunjungan disimpan paling lama 2 tahun.</p>"}', 50, 1, NOW() FROM site_page p
  WHERE p.slug = 'kebijakan-privasi' AND NOT EXISTS (SELECT 1 FROM site_section s WHERE s.page_id = p.id AND s.section_key = 'kebijakan-privasi-50');
INSERT INTO site_section (page_id, section_key, label, type, data, roworder, status, updated_at)
  SELECT p.id, 'kebijakan-privasi-60', 'Hak Anda', 'text', '{"title":"Hak Anda","body":"<p>Anda berhak meminta salinan, perbaikan, atau penghapusan data pribadi Anda, serta menarik persetujuan cookie kapan saja lewat tautan <em>Pengaturan cookie</em> di bagian bawah website. Hubungi kami melalui halaman <a href=\\"/contact\\">Kontak</a>.</p>"}', 60, 1, NOW() FROM site_page p
  WHERE p.slug = 'kebijakan-privasi' AND NOT EXISTS (SELECT 1 FROM site_section s WHERE s.page_id = p.id AND s.section_key = 'kebijakan-privasi-60');
INSERT INTO site_section (page_id, section_key, label, type, data, roworder, status, updated_at)
  SELECT p.id, 'kebijakan-privasi-70', 'Perubahan kebijakan', 'text', '{"title":"Perubahan kebijakan","body":"<p>Kebijakan ini dapat diperbarui sewaktu-waktu. Versi terbaru selalu tersedia di halaman ini.</p>"}', 70, 1, NOW() FROM site_page p
  WHERE p.slug = 'kebijakan-privasi' AND NOT EXISTS (SELECT 1 FROM site_section s WHERE s.page_id = p.id AND s.section_key = 'kebijakan-privasi-70');
INSERT INTO site_page (slug, name, title, meta_description, status, updated_at)
  SELECT 'syarat-ketentuan', 'Syarat & Ketentuan', 'Syarat & Ketentuan | PT. REMORA ERA MANDIRI', 'Syarat dan ketentuan penggunaan website PT. Remora Era Mandiri.', 1, NOW() FROM DUAL
  WHERE NOT EXISTS (SELECT 1 FROM site_page WHERE slug = 'syarat-ketentuan');
INSERT INTO site_section (page_id, section_key, label, type, data, roworder, status, updated_at)
  SELECT p.id, 'syarat-ketentuan-10', 'Judul halaman', 'page_header', '{"title":"Syarat & Ketentuan","subtitle":"Ketentuan penggunaan website","image":"/img/carousel-bg-7.jpg"}', 10, 1, NOW() FROM site_page p
  WHERE p.slug = 'syarat-ketentuan' AND NOT EXISTS (SELECT 1 FROM site_section s WHERE s.page_id = p.id AND s.section_key = 'syarat-ketentuan-10');
INSERT INTO site_section (page_id, section_key, label, type, data, roworder, status, updated_at)
  SELECT p.id, 'syarat-ketentuan-20', 'Penerimaan', 'text', '{"title":"Penerimaan","body":"<p>Dengan menggunakan remora.co.id, Anda menyetujui syarat dan ketentuan ini. Bila tidak setuju, mohon tidak menggunakan website ini.</p>"}', 20, 1, NOW() FROM site_page p
  WHERE p.slug = 'syarat-ketentuan' AND NOT EXISTS (SELECT 1 FROM site_section s WHERE s.page_id = p.id AND s.section_key = 'syarat-ketentuan-20');
INSERT INTO site_section (page_id, section_key, label, type, data, roworder, status, updated_at)
  SELECT p.id, 'syarat-ketentuan-30', 'Informasi produk', 'text', '{"title":"Informasi produk","body":"<p>Kami berusaha menyajikan informasi produk, spesifikasi, dan harga seakurat mungkin. Informasi tersebut dapat berubah tanpa pemberitahuan dan bukan merupakan penawaran yang mengikat. Untuk pemesanan dan harga terbaru, silakan hubungi tim kami.</p>"}', 30, 1, NOW() FROM site_page p
  WHERE p.slug = 'syarat-ketentuan' AND NOT EXISTS (SELECT 1 FROM site_section s WHERE s.page_id = p.id AND s.section_key = 'syarat-ketentuan-30');
INSERT INTO site_section (page_id, section_key, label, type, data, roworder, status, updated_at)
  SELECT p.id, 'syarat-ketentuan-40', 'Hak kekayaan intelektual', 'text', '{"title":"Hak kekayaan intelektual","body":"<p>Merek R-Brakes, logo, foto, video, dan tulisan di website ini milik PT. Remora Era Mandiri atau pemberi lisensinya. Dilarang menyalin atau memakai untuk kepentingan komersial tanpa izin tertulis. Mengutip sebagian artikel dengan mencantumkan tautan sumber diperbolehkan.</p>"}', 40, 1, NOW() FROM site_page p
  WHERE p.slug = 'syarat-ketentuan' AND NOT EXISTS (SELECT 1 FROM site_section s WHERE s.page_id = p.id AND s.section_key = 'syarat-ketentuan-40');
INSERT INTO site_section (page_id, section_key, label, type, data, roworder, status, updated_at)
  SELECT p.id, 'syarat-ketentuan-50', 'Penggunaan yang dilarang', 'text', '{"title":"Penggunaan yang dilarang","body":"<ul><li>Mengirim data palsu atau spam melalui formulir dan chat.</li><li>Mencoba mengganggu, membobol, atau membebani sistem website.</li><li>Memakai konten website untuk menyesatkan pihak lain.</li></ul>"}', 50, 1, NOW() FROM site_page p
  WHERE p.slug = 'syarat-ketentuan' AND NOT EXISTS (SELECT 1 FROM site_section s WHERE s.page_id = p.id AND s.section_key = 'syarat-ketentuan-50');
INSERT INTO site_section (page_id, section_key, label, type, data, roworder, status, updated_at)
  SELECT p.id, 'syarat-ketentuan-60', 'Batasan tanggung jawab', 'text', '{"title":"Batasan tanggung jawab","body":"<p>Website disediakan \\"sebagaimana adanya\\". Kami tidak bertanggung jawab atas kerugian akibat penggunaan informasi di website ini tanpa konfirmasi kepada tim kami, maupun atas isi situs pihak ketiga yang ditautkan.</p>"}', 60, 1, NOW() FROM site_page p
  WHERE p.slug = 'syarat-ketentuan' AND NOT EXISTS (SELECT 1 FROM site_section s WHERE s.page_id = p.id AND s.section_key = 'syarat-ketentuan-60');
INSERT INTO site_section (page_id, section_key, label, type, data, roworder, status, updated_at)
  SELECT p.id, 'syarat-ketentuan-70', 'Hukum yang berlaku', 'text', '{"title":"Hukum yang berlaku","body":"<p>Syarat dan ketentuan ini tunduk pada hukum Republik Indonesia.</p>"}', 70, 1, NOW() FROM site_page p
  WHERE p.slug = 'syarat-ketentuan' AND NOT EXISTS (SELECT 1 FROM site_section s WHERE s.page_id = p.id AND s.section_key = 'syarat-ketentuan-70');
INSERT INTO site_section (page_id, section_key, label, type, data, roworder, status, updated_at)
  SELECT p.id, 'cookies-80', 'Jenis cookie yang kami pakai', 'text', '{"title":"Jenis cookie yang kami pakai","body":"<ul><li><strong>Penting</strong> (selalu aktif): menyimpan pilihan persetujuan cookie Anda (<code>remora_consent</code>, 12 bulan) menjaga keamanan, serta menyimpan kode percakapan chat di browser Anda (<code>remora_chat_token</code>) agar riwayat chat tidak hilang saat pindah halaman.</li><li><strong>Analitik</strong> (opsional): bila diizinkan, kunjungan dicatat beserta asal kunjungan, browser, dan alamat IP untuk statistik internal. Bila tidak, kunjungan hanya dihitung tanpa data Anda.</li><li><strong>Fungsional</strong> (opsional): mengingat nama Anda di chat agar tidak perlu diisi ulang.</li></ul><p>Kami tidak memakai cookie iklan atau pelacak pihak ketiga.</p>"}', 80, 1, NOW() FROM site_page p
  WHERE p.slug = 'cookies' AND NOT EXISTS (SELECT 1 FROM site_section s WHERE s.page_id = p.id AND s.section_key = 'cookies-80');
INSERT INTO site_section (page_id, section_key, label, type, data, roworder, status, updated_at)
  SELECT p.id, 'cookies-90', 'Mengubah pilihan', 'text', '{"title":"Mengubah pilihan","body":"<p>Anda dapat mengubah pilihan kapan saja melalui tautan <em>Pengaturan cookie</em> di bagian bawah setiap halaman, atau menghapus cookie lewat pengaturan browser.</p>"}', 90, 1, NOW() FROM site_page p
  WHERE p.slug = 'cookies' AND NOT EXISTS (SELECT 1 FROM site_section s WHERE s.page_id = p.id AND s.section_key = 'cookies-90');
COMMIT;
