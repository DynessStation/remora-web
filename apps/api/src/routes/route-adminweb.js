const router = require("express").Router();
const express = require("express");
const multer = require("multer");
const path = require("path");

const { imagesDir, publicBaseUrl } = require("../config/env");
const requireAdmin = require("../middleware/requireAdmin");
const ctrlLogin = require("../controllers/adminweb/ctrl-login");
const ctrlControlPanel = require("../controllers/adminweb/ctrl-controlpanel");
const ctrlClient = require("../controllers/adminweb/ctrl-client");

const noFile = multer().none();
const anyFile = multer({ limits: { fileSize: 100 * 1024 * 1024 } }).any();

// ---------- File upload (gambar/video) ----------
// express.static menolak "../" sehingga file di luar folder images tidak bisa dibaca.
const MEDIA_EXT = /\.(jpe?g|png|gif|webp|svg|avif|mp4|mov|webm)$/i;
for (const folder of ["products", "news", "galery"]) {
	router.use(
		`/images/${folder}`,
		(req, res, next) => (MEDIA_EXT.test(req.path) ? next() : res.sendStatus(404)),
		express.static(path.join(imagesDir, folder), { fallthrough: false, maxAge: "7d", dotfiles: "deny" })
	);
}

// ---------- Login admin ----------
router.post("/adminweb/akun/login", noFile, ctrlLogin.login);

// ---------- Admin (wajib login) ----------
const admin = express.Router();
admin.use(requireAdmin);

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
admin.post("/updateproduct", noFile, ctrlControlPanel.updateProduct);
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
admin.get("/getpartner", noFile, ctrlControlPanel.getPartner);

// galeri
admin.get("/getgalery", noFile, ctrlControlPanel.getGalery);
admin.post("/addgalery", anyFile, ctrlControlPanel.addGalery);
admin.post("/deletegalery", noFile, ctrlControlPanel.deleteGalery);

router.use("/adminweb/controlpanel", admin);

// ---------- Publik (website) ----------
router.post("/client/track-visit", noFile, ctrlClient.trackVisit);
router.get("/client/profile", noFile, ctrlClient.getProfile);
router.get("/client/news", noFile, ctrlClient.getNews);
router.get("/client/newsdetail", noFile, ctrlClient.getNewsBySlug);
router.get("/client/product", noFile, ctrlClient.getProductByCategory);
router.get("/client/career", noFile, ctrlClient.getCareer);
router.get("/client/galery", noFile, ctrlControlPanel.getGalery);
router.post("/client/requestpartner", noFile, ctrlClient.addPartner);
router.get("/sitemap.xml", noFile, ctrlClient.setSitemap);

// Halaman snapshot untuk SEO / preview link berita (dipanggil lewat www.remora.co.id/snap/...)
const esc = (s) =>
	String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

router.get("/snap/detailberita", async (req, res) => {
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
