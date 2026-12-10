#!/usr/bin/env node
// Rapikan data lama Remora: slug, penulis, kata kunci, SEO artikel, slug produk,
// dan optimasi gambar/video (WebP / MP4 H.264). File asli TIDAK dihapus.
//
// Hasil:
//   - file baru di IMAGES_DIR (berdampingan dengan file asli)
//   - database/data-fixes/002-rapikan-data.sql : UPDATE yang dijaga nilai lama,
//     jadi aman dijalankan di produksi setelah dibandingkan.
//   - tools/data/out/media-baru.txt : daftar file baru untuk diunggah ke server.
//
// Pakai: ENV_FILE=apps/api/.env.preview node tools/data/rapikan-data.mjs
// Butuh ffmpeg di PATH. Hanya MEMBACA database; SQL dijalankan terpisah.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const require = createRequire(path.join(root, "apps/api/package.json"));
require("dotenv").config({ path: path.resolve(root, process.env.ENV_FILE || "apps/api/.env") });
const mysql = require("mysql");

const IMAGES = process.env.IMAGES_DIR;
if (!IMAGES || !fs.existsSync(IMAGES)) throw new Error("IMAGES_DIR tidak ditemukan");
const SKIP_MEDIA = process.argv.includes("--tanpa-media");

const conn = mysql.createConnection({
  host: process.env.DB_HOST, port: +(process.env.DB_PORT || 3306), user: process.env.DB_USER,
  password: process.env.DB_PASSWORD, database: process.env.DB_NAME, charset: "utf8mb4_unicode_ci", dateStrings: true,
});
const db = {
  query: (s, a) => new Promise((ok, no) => conn.query(s, a, (e, r) => (e ? no(e) : ok([r])))),
  escape: (v) => conn.escape(v),
  end: () => new Promise((ok) => conn.end(ok)),
};

const sql = [];
const newFiles = [];
const log = { teks: 0, media: 0, dilewati: [], hilang: [] };
const q = (v) => (v === null || v === undefined ? "NULL" : db.escape(v));
function update(table, id, changes, guard) {
  const sets = Object.entries(changes).map(([k, v]) => `${k} = ${q(v)}`).join(", ");
  const where = [`id = ${q(id)}`, ...Object.entries(guard).map(([k, v]) => (v === null ? `${k} IS NULL` : `${k} = ${q(v)}`))];
  sql.push(`UPDATE ${table} SET ${sets} WHERE ${where.join(" AND ")};`);
}

// ---------- teks ----------
function slugRaw(s) {
  return String(s).normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/&/g, " dan ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
function slugify(s) {
  const x = slugRaw(s);
  return x.length <= 80 ? x : x.slice(0, 81).replace(/-[^-]*$/, "");
}
const titleCase = (s) => String(s).trim().replace(/\s+/g, " ").toLowerCase().replace(/(^|[\s\-'(])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
const cleanKeywords = (s) => {
  const seen = new Set();
  return String(s || "").split(/[,;\n]+/).map((k) => k.trim().replace(/\s+/g, " ").toLowerCase()).filter((k) => k && !seen.has(k) && seen.add(k)).join(", ");
};
const stripHtml = (h) => String(h || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const cut = (s, n) => (s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…");

// ---------- media ----------
const safeBase = (f) => path.basename(f, path.extname(f)).toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
function findSource(dir, name) {
  const plain = name.replace(/&amp;/g, "&");
  for (const n of [name, plain, plain.replace(/[:?*"<>|]/g, "_")]) {
    const p = path.join(IMAGES, dir, n);
    if (fs.existsSync(p)) return p;
  }
  return null;
}
function ff(args) {
  execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: ["ignore", "ignore", "pipe"] });
}
function probe(file) {
  try {
    const out = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0:s=x", file]).toString().trim().split("\n")[0];
    const [w, h] = out.split("x").map(Number);
    return w && h ? { w, h } : null;
  } catch { return null; }
}
// Gambar -> WebP. Mengembalikan nama file baru, atau null kalau tidak lebih kecil.
function toWebp(dir, name, maxW, quality = 80) {
  const src = findSource(dir, name);
  if (!src) { log.hilang.push(`${dir}/${name}`); return null; }
  const out = `${safeBase(name)}.webp`;
  const dst = path.join(IMAGES, dir, out);
  if (src === dst) return null;
  if (!fs.existsSync(dst)) {
    const heic = /\.hei[cf]$/i.test(src);
    const scale = `scale='min(${maxW},iw)':-2`;
    if (heic) ff(["-i", src, "-filter_complex", `[0:g:0]${scale}[o]`, "-map", "[o]", "-frames:v", "1", "-c:v", "libwebp", "-quality", String(quality), dst]);
    else ff(["-i", src, "-vf", scale, "-frames:v", "1", "-c:v", "libwebp", "-quality", String(quality), dst]);
  }
  const before = fs.statSync(src).size, after = fs.statSync(dst).size;
  if (after >= before && !/\.hei[cf]$/i.test(src)) { fs.rmSync(dst); log.dilewati.push(`${dir}/${name} (sudah kecil)`); return null; }
  newFiles.push(`${dir}/${out}`);
  log.media++;
  return { name: out, size: after, before };
}
// Video -> MP4 H.264 maks 1280px + poster WebP.
function toMp4(dir, name) {
  const src = findSource(dir, name);
  if (!src) { log.hilang.push(`${dir}/${name}`); return null; }
  const base = safeBase(name);
  const out = `${base}-web.mp4`, poster = `${base}-poster.webp`;
  const dst = path.join(IMAGES, dir, out), pdst = path.join(IMAGES, dir, poster);
  if (!fs.existsSync(dst)) ff(["-i", src, "-vf", "scale='min(1280,iw)':-2", "-c:v", "libx264", "-preset", "slow", "-crf", "28", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", dst]);
  if (!fs.existsSync(pdst)) ff(["-ss", "1", "-i", dst, "-frames:v", "1", "-vf", "scale='min(960,iw)':-2", "-c:v", "libwebp", "-quality", "75", pdst]);
  newFiles.push(`${dir}/${out}`, `${dir}/${poster}`);
  log.media++;
  return { name: out, poster, size: fs.statSync(dst).size, before: fs.statSync(src).size };
}

// ---------- artikel ----------
const [news] = await db.query("SELECT * FROM news ORDER BY id");
const usedSlugs = new Set();
for (const n of news) {
  const ch = {}, guard = {};
  let slug = slugify(n.title) || slugify(n.slug) || `artikel-${n.id}`;
  for (let i = 2; usedSlugs.has(slug); i++) slug = `${slugify(n.title)}-${i}`;
  usedSlugs.add(slug);
  if (slug !== n.slug) { ch.slug = slug; ch.slug_old = n.slug; guard.slug = n.slug; }

  const author = titleCase(n.author || "");
  if (author !== n.author) { ch.author = author; guard.author = n.author; }
  const kw = cleanKeywords(n.keyword);
  if (kw !== n.keyword) { ch.keyword = kw; guard.keyword = n.keyword; }
  const title = n.title.trim().replace(/\s+/g, " ");
  if (title !== n.title) { ch.title = title; guard.title = n.title; }
  if (!n.seo_title) { ch.seo_title = cut(title, 70); guard.seo_title = null; }
  if (!n.seo_description) {
    const d = n.description && n.description.trim().length >= 50 ? n.description.trim() : stripHtml(n.content);
    ch.seo_description = cut(d.replace(/\s+/g, " "), 160); guard.seo_description = null;
  }

  if (!SKIP_MEDIA) {
    if (n.thumbnail && !/\.webp$/i.test(n.thumbnail)) {
      const r = toWebp("news", n.thumbnail, 1200);
      if (r) { ch.thumbnail = r.name; ch.thumbnail_original = n.thumbnail; guard.thumbnail = n.thumbnail; }
    }
    // gambar di dalam isi artikel
    let content = n.content, changed = false;
    content = content.replace(/(\/images\/news\/)([^"'\s)<>]+)/g, (m, pre, file) => {
      const decoded = decodeURIComponent(file);
      if (/\.webp$/i.test(decoded)) return m;
      const r = toWebp("news", decoded, 1200);
      if (!r) return m;
      changed = true;
      return pre + r.name;
    });
    if (changed) { ch.content = content; guard.id = n.id; }
  }
  if (Object.keys(ch).length) { update("news", n.id, ch, guard); log.teks++; }
}

// ---------- produk ----------
const [products] = await db.query("SELECT * FROM product ORDER BY id");
const usedP = new Set();
for (const p of products) {
  const ch = {}, guard = {};
  const name = p.name.trim().replace(/\s+/g, " ");
  if (name !== p.name) { ch.name = name; guard.name = p.name; }
  let slug = slugify(name) || `produk-${p.id}`;
  for (let i = 2; usedP.has(slug); i++) slug = `${slugify(name)}-${i}`;
  usedP.add(slug);
  if (slug !== p.slug) { ch.slug = slug; guard.slug = p.slug; }
  if (!SKIP_MEDIA && p.image && !/\.webp$/i.test(p.image)) {
    const r = toWebp("products", p.image, 900, 82);
    if (r) { ch.image = r.name; ch.image_original = p.image; guard.image = p.image; }
  }
  if (Object.keys(ch).length) update("product", p.id, ch, guard);
}

// ---------- galeri ----------
if (!SKIP_MEDIA) {
  const [gal] = await db.query("SELECT * FROM galery ORDER BY id");
  for (const g of gal) {
    if (g.filename_original) continue;
    const isVideo = /\.(mp4|mov|m4v|webm)$/i.test(g.filename);
    const r = isVideo ? toMp4("galery", g.filename) : toWebp("galery", g.filename, 1920);
    if (!r) continue;
    const dim = probe(path.join(IMAGES, "galery", r.name));
    update("galery", g.id, {
      filename: r.name, filename_original: g.filename, poster: r.poster || null,
      format: isVideo ? "mp4" : "webp", size: r.size, width: dim?.w ?? null, height: dim?.h ?? null,
    }, { filename: g.filename });
  }
}

await db.end();
const outSql = path.join(root, "database/data-fixes/002-rapikan-data.sql");
fs.mkdirSync(path.dirname(outSql), { recursive: true });
fs.writeFileSync(outSql, [
  "-- Dibuat otomatis oleh tools/data/rapikan-data.mjs. Setiap UPDATE dijaga nilai lama,",
  "-- jadi baris yang sudah diubah orang lain tidak tersentuh. Tidak ada DELETE.",
  "SET NAMES utf8mb4;", "START TRANSACTION;", ...sql, "COMMIT;", "",
].join("\n"));
const outDir = path.join(here, "out");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "media-baru.txt"), [...new Set(newFiles)].join("\n") + "\n");
fs.writeFileSync(path.join(outDir, "laporan.json"), JSON.stringify(log, null, 2));
console.log(`UPDATE: ${sql.length}, media baru: ${new Set(newFiles).size}, file hilang: ${log.hilang.length}, dilewati: ${log.dilewati.length}`);
