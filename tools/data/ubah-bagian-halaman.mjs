#!/usr/bin/env node
// Ubah bagian halaman jenis "html" (kode) menjadi jenis terstruktur yang bisa diisi admin tanpa kode.
// Tidak ada yang dihapus: kode lama disimpan di data._html_lama.
// Hasil: database/data-fixes/003-bagian-halaman-tanpa-kode.sql (UPDATE dijaga page slug + section_key + type='html').
// Pakai: ENV_FILE=apps/api/.env.preview node tools/data/ubah-bagian-halaman.mjs
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const require = createRequire(path.join(root, "apps/api/package.json"));
require("dotenv").config({ path: path.resolve(root, process.env.ENV_FILE || "apps/api/.env") });
const mysql = require("mysql");
const { parse } = require("node-html-parser");

const conn = mysql.createConnection({
  host: process.env.DB_HOST, port: +(process.env.DB_PORT || 3306), user: process.env.DB_USER,
  password: process.env.DB_PASSWORD, database: process.env.DB_NAME, charset: "utf8mb4_unicode_ci",
});
const query = (s, a) => new Promise((ok, no) => conn.query(s, a, (e, r) => (e ? no(e) : ok(r))));

const txt = (el) => (el ? el.text.replace(/\s+/g, " ").trim() : "");
const inner = (el) => (el ? el.innerHTML.replace(/\s+/g, " ").replace(/>\s+</g, "><").trim() : "");
const faIcon = (el) => {
  const c = el?.getAttribute("class") || "";
  const m = c.match(/\b(fa-(?!2x|3x|fw)[a-z-]+)/);
  const b = c.match(/\bbi-([a-z-]+)/);
  if (m) return /\bfab\b/.test(c) ? `${m[1]} fab` : m[1];
  if (b) return { "question-circle": "fa-circle-question", "cart-check": "fa-cart-arrow-down", "geo-alt": "fa-location-dot", "envelope": "fa-envelope", "telephone": "fa-phone" }[b[1]] || "fa-circle-question";
  return "";
};
const eyebrowOf = (root) => txt(root.querySelector("h6.text-uppercase"));

const convert = {
  slider(r) {
    return { type: "slider", data: { slides: r.querySelectorAll(".carousel-item img").map((i) => ({ image: i.getAttribute("src"), alt: "Remora kampas rem non asbestos" })) } };
  },
  features(r) {
    const cols = r.querySelectorAll(".row > div[class*=col-]");
    return {
      type: "features",
      data: {
        eyebrow: eyebrowOf(r),
        title: txt(r.querySelector("h1")) || "",
        items: cols.map((c) => ({
          icon: faIcon(c.querySelector("i")),
          title: txt(c.querySelector("h5")),
          summary: txt(c.querySelector("p.short-text") || c.querySelector(".ps-4 > p")),
          detail: inner(c.querySelector(".expand-container")),
          link: c.querySelector("a[href]")?.getAttribute("href") || "",
        })),
      },
    };
  },
  banner(r) {
    const i = r.querySelector("img");
    return { type: "image_banner", data: { image: i?.getAttribute("src") || "", alt: i?.getAttribute("alt") || "PT Remora Era Mandiri" } };
  },
  columns(r) {
    return {
      type: "columns",
      data: {
        title: txt(r.querySelector("h2")),
        columns: r.querySelectorAll(".col-lg-6").map((c) => ({ title: txt(c.querySelector("h4")), points: c.querySelectorAll("li").map((l) => ({ text: txt(l) })) })),
      },
    };
  },
  tabs(r) {
    const btns = r.querySelectorAll(".nav-pills button");
    return {
      type: "service_tabs",
      data: {
        eyebrow: eyebrowOf(r),
        items: btns.map((b) => {
          const pane = r.querySelector(b.getAttribute("data-bs-target"));
          return { icon: faIcon(b.querySelector("i")), title: txt(b.querySelector("h4")), image: pane?.querySelector("img")?.getAttribute("src") || "" };
        }),
      },
    };
  },
  partner(r) {
    const left = r.querySelector(".col-lg-6");
    return {
      type: "partner_form",
      data: {
        title: txt(left.querySelector("h1")),
        body: `<p>${inner(left.querySelector("p")).replace(/<br\s*\/?>/g, "</p><p>")}</p>`.replace(/<p>\s*<\/p>/g, ""),
        form_title: txt(r.querySelector(".bg-primary h1")) || "Gabung Mitra",
        button: txt(r.querySelector("button[type=submit]")) || "Kirim Permintaan",
      },
    };
  },
  contact(r) {
    const boxes = r.querySelectorAll(".bg-light");
    const box = (name) => boxes.find((b) => txt(b.querySelector("h5")).toLowerCase().includes(name));
    const lines = (b) => (b ? b.querySelectorAll("p").map((p) => ({ text: txt(p) })) : []);
    const ps = r.querySelectorAll(".wow > p.mb-4");
    const src = r.querySelector("iframe")?.getAttribute("src") || "";
    const q = new URL(src.replace(/&amp;/g, "&"), "https://x").searchParams.get("q") || "pt remora era mandiri";
    return {
      type: "contact",
      data: {
        eyebrow: eyebrowOf(r),
        title: txt(r.querySelector("h1")),
        whatsapp: lines(box("whatsapp")),
        emails: lines(box("email")),
        address: ps[0] ? `<p>${inner(ps[0])}</p>` : "",
        address2: ps[1] ? `<p>${inner(ps[1])}</p>` : "",
        map_query: q,
      },
    };
  },
  faq(r) {
    return {
      type: "faq",
      data: {
        title: txt(r.querySelector(".text-center h2")),
        intro: txt(r.querySelector(".text-center p")),
        items: r.querySelectorAll(".accordion-item").map((it) => ({ q: txt(it.querySelector(".accordion-button")), a: inner(it.querySelector(".accordion-body")) })),
      },
    };
  },
  cards(r) {
    return {
      type: "cards",
      data: {
        title: txt(r.querySelector(".text-center h2")),
        intro: txt(r.querySelector(".text-center p")),
        items: r.querySelectorAll(".card-body").map((c) => {
          const btn = c.querySelector("a.btn");
          btn?.remove();
          const h = c.querySelector("h5");
          const icon = faIcon(h?.querySelector("i"));
          h?.remove();
          return {
            icon,
            title: txt(h),
            body: inner(c),
            button_label: txt(btn),
            button_link: (btn?.getAttribute("href") || "").replace(/\.html$/, ""),
          };
        }),
      },
    };
  },
  text(r) {
    const c = r.querySelector(".container");
    const h = c.querySelector("h2");
    const title = txt(h);
    h?.remove();
    const body = inner(c).replace(/<h2[^>]*>/g, "<h3>").replace(/<\/h2>/g, "</h3>").replace(/ class="[^"]*"/g, "");
    return { type: "text", data: { title, body } };
  },
  message(r) {
    const h = r.querySelectorAll("h1");
    const a = r.querySelector("a.btn");
    return { type: "message", data: { big: txt(h[0]), title: "Halaman tidak ditemukan", button_label: "Kembali ke Beranda", button_link: a?.getAttribute("href") || "/" } };
  },
  about(r) {
    const right = r.querySelectorAll(".col-lg-6")[1];
    const badge = r.querySelector(".position-absolute.top-0");
    return {
      type: "about",
      data: {
        eyebrow: eyebrowOf(right),
        title: txt(right.querySelector("h1")),
        body: `<p>${inner(right.querySelector("p"))}</p>`,
        image: r.querySelector("img")?.getAttribute("src") || "",
        badge_title: txt(badge?.querySelector("h1")),
        badge_sub: txt(badge?.querySelector("h4")),
        points: right.querySelectorAll(".d-flex .ps-3").map((p) => ({ title: txt(p.querySelector("h6")), text: txt(p.querySelector("span")) })),
      },
    };
  },
};

// page slug + section_key -> cara ubah
const PLAN = {
  "home/home-10": "slider",
  "home/home-20": "features",
  "home/home-30": "banner",
  "home/home-50": "columns",
  "home/home-60": "tabs",
  "home/home-70": "partner",
  "about/about-20": "banner",
  "about/about-30": "tabs",
  "about/about-40": "columns",
  "contact/contact-20": "contact",
  "faq/faq-20": "faq",
  "help/help-20": "cards",
  "cookies/cookies-20": "text",
  "404/404-20": "message",
  "404/404-30": "about",
  "404/404-40": "features",
};

const rows = await query(`SELECT s.id, s.section_key, s.data, p.slug FROM site_section s JOIN site_page p ON p.id = s.page_id WHERE s.type = 'html'`);
const out = [
  "-- Data-fix 003: bagian halaman berupa kode HTML diubah ke jenis terstruktur (bisa diisi admin tanpa kode).",
  "-- Dibuat oleh tools/data/ubah-bagian-halaman.mjs. Tidak ada yang dihapus: kode lama tersimpan di data._html_lama.",
  "-- Jalankan setelah migrasi 001 + seed 001. Aman dijalankan ulang (hanya mengubah baris yang masih type='html').",
  "SET NAMES utf8mb4;",
  "START TRANSACTION;",
];
const report = [];
for (const r of rows) {
  const key = `${r.slug}/${r.section_key}`;
  const how = PLAN[key];
  if (!how) { report.push(`${key}: dilewati (tidak ada rencana)`); continue; }
  const old = JSON.parse(r.data || "{}");
  const dom = parse(old.html || "");
  const res = convert[how](dom);
  res.data._html_lama = old.html;
  out.push(
    `UPDATE site_section s JOIN site_page p ON p.id = s.page_id SET s.type = ${conn.escape(res.type)}, s.data = ${conn.escape(JSON.stringify(res.data))}, s.updated_at = NOW()` +
      ` WHERE p.slug = ${conn.escape(r.slug)} AND s.section_key = ${conn.escape(r.section_key)} AND s.type = 'html';`,
  );
  const summary = Object.entries(res.data).filter(([k]) => k !== "_html_lama").map(([k, v]) => `${k}=${Array.isArray(v) ? v.length + " item" : String(v).slice(0, 30)}`).join(", ");
  report.push(`${key}: html -> ${res.type} (${summary})`);
}
out.push("COMMIT;", "");
const file = path.join(root, "database/data-fixes/003-bagian-halaman-tanpa-kode.sql");
fs.writeFileSync(file, out.join("\n"));
console.log(report.join("\n"));
console.log(`\nDitulis: ${path.relative(root, file)}`);
conn.end();
