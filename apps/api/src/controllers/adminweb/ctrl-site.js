// Konten halaman website (site_page, site_section, site_setting).
// Dipakai website Astro (publik) dan menu "Halaman" di admin.
const fs = require("fs");
const path = require("path");
const mysql = require("mysql");
const { hideErr } = require("../../lib/errors");
const config = require("../../config/database");
const { imagesDir, publicBaseUrl } = require("../../config/env");

const pool = mysql.createPool(config);
const q = (sql, params = []) =>
	new Promise((resolve, reject) => pool.query(sql, params, (err, rows) => (err ? reject(err) : resolve(rows))));

const SECTION_TYPES = ["page_header", "html", "superior_products", "galery", "career_list", "slider", "features", "image_banner", "about", "columns",
	"service_tabs", "partner_form", "contact", "faq", "cards", "text", "message"];
const MAX_DATA = 300 * 1024;
const catSlug = (s) => String(s).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
	.replace(/&/g, " dan ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const parse = (s, fallback) => {
	try {
		return JSON.parse(s);
	} catch {
		return fallback;
	}
};
const fail = (res, err) => res.status(500).json({ status: 0, pesan: "Terjadi kesalahan", error: hideErr(err) });
const bad = (res, pesan) => res.status(400).json({ status: 1, pesan });
const str = (v, max) => (v == null ? null : String(v).slice(0, max));

module.exports = {
	// ---------- Publik ----------

	// Data global untuk header/footer: setting situs, running text, kategori produk.
	async getSite(req, res) {
		try {
			const [settingRows, running, categories] = await Promise.all([
				q("SELECT setting_key, value FROM site_setting"),
				q("SELECT text FROM runningtext WHERE status = 1 LIMIT 1"),
				q(`SELECT c.name FROM categoryproduct c WHERE c.status = 1
					AND EXISTS (SELECT 1 FROM product p WHERE p.id_categoryproduct = c.id AND p.status = 1) ORDER BY c.roworder ASC`),
			]);
			const settings = {};
			settingRows.forEach((r) => (settings[r.setting_key] = parse(r.value, {})));
			res.json({
				status: 99,
				data: {
					settings,
					runningText: running[0] ? running[0].text : null,
					// tanpa ID database: website memakai slug kategori
					categories: categories.map((c) => ({ slug: catSlug(c.name), name: c.name })),
				},
			});
		} catch (err) {
			fail(res, err);
		}
	},

	async getPage(req, res) {
		const slug = str(req.query.slug, 100);
		if (!slug) return bad(res, "slug wajib diisi");
		try {
			const pages = await q(
				"SELECT id, slug, name, title, meta_description, keywords, og_title, og_description, og_image, updated_at FROM site_page WHERE slug = ? AND status = 1",
				[slug]
			);
			if (!pages.length) return res.status(404).json({ status: 1, pesan: "Halaman tidak ditemukan" });
			const sections = await q(
				"SELECT section_key, label, type, data FROM site_section WHERE page_id = ? AND status = 1 ORDER BY roworder ASC, id ASC",
				[pages[0].id]
			);
			const { id, ...page } = pages[0];
			res.json({
				status: 99,
				data: { page, sections: sections.map((s) => ({ ...s, data: parse(s.data, {}) })) },
			});
		} catch (err) {
			fail(res, err);
		}
	},

	// Daftar halaman aktif (untuk sitemap).
	async getSitePages(req, res) {
		try {
			const rows = await q("SELECT slug, name, updated_at FROM site_page WHERE status = 1 ORDER BY id ASC");
			res.json({ status: 99, data: rows });
		} catch (err) {
			fail(res, err);
		}
	},

	// ---------- Admin ----------

	async adminListPages(req, res) {
		try {
			const rows = await q(
				`SELECT p.id, p.slug, p.name, p.title, p.status, p.updated_at,
				 (SELECT COUNT(*) FROM site_section s WHERE s.page_id = p.id) AS sections
				 FROM site_page p ORDER BY p.id ASC`
			);
			res.json({ status: 99, data: rows });
		} catch (err) {
			fail(res, err);
		}
	},

	async adminGetPage(req, res) {
		const id = Number(req.query.id);
		if (!Number.isInteger(id)) return bad(res, "id tidak valid");
		try {
			const pages = await q("SELECT * FROM site_page WHERE id = ?", [id]);
			if (!pages.length) return res.status(404).json({ status: 1, pesan: "Halaman tidak ditemukan" });
			const sections = await q(
				"SELECT id, section_key, label, type, data, roworder, status, updated_at FROM site_section WHERE page_id = ? ORDER BY roworder ASC, id ASC",
				[id]
			);
			res.json({
				status: 99,
				data: { page: pages[0], sections: sections.map((s) => ({ ...s, data: parse(s.data, {}) })) },
			});
		} catch (err) {
			fail(res, err);
		}
	},

	async adminUpdatePage(req, res) {
		const b = req.body || {};
		const id = Number(b.id);
		if (!Number.isInteger(id)) return bad(res, "id tidak valid");
		if (!b.title || !String(b.title).trim()) return bad(res, "Judul halaman wajib diisi");
		try {
			await q(
				`UPDATE site_page SET name = COALESCE(?, name), title = ?, meta_description = ?, keywords = ?,
				 og_title = ?, og_description = ?, og_image = ?, status = ?, updated_at = NOW() WHERE id = ?`,
				[
					str(b.name, 150),
					str(b.title, 255),
					str(b.meta_description, 1000),
					str(b.keywords, 1000),
					str(b.og_title, 255),
					str(b.og_description, 1000),
					str(b.og_image, 500),
					b.status === 0 || b.status === "0" ? 0 : 1,
					id,
				]
			);
			res.json({ status: 99, pesan: "Halaman disimpan" });
		} catch (err) {
			fail(res, err);
		}
	},

	// Buat (tanpa id) atau ubah (dengan id) satu bagian halaman.
	async adminSaveSection(req, res) {
		const b = req.body || {};
		if (!SECTION_TYPES.includes(b.type)) return bad(res, "Jenis bagian tidak dikenal");
		// Kode HTML bebas hanya boleh diubah superadmin (mencegah skrip berbahaya dari akun lain).
		if (b.type === "html" && req.account?.role !== "superadmin") return bad(res, "Bagian kode HTML hanya bisa diubah Super admin");
		const data = typeof b.data === "string" ? parse(b.data, null) : b.data;
		if (!data || typeof data !== "object" || Array.isArray(data)) return bad(res, "Isi bagian tidak valid");
		const json = JSON.stringify(data);
		if (json.length > MAX_DATA) return bad(res, "Isi bagian terlalu besar");
		const label = str(b.label, 150) || b.type;
		const status = b.status === 0 || b.status === "0" ? 0 : 1;
		try {
			if (b.id) {
				const id = Number(b.id);
				if (!Number.isInteger(id)) return bad(res, "id tidak valid");
				await q("UPDATE site_section SET label = ?, type = ?, data = ?, status = ?, updated_at = NOW() WHERE id = ?", [
					label,
					b.type,
					json,
					status,
					id,
				]);
				await q("UPDATE site_page SET updated_at = NOW() WHERE id = (SELECT page_id FROM site_section WHERE id = ?)", [id]);
				return res.json({ status: 99, pesan: "Bagian disimpan", id });
			}
			const pageId = Number(b.page_id);
			if (!Number.isInteger(pageId)) return bad(res, "page_id tidak valid");
			const [{ maxOrder }] = await q("SELECT COALESCE(MAX(roworder), 0) AS maxOrder FROM site_section WHERE page_id = ?", [pageId]);
			const r = await q(
				"INSERT INTO site_section (page_id, section_key, label, type, data, roworder, status, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())",
				[pageId, `s${Date.now()}`, label, b.type, json, maxOrder + 10, status]
			);
			await q("UPDATE site_page SET updated_at = NOW() WHERE id = ?", [pageId]);
			res.json({ status: 99, pesan: "Bagian ditambahkan", id: r.insertId });
		} catch (err) {
			fail(res, err);
		}
	},

	async adminDeleteSection(req, res) {
		const id = Number((req.body || {}).id);
		if (!Number.isInteger(id)) return bad(res, "id tidak valid");
		try {
			await q("DELETE FROM site_section WHERE id = ?", [id]);
			res.json({ status: 99, pesan: "Bagian dihapus" });
		} catch (err) {
			fail(res, err);
		}
	},

	// ids: urutan baru id bagian dalam satu halaman.
	async adminReorderSections(req, res) {
		const ids = (req.body || {}).ids;
		if (!Array.isArray(ids) || !ids.every((x) => Number.isInteger(Number(x)))) return bad(res, "ids tidak valid");
		try {
			await Promise.all(ids.map((id, i) => q("UPDATE site_section SET roworder = ? WHERE id = ?", [(i + 1) * 10, Number(id)])));
			res.json({ status: 99, pesan: "Urutan disimpan" });
		} catch (err) {
			fail(res, err);
		}
	},

	async adminGetSettings(req, res) {
		try {
			const rows = await q("SELECT setting_key, value, updated_at FROM site_setting");
			const data = {};
			rows.forEach((r) => (data[r.setting_key] = parse(r.value, {})));
			res.json({ status: 99, data });
		} catch (err) {
			fail(res, err);
		}
	},

	async adminSaveSettings(req, res) {
		const b = req.body || {};
		const key = str(b.key, 100) || "site";
		const value = typeof b.value === "string" ? parse(b.value, null) : b.value;
		if (!value || typeof value !== "object") return bad(res, "Isi pengaturan tidak valid");
		const json = JSON.stringify(value);
		if (json.length > MAX_DATA) return bad(res, "Isi pengaturan terlalu besar");
		try {
			await q(
				"INSERT INTO site_setting (setting_key, value, updated_at) VALUES (?, ?, NOW()) ON DUPLICATE KEY UPDATE value = VALUES(value), updated_at = NOW()",
				[key, json]
			);
			res.json({ status: 99, pesan: "Pengaturan disimpan" });
		} catch (err) {
			fail(res, err);
		}
	},

	// Upload gambar untuk konten halaman. Mengembalikan URL publiknya.
	async adminUploadImage(req, res) {
		const file = (req.files || [])[0];
		if (!file) return bad(res, "File gambar wajib diisi");
		try {
			// Otomatis dikecilkan (maks 1920 px) dan diubah ke WebP.
			const img = await require("../../lib/media").saveImage(file, "page");
			res.json({ status: 99, url: `${publicBaseUrl}/images/pages/${img.name}`, width: img.width, height: img.height });
		} catch (err) {
			if (err.status) return bad(res, err.message);
			fail(res, err);
		}
	},
};
