// Membuat SQL untuk halaman legal (Kebijakan Privasi, Syarat & Ketentuan) dan
// memperbarui isi Kebijakan Cookies. Aman diulang: halaman hanya dibuat kalau belum ada,
// bagian cookie hanya ditambah kalau section_key belum ada. Tidak ada data yang dihapus.
import { writeFileSync } from "node:fs";
const esc = (s) => "'" + String(s).replace(/\\/g, "\\\\").replace(/'/g, "''") + "'";
const J = (o) => esc(JSON.stringify(o));
const PT = "PT. Remora Era Mandiri";
const pages = [
  {
    slug: "kebijakan-privasi", name: "Kebijakan Privasi", title: "Kebijakan Privasi | PT. REMORA ERA MANDIRI",
    desc: `Bagaimana ${PT} mengumpulkan, memakai, dan melindungi data pribadi pengunjung website.`,
    header: { title: "Kebijakan Privasi", subtitle: "Cara kami menjaga data Anda", image: "/img/carousel-bg-7.jpg" },
    parts: [
      ["Ringkasan", `<p>${PT} ("kami") menghormati privasi pengunjung remora.co.id. Halaman ini menjelaskan data apa yang kami kumpulkan, untuk apa, berapa lama disimpan, dan hak Anda, sesuai Undang-Undang No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.</p>`],
      ["Data yang kami kumpulkan", `<ul><li><strong>Formulir kemitraan:</strong> nama, email, nomor telepon, kota, dan pesan yang Anda isi sendiri.</li><li><strong>Chat:</strong> nama (bila diisi) dan isi pesan yang Anda kirim ke tim kami.</li><li><strong>Statistik kunjungan:</strong> halaman yang dibuka dan jenis perangkat. Alamat IP, browser, dan asal kunjungan hanya dicatat bila Anda mengizinkan cookie analitik.</li></ul>`],
      ["Untuk apa data dipakai", `<ul><li>Menghubungi Anda kembali soal kemitraan, produk, atau pertanyaan.</li><li>Memahami halaman yang paling dibutuhkan pengunjung agar website lebih baik.</li><li>Menjaga keamanan website dari penyalahgunaan.</li></ul><p>Kami <strong>tidak menjual</strong> data Anda dan tidak membagikannya ke pihak lain, kecuali penyedia layanan yang membantu kami menjalankan website (hosting, email) atau bila diwajibkan hukum.</p>`],
      ["Berapa lama disimpan", `<p>Data formulir dan chat disimpan selama masih dibutuhkan untuk menindaklanjuti permintaan Anda, paling lama 3 tahun. Statistik kunjungan disimpan paling lama 2 tahun.</p>`],
      ["Hak Anda", `<p>Anda berhak meminta salinan, perbaikan, atau penghapusan data pribadi Anda, serta menarik persetujuan cookie kapan saja lewat tautan <em>Pengaturan cookie</em> di bagian bawah website. Hubungi kami melalui halaman <a href="/contact">Kontak</a>.</p>`],
      ["Perubahan kebijakan", `<p>Kebijakan ini dapat diperbarui sewaktu-waktu. Versi terbaru selalu tersedia di halaman ini.</p>`],
    ],
  },
  {
    slug: "syarat-ketentuan", name: "Syarat & Ketentuan", title: "Syarat & Ketentuan | PT. REMORA ERA MANDIRI",
    desc: `Syarat dan ketentuan penggunaan website ${PT}.`,
    header: { title: "Syarat & Ketentuan", subtitle: "Ketentuan penggunaan website", image: "/img/carousel-bg-7.jpg" },
    parts: [
      ["Penerimaan", `<p>Dengan menggunakan remora.co.id, Anda menyetujui syarat dan ketentuan ini. Bila tidak setuju, mohon tidak menggunakan website ini.</p>`],
      ["Informasi produk", `<p>Kami berusaha menyajikan informasi produk, spesifikasi, dan harga seakurat mungkin. Informasi tersebut dapat berubah tanpa pemberitahuan dan bukan merupakan penawaran yang mengikat. Untuk pemesanan dan harga terbaru, silakan hubungi tim kami.</p>`],
      ["Hak kekayaan intelektual", `<p>Merek R-Brakes, logo, foto, video, dan tulisan di website ini milik ${PT} atau pemberi lisensinya. Dilarang menyalin atau memakai untuk kepentingan komersial tanpa izin tertulis. Mengutip sebagian artikel dengan mencantumkan tautan sumber diperbolehkan.</p>`],
      ["Penggunaan yang dilarang", `<ul><li>Mengirim data palsu atau spam melalui formulir dan chat.</li><li>Mencoba mengganggu, membobol, atau membebani sistem website.</li><li>Memakai konten website untuk menyesatkan pihak lain.</li></ul>`],
      ["Batasan tanggung jawab", `<p>Website disediakan "sebagaimana adanya". Kami tidak bertanggung jawab atas kerugian akibat penggunaan informasi di website ini tanpa konfirmasi kepada tim kami, maupun atas isi situs pihak ketiga yang ditautkan.</p>`],
      ["Hukum yang berlaku", `<p>Syarat dan ketentuan ini tunduk pada hukum Republik Indonesia.</p>`],
    ],
  },
];
const cookieParts = [
  ["cookies-80", "Jenis cookie yang kami pakai", `<ul><li><strong>Penting</strong> (selalu aktif): menyimpan pilihan persetujuan cookie Anda (<code>remora_consent</code>, 12 bulan) menjaga keamanan, serta menyimpan kode percakapan chat di browser Anda (<code>remora_chat_token</code>) agar riwayat chat tidak hilang saat pindah halaman.</li><li><strong>Analitik</strong> (opsional): bila diizinkan, kunjungan dicatat beserta asal kunjungan, browser, dan alamat IP untuk statistik internal. Bila tidak, kunjungan hanya dihitung tanpa data Anda.</li><li><strong>Fungsional</strong> (opsional): mengingat nama Anda di chat agar tidak perlu diisi ulang.</li></ul><p>Kami tidak memakai cookie iklan atau pelacak pihak ketiga.</p>`],
  ["cookies-90", "Mengubah pilihan", `<p>Anda dapat mengubah pilihan kapan saja melalui tautan <em>Pengaturan cookie</em> di bagian bawah setiap halaman, atau menghapus cookie lewat pengaturan browser.</p>`],
];
let sql = "-- Halaman legal & kebijakan cookie (dibuat oleh tools/data/halaman-legal.mjs). Tidak menghapus data.\nSTART TRANSACTION;\n";
for (const p of pages) {
  sql += `INSERT INTO site_page (slug, name, title, meta_description, status, updated_at)
  SELECT ${esc(p.slug)}, ${esc(p.name)}, ${esc(p.title)}, ${esc(p.desc)}, 1, NOW() FROM DUAL
  WHERE NOT EXISTS (SELECT 1 FROM site_page WHERE slug = ${esc(p.slug)});\n`;
  const secs = [[`${p.slug}-10`, "Judul halaman", "page_header", p.header], ...p.parts.map(([t, b], i) => [`${p.slug}-${(i + 2) * 10}`, t, "text", { title: t, body: b }])];
  secs.forEach(([key, label, type, data], i) => {
    sql += `INSERT INTO site_section (page_id, section_key, label, type, data, roworder, status, updated_at)
  SELECT p.id, ${esc(key)}, ${esc(label)}, ${esc(type)}, ${J(data)}, ${(i + 1) * 10}, 1, NOW() FROM site_page p
  WHERE p.slug = ${esc(p.slug)} AND NOT EXISTS (SELECT 1 FROM site_section s WHERE s.page_id = p.id AND s.section_key = ${esc(key)});\n`;
  });
}
for (const [key, t, b] of cookieParts) {
  sql += `INSERT INTO site_section (page_id, section_key, label, type, data, roworder, status, updated_at)
  SELECT p.id, ${esc(key)}, ${esc(t)}, 'text', ${J({ title: t, body: b })}, ${Number(key.split("-")[1])}, 1, NOW() FROM site_page p
  WHERE p.slug = 'cookies' AND NOT EXISTS (SELECT 1 FROM site_section s WHERE s.page_id = p.id AND s.section_key = ${esc(key)});\n`;
}
sql += "COMMIT;\n";
writeFileSync("database/data-fixes/004-halaman-legal.sql", sql);
console.log("ok", sql.length);
