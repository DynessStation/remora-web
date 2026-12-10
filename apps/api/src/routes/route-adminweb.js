const router = require("express").Router();
const express = require("express");
const multer = require("multer");
const path = require("path");

const { imagesDir, publicBaseUrl } = require("../config/env");
const requireAdmin = require("../middleware/requireAdmin");
const rateLimit = require("../middleware/rateLimit");

const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, message: "Terlalu banyak percobaan login. Coba lagi 15 menit lagi." });
const partnerLimit = rateLimit({ windowMs: 60 * 60 * 1000, max: 5, message: "Permintaan terlalu sering. Coba lagi nanti." });
const visitLimit = rateLimit({ windowMs: 60 * 1000, max: 30 });
const ctrlAccount = require("../controllers/adminweb/ctrl-account");
const ctrlControlPanel = require("../controllers/adminweb/ctrl-controlpanel");
const ctrlClient = require("../controllers/adminweb/ctrl-client");
const ctrlSite = require("../controllers/adminweb/ctrl-site");
const ctrlPublic = require("../controllers/adminweb/ctrl-public");
const v2 = require("../controllers/adminweb/ctrl-admin2");
const publicLimit = rateLimit({ windowMs: 60 * 1000, max: 120 });

const noFile = multer().none();
// Hanya gambar & video yang boleh di-upload.
const UPLOAD_EXT = /\.(jpe?g|png|gif|webp|avif|heic|heif|mp4|mov|m4v|webm)$/i;
const UPLOAD_MIME = /^(image\/(jpeg|png|gif|webp|avif|heic|heif)|video\/(mp4|quicktime|webm|x-m4v)|application\/octet-stream)$/;
const anyFile = multer({
	limits: { fileSize: 100 * 1024 * 1024, files: 10 },
	fileFilter: (req, file, cb) => {
		if (UPLOAD_EXT.test(file.originalname) && UPLOAD_MIME.test(file.mimetype)) return cb(null, true);
		const err = new Error("Jenis file tidak diizinkan. Gunakan JPG, PNG, WEBP, GIF, MP4, MOV, atau WEBM.");
		err.status = 400;
		cb(err);
	},
}).any();

// ---------- File upload (gambar/video) ----------
// express.static menolak "../" sehingga file di luar folder images tidak bisa dibaca.
const MEDIA_EXT = /\.(jpe?g|png|gif|webp|svg|avif|mp4|mov|webm)$/i;
for (const folder of ["products", "news", "galery", "pages"]) {
	router.use(
		`/images/${folder}`,
		(req, res, next) => (MEDIA_EXT.test(req.path) ? next() : res.sendStatus(404)),
		express.static(path.join(imagesDir, folder), { fallthrough: false, maxAge: "7d", dotfiles: "deny" })
	);
}

// ---------- Login admin ----------
router.post("/adminweb/akun/login", loginLimit, noFile, ctrlAccount.login);

// ---------- Admin (wajib login) ----------
const admin = express.Router();
admin.use(requireAdmin);
const asAdmin = requireAdmin.role("admin");
const asSuper = requireAdmin.role("superadmin");

// Akun
admin.get("/me", ctrlAccount.me);
admin.post("/me/password", noFile, ctrlAccount.changeOwnPassword);
admin.get("/accounts", asSuper, ctrlAccount.list);
admin.post("/accounts/create", asSuper, noFile, ctrlAccount.create);
admin.post("/accounts/update", asSuper, noFile, ctrlAccount.update);
admin.post("/accounts/password", asSuper, noFile, ctrlAccount.resetPassword);

// Admin v2 (ID terenkripsi, unggahan otomatis dikecilkan)
admin.get("/v2/dashboard", v2.dashboard);
admin.get("/v2/articles", v2.articles);
admin.get("/v2/article", v2.article);
admin.post("/v2/article/save", anyFile, v2.saveArticle);
admin.post("/v2/article/delete", noFile, v2.deleteArticle);
admin.post("/v2/article/image", anyFile, v2.articleImage);
admin.get("/v2/keywords", v2.keywords);
admin.get("/v2/categories", v2.categories);
admin.post("/v2/category/save", noFile, v2.saveCategory);
admin.post("/v2/category/reorder", v2.reorderCategories);
admin.get("/v2/products", v2.products);
admin.post("/v2/product/save", anyFile, v2.saveProduct);
admin.post("/v2/product/delete", noFile, v2.deleteProduct);
admin.get("/v2/galery", v2.galery);
admin.post("/v2/galery/upload", anyFile, v2.uploadGalery);
admin.post("/v2/galery/reorder", v2.reorderGalery);
admin.post("/v2/galery/delete", noFile, v2.deleteGalery);
admin.get("/v2/partners", asAdmin, v2.partners);
admin.get("/v2/partners/stats", asAdmin, v2.partnerStats);
admin.get("/v2/partners/unread", asAdmin, v2.partnerUnread);
admin.post("/v2/partners/mark", asAdmin, noFile, v2.partnerMark);

// running text
admin.get("/getrunningtext", noFile, ctrlControlPanel.getRunningText);
admin.post("/updaterunningtext", noFile, ctrlControlPanel.updateRunningText);

// kategori & produk
admin.get("/getcategoryproduct", noFile, ctrlControlPanel.getCategoryProduct);
admin.get("/getcategoryproductbyid", noFile, ctrlControlPanel.getCategoryProductById);
admin.post("/updatecategoryproduct", noFile, ctrlControlPanel.updateCategoryProduct);
admin.post("/addcategoryproduct", noFile, ctrlControlPanel.addCategoryProduct);
admin.get("/getproduct", noFile, ctrlControlPanel.getProduct);
admin.get("/getproductbyid", noFile, ctrlControlPanel.getProductById);
admin.post("/updateproduct", anyFile, ctrlControlPanel.updateProduct);
admin.post("/addproduct", anyFile, ctrlControlPanel.addProduct);
admin.post("/deleteproduct", noFile, ctrlControlPanel.deleteProduct);

// berita
admin.get("/getnews", noFile, ctrlControlPanel.getNews);
admin.get("/getnewsbyid", noFile, ctrlControlPanel.getNewsById);
admin.post("/addnews", anyFile, ctrlControlPanel.addNews);
admin.post("/updatenews", anyFile, ctrlControlPanel.updateNews);
admin.post("/deletenews", noFile, ctrlControlPanel.deleteNews);
admin.post("/uploadnewsimg", anyFile, ctrlControlPanel.uploadNewsImg);

// statistik pengunjung
admin.get("/visitorstats", noFile, ctrlControlPanel.getVisitorStats);
admin.get("/recentvisitors", noFile, ctrlControlPanel.getRecentVisitors);

// partner (berisi data pribadi)
admin.get("/getpartner", asAdmin, noFile, ctrlControlPanel.getPartner);

// galeri
admin.get("/getgalery", noFile, ctrlControlPanel.getGalery);
admin.post("/addgalery", anyFile, ctrlControlPanel.addGalery);
admin.post("/deletegalery", noFile, ctrlControlPanel.deleteGalery);

// konten halaman website
admin.get("/site/pages", ctrlSite.adminListPages);
admin.get("/site/page", ctrlSite.adminGetPage);
admin.post("/site/page", ctrlSite.adminUpdatePage);
admin.post("/site/section", ctrlSite.adminSaveSection);
admin.post("/site/section/delete", ctrlSite.adminDeleteSection);
admin.post("/site/section/reorder", ctrlSite.adminReorderSections);
admin.get("/site/settings", ctrlSite.adminGetSettings);
admin.post("/site/settings", asAdmin, ctrlSite.adminSaveSettings);
admin.post("/site/upload", anyFile, ctrlSite.adminUploadImage);

router.use("/adminweb/controlpanel", admin);

// ---------- Publik (website) ----------
// Endpoint lama (mengirim ID database terenkripsi & semua kolom). Website baru memakai /public.
// Matikan dengan LEGACY_CLIENT_API=0 setelah website baru live di produksi.
const legacyOn = () => process.env.LEGACY_CLIENT_API !== "0";
const legacy = (req, res, next) => (legacyOn() ? next() : res.status(410).json({ status: 0, pesan: "Endpoint sudah tidak dipakai" }));
router.post("/client/track-visit", legacy, visitLimit, noFile, ctrlClient.trackVisit);
router.get("/client/profile", legacy, noFile, ctrlClient.getProfile);
router.get("/client/news", legacy, noFile, ctrlClient.getNews);
router.get("/client/newsdetail", legacy, noFile, ctrlClient.getNewsBySlug);
router.get("/client/product", legacy, noFile, ctrlClient.getProductByCategory);
router.get("/client/career", noFile, ctrlClient.getCareer);
router.get("/client/galery", legacy, noFile, ctrlControlPanel.getGalery);
router.get("/client/site", ctrlSite.getSite);
router.get("/client/page", ctrlSite.getPage);
router.get("/client/sitepages", ctrlSite.getSitePages);
router.post("/client/requestpartner", partnerLimit, noFile, ctrlClient.addPartner);
router.get("/sitemap.xml", noFile, ctrlClient.setSitemap);

// ---------- Publik v2 (website Astro): tanpa ID database, selalu berhalaman ----------
const pub = express.Router();
pub.use(publicLimit, noFile, (req, res, next) => { res.set("Cache-Control", "public, max-age=60"); next(); });
pub.post("/visit", visitLimit, ctrlPublic.visit);
pub.get("/articles", ctrlPublic.articles);
pub.get("/article", ctrlPublic.article);
pub.get("/article-index", ctrlPublic.articleIndex);
pub.get("/keywords", ctrlPublic.keywords);
pub.get("/categories", ctrlPublic.categories);
pub.get("/products", ctrlPublic.products);
pub.get("/galery", ctrlPublic.galery);
router.use("/public", pub);

// Halaman snapshot untuk SEO / preview link berita (dipanggil lewat www.remora.co.id/snap/...)
const esc = (s) =>
	String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

router.get("/snap/detailberita", legacy, async (req, res) => {
	const slug = req.query.slug;
	if (!slug) return res.status(400).send("Missing slug");

	try {
		const response = await fetch(`${publicBaseUrl}/client/newsdetail?slug=${encodeURIComponent(slug)}`);
		const result = await response.json();
		const data = result.data?.[0];
		if (!data || !data.title) return res.status(404).send("Berita tidak ditemukan");

		const target = `https://remora.co.id/detailberita?slug=${encodeURIComponent(slug)}`;
		res.type("html").send(`<!DOCTYPE html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <title>${esc(data.title)}</title>
    <meta name="description" content="${esc(data.description || data.title)}" />
    <meta property="og:title" content="${esc(data.title)}" />
    <meta property="og:description" content="${esc(data.description)}" />
    <meta property="og:image" content="${esc(data.thumbnail)}" />
    <meta name="robots" content="index, follow" />
    <meta name="keywords" content="r-brake, kampas ganda, CVT, kampas mobil, motor, r-brake non-asbestos, berita, berita kampas rem, rem cikarang, berita kampas, kampas rem, kampas rem non-asbestos, produsen kampas rem, rem kendaraan, kampas rem Indonesia, kampas rem truk, rem non asbestos" />
    <meta name="author" content="PT. Remora Era Mandiri" />
    <link rel="canonical" href="https://remora.co.id/snap/detailberita?slug=${encodeURIComponent(slug)}" />
    <link href="https://remora.co.id/favicon.ico" rel="icon" />
  </head>
  <body>
    <script>window.location.href = ${JSON.stringify(target)};</script>
  </body>
</html>`);
	} catch (err) {
		console.error("SEO SNAP ERROR:", err);
		res.status(500).send("Internal Server Error");
	}
});

module.exports = router;
