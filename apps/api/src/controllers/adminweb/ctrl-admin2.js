// Endpoint admin versi 2 (dipakai admin ng-alain). ID selalu dikirim terenkripsi (lib/ids).
const mysql = require("mysql");
const config = require("../../config/database");
const { hideErr } = require("../../lib/errors");
const { encodeId, decodeId } = require("../../lib/ids");
const media = require("../../lib/media");
const { productImageUrl, newsImageUrl, galeryImageUrl } = require("../../config/uploadfileimg");

const pool = mysql.createPool({ ...config, charset: "utf8mb4_unicode_ci" });
const q = (sql, args = []) => new Promise((ok, no) => pool.query(sql, args, (e, r) => (e ? no(e) : ok(r))));
const fail = (res, e) => res.status(e.status || 500).json({ status: 0, pesan: e.status ? e.message : "Ada kesalahan", error: hideErr(e) });
const reject = (res, pesan) => res.json({ status: 1, pesan });
const wrap = (fn) => (req, res) => fn(req, res).catch((e) => fail(res, e));

const int = (v, def, min, max) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
};
const str = (v, n) => String(v ?? "").trim().slice(0, n);
const bool = (v) => v === true || v === "true" || v === "1" || v === 1 || v === "y";
function slugRaw(s) {
  return String(s).normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/&/g, " dan ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
const slugify = (s) => { const x = slugRaw(s); return x.length <= 80 ? x : x.slice(0, 81).replace(/-[^-]*$/, ""); };
const titleCase = (s) => str(s, 120).replace(/\s+/g, " ").toLowerCase().replace(/(^|[\s\-'(])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
const cleanKeywords = (v) => {
  const list = Array.isArray(v) ? v : String(v || "").split(",");
  const seen = new Set();
  return list.map((k) => String(k).trim().replace(/\s+/g, " ").toLowerCase()).filter((k) => k && k.length <= 60 && !seen.has(k) && seen.add(k)).slice(0, 15).join(", ");
};
const stripHtml = (h) => String(h || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
const GALERY_MAX = 70;
const isVideo = (f) => /\.(mp4|mov|m4v|webm)$/i.test(f || "");

async function uniqueSlug(table, base, exceptId) {
  let slug = base || "tanpa-judul";
  for (let i = 2; ; i++) {
    const rows = await q(`SELECT id FROM ${table} WHERE slug = ? AND id <> ? LIMIT 1`, [slug, exceptId || 0]);
    if (!rows.length) return slug;
    slug = `${base}-${i}`;
  }
}

/* ======================= ARTIKEL ======================= */
const articleView = (r) => ({
  id: encodeId(r.id, "news"), title: r.title, slug: r.slug, description: r.description,
  thumbnail: r.thumbnail ? newsImageUrl + r.thumbnail : null, author: r.author,
  keywords: String(r.keyword || "").split(",").map((k) => k.trim()).filter(Boolean),
  featured: r.is_featured === "y", seo_title: r.seo_title, seo_description: r.seo_description,
  created_at: r.created_at, updated_at: r.updated_at,
});

exports.articles = wrap(async (req, res) => {
  const page = int(req.query.page, 1, 1, 1000), size = int(req.query.size, 10, 1, 50);
  const where = ["status = 1"], args = [];
  const cari = str(req.query.q, 100);
  if (cari) { where.push("(title LIKE ? OR keyword LIKE ? OR author LIKE ?)"); args.push(`%${cari}%`, `%${cari}%`, `%${cari}%`); }
  if (req.query.featured === "1") where.push("is_featured = 'y'");
  const w = where.join(" AND ");
  const [{ total }] = await q(`SELECT COUNT(*) total FROM news WHERE ${w}`, args);
  const rows = await q(`SELECT id, title, slug, description, thumbnail, author, keyword, is_featured, seo_title, seo_description, created_at, updated_at
    FROM news WHERE ${w} ORDER BY created_at DESC LIMIT ? OFFSET ?`, [...args, size, (page - 1) * size]);
  res.json({ status: 99, data: rows.map(articleView), total: Number(total) });
});

exports.article = wrap(async (req, res) => {
  const id = decodeId(req.query.id, "news");
  const [r] = id ? await q("SELECT * FROM news WHERE id = ? AND status = 1", [id]) : [];
  if (!r) return reject(res, "Artikel tidak ditemukan");
  res.json({ status: 99, data: { ...articleView(r), content: r.content } });
});

exports.saveArticle = wrap(async (req, res) => {
  const b = req.body;
  const id = b.id ? decodeId(b.id, "news") : null;
  if (b.id && !id) return reject(res, "Artikel tidak ditemukan");
  const title = str(b.title, 255).replace(/\s+/g, " ");
  const description = str(b.description, 500);
  const content = String(b.content || "");
  const author = titleCase(b.author);
  if (!title || !description || !stripHtml(content) || !author) return reject(res, "Judul, ringkasan, isi, dan penulis wajib diisi");
  const keyword = cleanKeywords(b.keywords ?? b.keyword);
  const seoTitle = str(b.seo_title, 255) || title;
  const seoDesc = str(b.seo_description, 500) || description;
  const featured = bool(b.featured) ? "y" : "n";
  const thumbFile = (req.files || []).find((f) => f.fieldname === "thumbnail");
  let thumb = null;
  if (thumbFile) thumb = (await media.saveImage(thumbFile, "article")).name;

  if (id) {
    const [old] = await q("SELECT id, slug FROM news WHERE id = ? AND status = 1", [id]);
    if (!old) return reject(res, "Artikel tidak ditemukan");
    const slug = await uniqueSlug("news", slugify(title), id);
    if (slug !== old.slug) {
      await q("INSERT INTO news_slug_history (news_id, slug, created_at) VALUES (?, ?, NOW())", [id, old.slug]);
    }
    await q(`UPDATE news SET title = ?, slug = ?, description = ?, content = ?, author = ?, keyword = ?, is_featured = ?,
      seo_title = ?, seo_description = ?, updated_at = NOW() ${thumb ? ", thumbnail = ?" : ""} WHERE id = ?`,
      [title, slug, description, content, author, keyword, featured, seoTitle, seoDesc, ...(thumb ? [thumb] : []), id]);
    return res.json({ status: 99, pesan: "Artikel disimpan", slug });
  }
  if (!thumb) return reject(res, "Gambar utama wajib diunggah");
  const slug = await uniqueSlug("news", slugify(title));
  const r = await q(`INSERT INTO news (title, slug, description, content, thumbnail, author, keyword, seo_title, seo_description, is_featured, created_at, updated_at, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW(), 1)`, [title, slug, description, content, thumb, author, keyword, seoTitle, seoDesc, featured]);
  res.json({ status: 99, pesan: "Artikel diterbitkan", id: encodeId(r.insertId, "news"), slug });
});

exports.deleteArticle = wrap(async (req, res) => {
  const id = decodeId(req.body.id, "news");
  if (!id) return reject(res, "Artikel tidak ditemukan");
  await q("UPDATE news SET status = 2, updated_at = NOW() WHERE id = ?", [id]); // arsip, tidak dihapus permanen
  res.json({ status: 99, pesan: "Artikel diarsipkan" });
});

exports.articleImage = wrap(async (req, res) => {
  const f = (req.files || [])[0];
  if (!f) return reject(res, "Pilih gambar dulu");
  const r = await media.saveImage(f, "articleBody");
  res.json({ status: 99, url: newsImageUrl + r.name });
});

// Riwayat kata kunci: semua kata kunci yang pernah dipakai + jumlah artikelnya.
exports.keywords = wrap(async (req, res) => {
  const rows = await q("SELECT keyword FROM news WHERE status = 1");
  const count = new Map();
  for (const r of rows) for (const k of String(r.keyword || "").split(",")) {
    const x = k.trim().toLowerCase();
    if (x) count.set(x, (count.get(x) || 0) + 1);
  }
  res.json({ status: 99, data: [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([keyword, total]) => ({ keyword, total })) });
});

/* ======================= PRODUK & KATEGORI ======================= */
exports.categories = wrap(async (req, res) => {
  const rows = await q(`SELECT c.id, c.name, c.roworder, COUNT(p.id) total FROM categoryproduct c
    LEFT JOIN product p ON p.id_categoryproduct = c.id AND p.status = 1
    WHERE c.status = 1 GROUP BY c.id, c.name, c.roworder ORDER BY c.roworder, c.id`);
  res.json({ status: 99, data: rows.map((r) => ({ id: encodeId(r.id, "category"), name: r.name, roworder: r.roworder, total: Number(r.total) })) });
});

exports.saveCategory = wrap(async (req, res) => {
  const name = str(req.body.name, 100);
  if (!name) return reject(res, "Nama kategori wajib diisi");
  const id = req.body.id ? decodeId(req.body.id, "category") : null;
  if (id) await q("UPDATE categoryproduct SET name = ? WHERE id = ?", [name, id]);
  else {
    const [{ m }] = await q("SELECT COALESCE(MAX(roworder), 0) m FROM categoryproduct WHERE status = 1");
    await q("INSERT INTO categoryproduct (name, roworder, status) VALUES (?, ?, 1)", [name, m + 1]);
  }
  res.json({ status: 99, pesan: "Kategori disimpan" });
});

exports.reorderCategories = wrap(async (req, res) => {
  const ids = (Array.isArray(req.body.ids) ? req.body.ids : []).map((x) => decodeId(x, "category")).filter(Boolean);
  for (let i = 0; i < ids.length; i++) await q("UPDATE categoryproduct SET roworder = ? WHERE id = ?", [i + 1, ids[i]]);
  res.json({ status: 99, pesan: "Urutan disimpan" });
});

const productView = (r) => ({
  id: encodeId(r.id, "product"), name: r.name, slug: r.slug, image: r.image ? productImageUrl + r.image : null,
  description: r.description, price: Number(r.price), show_price: r.is_pricedisplayed === "y", superior: r.is_superior === "y",
  category_id: r.id_categoryproduct ? encodeId(r.id_categoryproduct, "category") : null, category: r.category,
});

exports.products = wrap(async (req, res) => {
  const page = int(req.query.page, 1, 1, 1000), size = int(req.query.size, 10, 1, 100);
  const where = ["p.status = 1"], args = [];
  const cari = str(req.query.q, 100);
  if (cari) { where.push("p.name LIKE ?"); args.push(`%${cari}%`); }
  const cat = req.query.category ? decodeId(req.query.category, "category") : null;
  if (cat) { where.push("p.id_categoryproduct = ?"); args.push(cat); }
  if (req.query.superior === "1") where.push("p.is_superior = 'y'");
  const w = where.join(" AND ");
  const [{ total }] = await q(`SELECT COUNT(*) total FROM product p WHERE ${w}`, args);
  const rows = await q(`SELECT p.*, c.name category FROM product p LEFT JOIN categoryproduct c ON c.id = p.id_categoryproduct
    WHERE ${w} ORDER BY c.roworder, p.name LIMIT ? OFFSET ?`, [...args, size, (page - 1) * size]);
  res.json({ status: 99, data: rows.map(productView), total: Number(total) });
});

exports.saveProduct = wrap(async (req, res) => {
  const b = req.body;
  const id = b.id ? decodeId(b.id, "product") : null;
  const name = str(b.name, 225).replace(/\s+/g, " ");
  const cat = decodeId(b.category_id, "category");
  if (!name || !cat) return reject(res, "Nama dan kategori wajib diisi");
  const description = String(b.description || "").trim();
  const price = Math.max(0, parseInt(b.price, 10) || 0);
  const file = (req.files || []).find((f) => f.fieldname === "image");
  const image = file ? (await media.saveImage(file, "product")).name : null;
  const slug = await uniqueSlug("product", slugify(name), id || 0);
  const vals = [cat, name, slug, description, price, bool(b.show_price) ? "y" : "n", bool(b.superior) ? "y" : "n"];
  if (id) {
    await q(`UPDATE product SET id_categoryproduct = ?, name = ?, slug = ?, description = ?, price = ?, is_pricedisplayed = ?, is_superior = ?
      ${image ? ", image = ?" : ""} WHERE id = ?`, [...vals, ...(image ? [image] : []), id]);
  } else {
    if (!image) return reject(res, "Foto produk wajib diunggah");
    await q(`INSERT INTO product (id_categoryproduct, name, slug, description, price, is_pricedisplayed, is_superior, image, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`, [...vals, image]);
  }
  res.json({ status: 99, pesan: "Produk disimpan" });
});

exports.deleteProduct = wrap(async (req, res) => {
  const id = decodeId(req.body.id, "product");
  if (!id) return reject(res, "Produk tidak ditemukan");
  await q("UPDATE product SET status = 2 WHERE id = ?", [id]);
  res.json({ status: 99, pesan: "Produk diarsipkan" });
});

/* ======================= GALERI ======================= */
const galeryView = (r) => ({
  id: encodeId(r.id, "galery"), type: isVideo(r.filename) ? "video" : "foto", url: galeryImageUrl + r.filename,
  poster: r.poster ? galeryImageUrl + r.poster : null, size: r.size, width: r.width, height: r.height,
  processing: r.status === 3,
});

exports.galery = wrap(async (req, res) => {
  const rows = await q("SELECT * FROM galery WHERE status IN (1, 3) ORDER BY roworder ASC, id DESC");
  res.json({ status: 99, data: rows.map(galeryView), max: GALERY_MAX });
});

exports.uploadGalery = wrap(async (req, res) => {
  const files = req.files || [];
  if (!files.length) return reject(res, "Pilih file dulu");
  const [{ n }] = await q("SELECT COUNT(*) n FROM galery WHERE status IN (1, 3)");
  if (n + files.length > GALERY_MAX) return reject(res, `Galeri maksimal ${GALERY_MAX} item. Sisa tempat: ${Math.max(0, GALERY_MAX - n)}. Hapus item lama dulu.`);
  await q("UPDATE galery SET roworder = roworder + ? WHERE status IN (1, 3)", [files.length]);
  let order = 1;
  for (const f of files) {
    if (media.VIDEO_EXT.test(f.originalname)) {
      // status 3 = sedang diproses; tampil di admin, belum tampil di website
      const r = await q("INSERT INTO galery (filename, filename_original, format, size, roworder, status) VALUES (?, ?, 'mp4', ?, ?, 3)", ["", "", f.size, order++]);
      const v = media.saveVideo(f, "galery", (err, out) => {
        if (err) { console.error("[galeri] konversi video gagal:", err.message); q("UPDATE galery SET status = 1, filename = filename_original WHERE id = ?", [r.insertId]); return; }
        q("UPDATE galery SET filename = ?, poster = ?, size = ?, width = ?, height = ?, status = 1 WHERE id = ?", [out.name, out.poster, out.size, out.width, out.height, r.insertId]);
      });
      await q("UPDATE galery SET filename = ?, filename_original = ? WHERE id = ?", [v.original, v.original, r.insertId]);
    } else {
      const img = await media.saveImage(f, "galery");
      await q("INSERT INTO galery (filename, format, size, width, height, roworder, status) VALUES (?, 'webp', ?, ?, ?, ?, 1)", [img.name, img.size, img.width, img.height, order++]);
    }
  }
  res.json({ status: 99, pesan: `${files.length} file ditambahkan` });
});

exports.reorderGalery = wrap(async (req, res) => {
  const ids = (Array.isArray(req.body.ids) ? req.body.ids : []).map((x) => decodeId(x, "galery")).filter(Boolean);
  for (let i = 0; i < ids.length; i++) await q("UPDATE galery SET roworder = ? WHERE id = ?", [i + 1, ids[i]]);
  res.json({ status: 99, pesan: "Urutan galeri disimpan" });
});

exports.deleteGalery = wrap(async (req, res) => {
  const id = decodeId(req.body.id, "galery");
  if (!id) return reject(res, "Item tidak ditemukan");
  await q("UPDATE galery SET status = 2 WHERE id = ?", [id]); // file tidak dihapus dari server
  res.json({ status: 99, pesan: "Item dihapus dari galeri" });
});

/* ======================= DASHBOARD ======================= */
exports.dashboard = wrap(async (req, res) => {
  const [v] = await q(`SELECT
      SUM(created_at >= CURDATE()) today,
      SUM(created_at >= CURDATE() - INTERVAL 6 DAY) week,
      SUM(created_at >= DATE_FORMAT(CURDATE(), '%Y-%m-01')) month,
      SUM(created_at >= DATE_FORMAT(CURDATE() - INTERVAL 1 MONTH, '%Y-%m-01') AND created_at < DATE_FORMAT(CURDATE(), '%Y-%m-01')) last_month,
      COUNT(*) total FROM visitors`);
  const daily = await q(`SELECT DATE(created_at) d, COUNT(*) n FROM visitors WHERE created_at >= CURDATE() - INTERVAL 29 DAY GROUP BY DATE(created_at) ORDER BY d`);
  const ua = await q("SELECT user_agent, device FROM visitors WHERE created_at >= CURDATE() - INTERVAL 29 DAY");
  const devices = { Ponsel: 0, Tablet: 0, Komputer: 0, Bot: 0 };
  for (const r of ua) {
    const s = String(r.user_agent || "");
    if (/bot|crawl|spider|slurp|preview/i.test(s)) devices.Bot++;
    else if (/ipad|tablet/i.test(s)) devices.Tablet++;
    else if (/mobi|android|iphone/i.test(s)) devices.Ponsel++;
    else devices.Komputer++;
  }
  const pages = await q(`SELECT path, COUNT(*) n FROM visitors WHERE path IS NOT NULL AND created_at >= CURDATE() - INTERVAL 29 DAY GROUP BY path ORDER BY n DESC LIMIT 8`);
  const referrers = await q(`SELECT referrer, COUNT(*) n FROM visitors WHERE referrer IS NOT NULL AND referrer <> '' AND created_at >= CURDATE() - INTERVAL 29 DAY GROUP BY referrer ORDER BY n DESC LIMIT 6`);

  // Kesehatan data
  const [h] = await q(`SELECT
      (SELECT COUNT(*) FROM news WHERE status = 1) articles,
      (SELECT COUNT(*) FROM news WHERE status = 1 AND (seo_description IS NULL OR seo_description = '')) articles_no_seo,
      (SELECT COUNT(*) FROM news WHERE status = 1 AND (keyword IS NULL OR keyword = '')) articles_no_keyword,
      (SELECT COUNT(*) FROM news WHERE status = 1 AND thumbnail NOT LIKE '%.webp') articles_heavy_image,
      (SELECT MAX(created_at) FROM news WHERE status = 1) last_article,
      (SELECT COUNT(*) FROM product WHERE status = 1) products,
      (SELECT COUNT(*) FROM product WHERE status = 1 AND (description IS NULL OR CHAR_LENGTH(description) < 30)) products_short_desc,
      (SELECT COUNT(*) FROM product WHERE status = 1 AND image NOT LIKE '%.webp') products_heavy_image,
      (SELECT COUNT(*) FROM product WHERE status = 1 AND is_superior = 'y') products_superior,
      (SELECT COUNT(*) FROM categoryproduct c WHERE c.status = 1 AND NOT EXISTS (SELECT 1 FROM product p WHERE p.id_categoryproduct = c.id AND p.status = 1)) empty_categories,
      (SELECT COUNT(*) FROM galery WHERE status IN (1, 3)) galery,
      (SELECT COALESCE(SUM(size), 0) FROM galery WHERE status = 1) galery_bytes,
      (SELECT COUNT(*) FROM galery WHERE status = 1 AND format NOT IN ('webp', 'mp4')) galery_heavy,
      (SELECT COUNT(*) FROM partner WHERE status = 1) partners,
      (SELECT COUNT(*) FROM partner WHERE status = 1 AND is_read = 0) partners_unread,
      (SELECT COUNT(*) FROM partner WHERE status = 1 AND created_at >= CURDATE() - INTERVAL 29 DAY) partners_month`);
  const health = Object.fromEntries(Object.entries(h).map(([k, x]) => [k, typeof x === "string" && /^\d+$/.test(x) ? Number(x) : x]));
  res.json({
    status: 99,
    data: {
      visitors: { today: +v.today || 0, week: +v.week || 0, month: +v.month || 0, last_month: +v.last_month || 0, total: +v.total || 0 },
      daily: daily.map((r) => ({ date: r.d, total: Number(r.n) })),
      devices, pages, referrers, health: { ...health, galery_max: GALERY_MAX },
    },
  });
});

/* ======================= MITRA ======================= */
const partnerView = (r) => ({
  id: encodeId(r.id, "partner"), name: r.name, email: r.email, phone: r.telp, city: r.country, comment: r.comment,
  created_at: r.created_at, is_read: !!r.is_read, replied_at: r.replied_at,
});

exports.partners = wrap(async (req, res) => {
  const page = int(req.query.page, 1, 1, 1000), size = int(req.query.size, 10, 1, 50);
  const where = ["status = 1"], args = [];
  const cari = str(req.query.q, 100);
  if (cari) { where.push("(name LIKE ? OR email LIKE ? OR telp LIKE ? OR country LIKE ?)"); args.push(...Array(4).fill(`%${cari}%`)); }
  if (req.query.filter === "baru") where.push("is_read = 0");
  if (req.query.filter === "belum-dibalas") where.push("replied_at IS NULL");
  if (req.query.filter === "dibalas") where.push("replied_at IS NOT NULL");
  const w = where.join(" AND ");
  const [{ total }] = await q(`SELECT COUNT(*) total FROM partner WHERE ${w}`, args);
  const rows = await q(`SELECT * FROM partner WHERE ${w} ORDER BY created_at DESC LIMIT ? OFFSET ?`, [...args, size, (page - 1) * size]);
  res.json({ status: 99, data: rows.map(partnerView), total: Number(total) });
});

exports.partnerStats = wrap(async (req, res) => {
  const [t] = await q(`SELECT COUNT(*) total, SUM(is_read = 0) unread, SUM(replied_at IS NOT NULL) replied,
      SUM(created_at >= CURDATE() - INTERVAL 29 DAY) month FROM partner WHERE status = 1`);
  const monthly = await q(`SELECT DATE_FORMAT(created_at, '%Y-%m') m, COUNT(*) n FROM partner WHERE status = 1 AND created_at >= DATE_FORMAT(CURDATE() - INTERVAL 11 MONTH, '%Y-%m-01')
    GROUP BY m ORDER BY m`);
  const cities = await q(`SELECT TRIM(LOWER(country)) city, COUNT(*) n FROM partner WHERE status = 1 AND country <> '' GROUP BY city ORDER BY n DESC LIMIT 6`);
  res.json({
    status: 99,
    data: {
      total: +t.total || 0, unread: +t.unread || 0, replied: +t.replied || 0, month: +t.month || 0,
      monthly: monthly.map((r) => ({ month: r.m, total: Number(r.n) })),
      cities: cities.map((r) => ({ city: r.city.replace(/\b\p{L}/gu, (c) => c.toUpperCase()), total: Number(r.n) })),
    },
  });
});

// Dipanggil berkala oleh admin untuk badge menu (ringan).
exports.partnerUnread = wrap(async (req, res) => {
  const [r] = await q("SELECT COUNT(*) n, MAX(id) last FROM partner WHERE status = 1 AND is_read = 0");
  res.set("Cache-Control", "no-store").json({ status: 99, unread: Number(r.n), last: r.last ? encodeId(r.last, "partner") : null });
});

exports.partnerMark = wrap(async (req, res) => {
  const id = decodeId(req.body.id, "partner");
  if (!id) return reject(res, "Data tidak ditemukan");
  const act = String(req.body.action || "");
  if (act === "read") await q("UPDATE partner SET is_read = 1 WHERE id = ?", [id]);
  else if (act === "unread") await q("UPDATE partner SET is_read = 0 WHERE id = ?", [id]);
  else if (act === "replied") await q("UPDATE partner SET is_read = 1, replied_at = COALESCE(replied_at, NOW()) WHERE id = ?", [id]);
  else if (act === "archive") await q("UPDATE partner SET status = 2 WHERE id = ?", [id]); // tidak dihapus permanen
  else return reject(res, "Aksi tidak dikenal");
  res.json({ status: 99 });
});
