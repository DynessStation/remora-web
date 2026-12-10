const { hideErr } = require("../../lib/errors");
const config = require("../../config/database");
const mysql = require("mysql");
const pool = mysql.createPool(config);
const configFungsi = require("../../config/fungsi");
global.__basedir = __dirname;
const fs = require("fs");
const path = require("path");
const productImageUrl = require("../../config/uploadfileimg").productImageUrl;
const newsImageUrl = require("../../config/uploadfileimg").newsImageUrl;

module.exports = {
	async trackVisit(req, resapp) {
		const ip = req.headers["x-forwarded-for"] || req.connection.remoteAddress;
		const userAgent = req.body.userAgent;

		const sql = `INSERT INTO visitors (ip_address, user_agent, created_at) VALUES (?, ?, NOW())`;
		pool.query(sql, [ip, userAgent], (err, result) => {
			if (err) {
				return resapp.status(500).json({pesan: "Forbidden", error: hideErr(err)});
			}
			return resapp.status(200).json({pesan: "Ok"});
		});
	},

	async getProfile(req, resapp) {
		const encValidateCategory = process.env.ENC_KEY_CATEGORY;
		const encValidateProduct = process.env.ENC_KEY_PRODUCT;
		// const id = await configFungsi.decrypt(query.id, encValidate);

		let clientDataRunningtext;
		let clientDataCategoryProduct;
		let clientDataSuperiorProduct;
		let clientDataProfile;

		const queryDataRunningText = `
      SELECT 
        text
        FROM runningtext WHERE status = 1
    `;

		const queryDataCategoryProduct = `
      SELECT
        FC_ENCRYPT(id, '${encValidateCategory}') AS id,
        name
        FROM categoryproduct WHERE status = 1
    `;

		const querySuperiorProduct = `
      SELECT
        FC_ENCRYPT(id, '${encValidateProduct}') AS id,
        name,
        CONCAT('${productImageUrl}', image) AS image,
        description,
        price,
        is_pricedisplayed
        FROM product WHERE status = 1 AND is_superior = 'y'
    `;

		const queryProfile = `
      SELECT 
          company,
          short_address,
          long_address,
          phone,
          email,
          cs_person,
          fb_url,
          ig_url,
          twitter_url,
          linkedid_url
          FROM profile
    `;

		const dataRunningText = await new Promise((resolve) => {
			pool.query(queryDataRunningText, (err, res) => {
				if (err) {
					return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
				} else {
					resolve(res);
				}
			});
		});

		if (dataRunningText.length === 0) {
			clientDataRunningtext = null;
		} else {
			clientDataRunningtext = dataRunningText[0];
		}

		const dataCategoryProduct = await new Promise((resolve) => {
			pool.query(queryDataCategoryProduct, (err, res) => {
				if (err) {
					return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
				} else {
					resolve(res);
				}
			});
		});

		if (dataCategoryProduct.length === 0) {
			clientDataCategoryProduct = null;
		} else {
			clientDataCategoryProduct = dataCategoryProduct;
		}

		const dataSuperiorProduct = await new Promise((resolve) => {
			pool.query(querySuperiorProduct, (err, res) => {
				if (err) {
					return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
				} else {
					resolve(res);
				}
			});
		});

		if (dataSuperiorProduct.length === 0) {
			clientDataSuperiorProduct = null;
		} else {
			clientDataSuperiorProduct = dataSuperiorProduct;
		}

		const dataProfile = await new Promise((resolve) => {
			pool.query(queryProfile, (err, res) => {
				if (err) {
					return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
				} else {
					resolve(res);
				}
			});
		});

		if (dataProfile.length === 0) {
			clientDataProfile = null;
		} else {
			clientDataProfile = dataProfile[0];
		}

		resapp.status(200).type("application/json; charset=utf-8").json({
			status: 99,
			clientDataRunningtext,
			clientDataCategoryProduct,
			clientDataSuperiorProduct,
			clientDataProfile,
		});
	},

	async getNews(req, resapp) {
		const encValidateNews = process.env.ENC_KEY_NEWS;
		let clientDataFeaturedNews;
		let clientDataBasicNews;

		const queryDataFeaturedNews = `
      SELECT 
        title,
        slug,
        description,
        content,
        CONCAT('${newsImageUrl}', thumbnail) AS thumbnail,
        author,
        keyword,
        created_at
        FROM news WHERE status = 1 AND is_featured = 'y' ORDER BY created_at DESC LIMIT 100
    `;

		const queryDataBasicNews = `
      SELECT 
        title,
        slug,
        description,
        content,
        CONCAT('${newsImageUrl}', thumbnail) AS thumbnail,
        author,
        keyword,
        created_at
        FROM news WHERE status = 1 AND is_featured = 'n' ORDER BY created_at DESC LIMIT 50
    `;

		const dataFeaturedNews = await new Promise((resolve) => {
			pool.query(queryDataFeaturedNews, (err, res) => {
				if (err) {
					return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
				} else {
					resolve(res);
				}
			});
		});

		if (dataFeaturedNews.length === 0) {
			clientDataFeaturedNews = null;
		} else {
			clientDataFeaturedNews = dataFeaturedNews;
		}

		const databasicNews = await new Promise((resolve) => {
			pool.query(queryDataBasicNews, (err, res) => {
				if (err) {
					return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
				} else {
					resolve(res);
				}
			});
		});

		if (databasicNews.length === 0) {
			clientDataBasicNews = null;
		} else {
			clientDataBasicNews = databasicNews;
		}

		resapp.status(200).type("application/json; charset=utf-8").json({
			status: 99,
			clientDataFeaturedNews,
			clientDataBasicNews,
		});
	},

	async getNewsBySlug(req, resapp) {
		const {slug} = req.query;
		const sql = `
			SELECT 
				id,
				title,
				slug,
				description,
				content,
				CONCAT('${newsImageUrl}', thumbnail) AS thumbnail,
				author,
				keyword,
				is_featured,
				created_at,
				status
				FROM news
				WHERE slug = ?
		`;

		if (req.headers["user-agent"].includes("WhatsApp") || req.headers["user-agent"].includes("facebook")) {
			console.log("berita dari whatsapp");
			return resapp.redirect(301, `/snap/detailberita?slug=${encodeURIComponent(slug)}`);
		}

		pool.query(sql, [slug], (err, result) => {
			if (err) return resapp.status(500).json({status: 0, pesan: "Error", error: hideErr(err)});
			if (result.length === 0) return resapp.status(404).json({status: 0, pesan: "Berita tidak ditemukan"});

			resapp.json({status: 99, data: result});
		});
	},

	async addPartner(req, resapp) {
		const {query, headers, body} = req;
		let {name, email, phone, country, comment} = body;
		const tooLong = (v, n) => v != null && String(v).length > n;
		email = String(email || "").trim();
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || tooLong(email, 200) || tooLong(name, 200) ||
			tooLong(phone, 30) || tooLong(country, 100) || tooLong(comment, 2000)) {
			return resapp.status(400).json({status: 1, pesan: "Data tidak valid. Periksa email dan panjang isian."});
		}
		const queryCheckEmail = `
      SELECT 
        id
        FROM partner WHERE status = 1 AND email = ?
    `;

		const dataEmail = await new Promise((resolve) => {
			pool.query(queryCheckEmail, [email], (err, res) => {
				if (err) {
					return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
				} else {
					resolve(res);
				}
			});
		});

		if (dataEmail.length > 0) {
			return resapp.status(200).json({status: 1, pesan: "Alamat email sudah pernah terkirim"});
		}

		await new Promise((resolve) => {
			pool.getConnection(async function (err, connection) {
				await connection.beginTransaction(async function (err) {
					if (err) {
						connection.rollback(function () {
							connection.release();
						});
						return resapp.status(500).json({
							pesan: "Ada kesalahan",
							error: hideErr(err),
						});
					} else {
						var queryTambah = "INSERT INTO partner (name, email, telp, country, comment, created_at, status) VALUES (?, ?, ?, ?, ?, NOW(), 1)";

						await new Promise((resolve) => {
							connection.query(queryTambah, [name, email, phone, country, comment], async (err, res) => {
								if (err) {
									connection.rollback(function () {
										connection.release();
									});
									return resapp.status(500).json({
										pesan: "Ada kesalahan",
										error: hideErr(err),
									});
								} else {
									resolve(true);
								}
							});
						});

						connection.commit(function (err) {
							if (err) {
								connection.rollback(function () {
									connection.release();
								});
							} else {
								connection.release();
								resolve(true);
							}
						});
					}
				});
			});
		});
		resapp.status(200).json({status: 99, pesan: `Permintaan berhasil dikirim`});
	},

	async getProductByCategory(req, resapp) {
		const query = req.query;
		const encValidateCategory = process.env.ENC_KEY_CATEGORY;
		const encValidateProduct = process.env.ENC_KEY_PRODUCT;
		let idCategory;
		let queryDataProduct;

		const queryCategory = `
      SELECT
        FC_ENCRYPT(id, '${encValidateCategory}') AS id,
        name
        FROM categoryproduct WHERE status = 1
    `;

		if (query.id === "9999") {
			queryDataProduct = `
        SELECT
        FC_ENCRYPT(id, '${encValidateProduct}') AS id,
        name,
        CONCAT('${productImageUrl}', image) AS image,
        description,
        price,
        is_pricedisplayed
        FROM product WHERE status = 1
      `;
		} else {
			idCategory = await configFungsi.decrypt(query.id, encValidateCategory);
			queryDataProduct = `
        SELECT
        FC_ENCRYPT(id, '${encValidateProduct}') AS id,
        name,
        CONCAT('${productImageUrl}', image) AS image,
        description,
        price,
        is_pricedisplayed
        FROM product WHERE status = 1 AND id_categoryproduct = ${pool.escape(idCategory)}
      `;
		}

		const dataProduct = await new Promise((resolve) => {
			pool.query(queryDataProduct, (err, res) => {
				if (err) {
					return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
				} else {
					resolve(res);
				}
			});
		});

		const dataCategoryProduct = await new Promise((resolve) => {
			pool.query(queryCategory, (err, res) => {
				if (err) {
					return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
				} else {
					resolve(res);
				}
			});
		});

		resapp.status(200).type("application/json; charset=utf-8").json({
			status: 99,
			dataproduct: dataProduct,
			datacategory: dataCategoryProduct,
		});
	},

	async getCareer(req, resapp) {
		// Tanpa ID database; gaji hanya dikirim kalau memang ditampilkan.
		const baseQuery = `
      SELECT title, description, requirement,
        IF(is_salarydisplayed = 'y', salary, NULL) AS salary, is_salarydisplayed,
        start_date AS start, end_date AS end
        FROM career WHERE status = 1 AND (end_date IS NULL OR end_date >= CURDATE()) ORDER BY start_date DESC
    `;
		const data = await new Promise((resolve) => {
			pool.query(baseQuery, (err, res) => {
				if (err) {
					return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
				} else {
					resolve(res);
				}
			});
		});
		resapp.status(200).type("application/json; charset=utf-8").json({
			status: 99,
			data,
		});
	},

	async setSitemap(req, resapp) {
		const queryData = `
      SELECT 
        title,
        slug,
        description,
        content,
        CONCAT('${newsImageUrl}', thumbnail) AS thumbnail,
        author,
        keyword,
        created_at
        FROM news WHERE status = 1 ORDER BY created_at
    `;

		const data = await new Promise((resolve) => {
			pool.query(queryData, (err, res) => {
				if (err) {
					return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
				} else {
					resolve(res);
				}
			});
		});

		resapp.header("Content-Type", "application/xml");

		const base = "https://remora.co.id/detailberita?slug=";

		let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
		xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;

		// Tambahin halaman statis
		const staticPages = ["", "about", "berita", "product", "contact", "career", "galery"];
		staticPages.forEach((page) => {
			xml += `  <url><loc>https://remora.co.id/${page}</loc></url>\n`;
		});

		// Tambahin semua detail berita
		data.forEach((item) => {
			xml += `  <url><loc>${base}${encodeURIComponent(item.slug)}</loc></url>\n`;
		});

		xml += `</urlset>`;
		resapp.send(xml);
	},
};
