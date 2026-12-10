// API publik versi baru untuk website Astro.
// Prinsip: tidak ada ID database yang keluar (pakai slug), daftar selalu berhalaman
// dengan batas ukuran, dan hanya kolom yang memang dibutuhkan website yang dikirim.
const mysql = require("mysql");
const config = require("../../config/database");
const { hideErr } = require("../../lib/errors");
const { productImageUrl, newsImageUrl, galeryImageUrl } = require("../../config/uploadfileimg");

const pool = mysql.createPool({ ...config, charset: "utf8mb4_unicode_ci" });
const q = (sql, args = []) => new Promise((ok, no) => pool.query(sql, args, (e, r) => (e ? no(e) : ok(r))));

const int = (v, def, min, max) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
};
const str = (v, max = 100) => String(v ?? "").trim().slice(0, max);
const slugify = (s) => String(s).normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
  .replace(/&/g, " dan ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const keywords = (s) => String(s || "").split(",").map((k) => k.trim()).filter(Boolean);
const fail = (res, err) => res.status(500).json({ status: 0, pesan: "Ada kesalahan", error: hideErr(err) });

const ARTICLE_COLS = `title, slug, description, CONCAT(?, thumbnail) AS thumbnail, author, keyword, created_at, is_featured`;
const toArticle = (r) => ({
  title: r.title, slug: r.slug, description: r.description, thumbnail: r.thumbnail, author: r.author,
  keywords: keywords(r.keyword), created_at: r.created_at, featured: r.is_featured === "y",
});

async function categories() {
  const rows = await q(`SELECT c.id, c.name, COUNT(p.id) AS total FROM categoryproduct c
    LEFT JOIN product p ON p.id_categoryproduct = c.id AND p.status = 1
    WHERE c.status = 1 GROUP BY c.id, c.name, c.roworder ORDER BY c.roworder, c.id`);
  return rows.map((r) => ({ _id: r.id, slug: slugify(r.name), name: r.name, total: Number(r.total) }));
}

module.exports = {
  // POST /public/visit  { path, referrer }  -> catat kunjungan halaman (tanpa cookie, IP tidak dikirim balik)
  async visit(req, res) {
    try {
      const ua = str(req.headers["user-agent"], 500);
      const p = str(req.body?.path, 255).split("?")[0] || "/";
      let ref = "";
      try { const u = new URL(str(req.body?.referrer, 500)); if (!/remora\.co\.id$|localhost/.test(u.hostname)) ref = u.hostname.replace(/^www\./, ""); } catch {}
      const device = /bot|crawl|spider|slurp|preview/i.test(ua) ? "bot" : /ipad|tablet/i.test(ua) ? "tablet" : /mobi|android|iphone/i.test(ua) ? "ponsel" : "komputer";
      // Tanpa izin cookie analitik (anon): hanya dihitung, IP & browser tidak disimpan.
      const anon = req.body?.anon !== false;
      const ip = anon ? "" : String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
      await q("INSERT INTO visitors (ip_address, user_agent, path, referrer, device, created_at) VALUES (?, ?, ?, ?, ?, NOW())",
        [ip, anon ? device : ua, p, anon ? null : ref || null, device]);
      res.json({ status: 99 });
    } catch (e) { fail(res, e); }
  },

  // GET /public/articles?page=1&size=9&q=kata&tag=kata%20kunci
  async articles(req, res) {
    try {
      const page = int(req.query.page, 1, 1, 1000);
      const size = int(req.query.size, 9, 1, 24);
      const where = ["status = 1"], args = [];
      const cari = str(req.query.q);
      if (cari) { where.push("(title LIKE ? OR description LIKE ? OR keyword LIKE ?)"); args.push(`%${cari}%`, `%${cari}%`, `%${cari}%`); }
      const tag = str(req.query.tag).toLowerCase();
      if (tag) { where.push("CONCAT(', ', LOWER(keyword), ',') LIKE ?"); args.push(`%, ${tag},%`); }
      const w = where.join(" AND ");
      const [{ total }] = await q(`SELECT COUNT(*) AS total FROM news WHERE ${w}`, args);
      const rows = await q(`SELECT ${ARTICLE_COLS} FROM news WHERE ${w} ORDER BY is_featured = 'y' DESC, created_at DESC LIMIT ? OFFSET ?`,
        [newsImageUrl, ...args, size, (page - 1) * size]);
      res.json({ status: 99, data: rows.map(toArticle), total: Number(total), page, size });
    } catch (e) { fail(res, e); }
  },

  // GET /public/article?slug=...  (slug lama -> { redirect: slugBaru })
  async article(req, res) {
    try {
      const slug = str(req.query.slug, 255);
      if (!slug) return res.status(400).json({ status: 1, pesan: "Slug wajib diisi" });
      let rows = await q(`SELECT ${ARTICLE_COLS}, content, seo_title, seo_description, updated_at FROM news WHERE status = 1 AND slug = ? LIMIT 1`, [newsImageUrl, slug]);
      if (!rows.length) {
        const old = await q(`SELECT n.slug FROM news_slug_history h JOIN news n ON n.id = h.news_id
          WHERE n.status = 1 AND h.slug IN (?, ?) ORDER BY h.id DESC LIMIT 1`, [slug, slug.replace(/-/g, " ")]);
        if (old.length) return res.json({ status: 99, redirect: old[0].slug });
        return res.status(404).json({ status: 1, pesan: "Artikel tidak ditemukan" });
      }
      const r = rows[0];
      const kws = keywords(r.keyword).map((k) => k.toLowerCase());
      let related = [];
      if (kws.length) {
        const conds = kws.map(() => "CONCAT(', ', LOWER(keyword), ',') LIKE ?").join(" OR ");
        related = await q(`SELECT ${ARTICLE_COLS} FROM news WHERE status = 1 AND slug <> ? AND (${conds}) ORDER BY created_at DESC LIMIT 4`,
          [newsImageUrl, slug, ...kws.map((k) => `%, ${k},%`)]);
      }
      if (related.length < 4) {
        const more = await q(`SELECT ${ARTICLE_COLS} FROM news WHERE status = 1 AND slug <> ? ORDER BY created_at DESC LIMIT 8`, [newsImageUrl, slug]);
        for (const m of more) if (related.length < 4 && !related.some((x) => x.slug === m.slug)) related.push(m);
      }
      res.json({
        status: 99,
        data: { ...toArticle(r), content: r.content, seo_title: r.seo_title || r.title, seo_description: r.seo_description || r.description, updated_at: r.updated_at || r.created_at },
        related: related.map(toArticle),
      });
    } catch (e) { fail(res, e); }
  },

  // GET /public/article-index  (untuk sitemap)
  async articleIndex(req, res) {
    try {
      const rows = await q("SELECT slug, COALESCE(updated_at, created_at) AS updated_at FROM news WHERE status = 1 ORDER BY created_at DESC LIMIT 1000");
      res.json({ status: 99, data: rows });
    } catch (e) { fail(res, e); }
  },

  // GET /public/keywords  -> kata kunci paling sering dipakai
  async keywords(req, res) {
    try {
      const rows = await q("SELECT keyword FROM news WHERE status = 1");
      const count = new Map();
      for (const r of rows) for (const k of keywords(r.keyword)) count.set(k.toLowerCase(), (count.get(k.toLowerCase()) || 0) + 1);
      const data = [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, int(req.query.size, 20, 1, 50)).map(([keyword, total]) => ({ keyword, total }));
      res.json({ status: 99, data });
    } catch (e) { fail(res, e); }
  },

  // GET /public/categories
  async categories(req, res) {
    try {
      res.json({ status: 99, data: (await categories()).map(({ _id, ...c }) => c) });
    } catch (e) { fail(res, e); }
  },

  // GET /public/products?category=slug&q=&superior=1
  async products(req, res) {
    try {
      const where = ["p.status = 1"], args = [];
      const cat = str(req.query.category);
      if (cat) {
        const c = (await categories()).find((x) => x.slug === cat);
        if (!c) return res.json({ status: 99, data: [] });
        where.push("p.id_categoryproduct = ?"); args.push(c._id);
      }
      const cari = str(req.query.q);
      if (cari) { where.push("p.name LIKE ?"); args.push(`%${cari}%`); }
      if (req.query.superior === "1") where.push("p.is_superior = 'y'");
      const rows = await q(`SELECT p.slug, p.name, CONCAT(?, p.image) AS image, p.description, p.price, p.is_pricedisplayed, p.is_superior, c.name AS category
        FROM product p LEFT JOIN categoryproduct c ON c.id = p.id_categoryproduct WHERE ${where.join(" AND ")} ORDER BY c.roworder, p.name LIMIT 200`,
        [productImageUrl, ...args]);
      res.json({
        status: 99,
        data: rows.map((r) => ({
          slug: r.slug, name: r.name, image: r.image, description: r.description, category: r.category,
          category_slug: r.category ? slugify(r.category) : null, superior: r.is_superior === "y",
          price: r.is_pricedisplayed === "y" ? Number(r.price) : null,
        })),
      });
    } catch (e) { fail(res, e); }
  },

  // GET /public/galery?page=1&size=12&type=foto|video
  async galery(req, res) {
    try {
      const page = int(req.query.page, 1, 1, 100);
      const size = int(req.query.size, 12, 1, 36);
      const where = ["status = 1"];
      if (req.query.type === "video") where.push("format IN ('mp4','mov','webm','m4v')");
      else if (req.query.type === "foto") where.push("format NOT IN ('mp4','mov','webm','m4v')");
      const w = where.join(" AND ");
      const [{ total }] = await q(`SELECT COUNT(*) AS total FROM galery WHERE ${w}`);
      const rows = await q(`SELECT filename, poster, format, width, height FROM galery WHERE ${w} ORDER BY roworder ASC, id DESC LIMIT ? OFFSET ?`, [size, (page - 1) * size]);
      res.json({
        status: 99, total: Number(total), page, size,
        data: rows.map((r) => {
          const video = ["mp4", "mov", "webm", "m4v"].includes(String(r.format).toLowerCase());
          return { type: video ? "video" : "foto", url: galeryImageUrl + r.filename, poster: r.poster ? galeryImageUrl + r.poster : null, width: r.width, height: r.height };
        }),
      });
    } catch (e) { fail(res, e); }
  },
};
