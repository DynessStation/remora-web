const { hideErr } = require("../../lib/errors");
const config = require("../../config/database");
const mysql = require("mysql");
const pool = mysql.createPool(config);
const configFungsi = require("../../config/fungsi");
const IMAGES_DIR = require("../../config/env").imagesDir;
const fs = require("fs");
const path = require("path");
const productImageUrl = require("../../config/uploadfileimg").productImageUrl;
const newsImageUrl = require("../../config/uploadfileimg").newsImageUrl;
const galeryImageUrl = require("../../config/uploadfileimg").galeryImageUrl;

pool.on("error", (err) => {
	console.error(err);
});

module.exports = {
	/////////////running text/////////////////
	async getRunningText(req, resapp) {
		const encValidate = process.env.ENC_KEY_ADMIN;
		const baseQuery = `
      SELECT 
        FC_ENCRYPT(id, '${encValidate}') AS id,
        text,
        updated_at,
        status
        FROM runningtext 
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

	async updateRunningText(req, resapp) {
		const {query, headers, body} = req;
		const encValidate = process.env.ENC_KEY_ADMIN;
		const id = await configFungsi.decrypt(body.id, encValidate);
		const text = body.text;
		const status = body.status;
		//Update data
		await new Promise((resolve) => {
			pool.getConnection(async function (err, connection) {
				await connection.beginTransaction(async function (err) {
					if (err) {
						connection.rollback(function () {
							connection.release();
						});
						return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
					} else {
						let queryUpdate;
						queryUpdate = `
              UPDATE runningtext 
              SET text = ${pool.escape(text)}, updated_at = NOW(), status = ${pool.escape(status)}
              WHERE id = ${pool.escape(id)}
            `;
						connection.query(queryUpdate, async (err, res) => {
							if (err) {
								connection.rollback(function () {
									connection.release();
								});
								return resapp.status(500).json({pesan: "Kesalahan data", error: hideErr(err)});
							} else {
								connection.commit(function (err) {
									if (err) {
										connection.rollback(function () {
											connection.release();
										});
										return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
									} else {
										connection.release();
										resolve(true);
									}
								});
							}
						});
					}
				});
			});
		});

		resapp.status(200).json({status: 99, pesan: `Data sukses diperbarui`});
	},

	/////////////category product/////////////////
	async getCategoryProduct(req, resapp) {
		const encValidate = process.env.ENC_KEY_CATEGORY;
		const baseQuery = `
      SELECT 
        FC_ENCRYPT(id, '${encValidate}') AS id,
        name,
        roworder
        FROM categoryproduct WHERE status = 1 ORDER BY roworder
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

	async getCategoryProductById(req, resapp) {
		const {query, headers, body} = req;
		const encValidate = process.env.ENC_KEY_CATEGORY;
		const id = await configFungsi.decrypt(query.id, encValidate);
		const baseQuery = `
      SELECT 
        FC_ENCRYPT(id, '${encValidate}') AS id,
        name,
        roworder
        FROM categoryproduct WHERE status = 1 AND id = ${pool.escape(id)}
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

		if (data.length === 0) {
			return resapp.status(200).type("application/json; charset=utf-8").json({
				status: 1,
				pesan: "Data tidak ditemukan",
			});
		}
		resapp.status(200).type("application/json; charset=utf-8").json({
			status: 99,
			data,
		});
	},

	async updateCategoryProduct(req, resapp) {
		const {query, headers, body} = req;
		const encValidate = process.env.ENC_KEY_CATEGORY;
		const id = await configFungsi.decrypt(body.id, encValidate);
		const {name, roworder} = body;
		let oldRoworder;
		let maxRowOrder;

		const queryCheckId = `
      SELECT 
        id,
        roworder
        FROM categoryproduct WHERE status = 1 AND id = ${pool.escape(id)}
    `;

		const queryMaxroworder = `
      SELECT 
        MAX(roworder) AS maxroworder
        FROM categoryproduct WHERE status = 1
    `;

		const queryRowOrder = `
      SELECT 
        id
        FROM categoryproduct WHERE status = 1 AND roworder = ${pool.escape(roworder)}
    `;

		const dataId = await new Promise((resolve) => {
			pool.query(queryCheckId, (err, res) => {
				if (err) {
					return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
				} else {
					resolve(res);
				}
			});
		});

		if (dataId.length === 0) {
			return resapp.status(200).json({status: 1, pesan: `Data tidak ditemukan`});
		} else {
			oldRoworder = dataId[0].roworder;
		}

		const dataMaxRowOrder = await new Promise((resolve) => {
			pool.query(queryMaxroworder, (err, res) => {
				if (err) {
					return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
				} else {
					resolve(res);
				}
			});
		});

		if (dataMaxRowOrder.length === 0) {
			maxRowOrder = 0;
		} else {
			maxRowOrder = dataMaxRowOrder[0].maxroworder;
		}

		if (roworder > maxRowOrder) {
			return resapp.status(200).json({status: 2, pesan: `Baris urutan maksimal ${maxRowOrder}`});
		}

		const dataRowOrder = await new Promise((resolve) => {
			pool.query(queryRowOrder, (err, res) => {
				if (err) {
					return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
				} else {
					resolve(res[0]);
				}
			});
		});

		//Update data
		await new Promise((resolve) => {
			pool.getConnection(async function (err, connection) {
				await connection.beginTransaction(async function (err) {
					if (err) {
						connection.rollback(function () {
							connection.release();
						});
						return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
					} else {
						const queryUpdateRowOrder = `
              UPDATE categoryproduct 
              SET roworder = ${pool.escape(oldRoworder)}
              WHERE id = ${pool.escape(dataRowOrder.id)} AND status = 1
            `;

						await new Promise((resolve) => {
							connection.query(queryUpdateRowOrder, async (err, res) => {
								if (err) {
									connection.rollback(function () {
										connection.release();
									});
									console.log(err);
									return resapp.status(500).json({
										pesan: "Ada kesalahan",
										error: hideErr(err),
									});
								} else {
									resolve(true);
								}
							});
						});

						const queryUpdateData = `
              UPDATE categoryproduct
              SET name = ${pool.escape(name)}, roworder = ${pool.escape(roworder)} 
              WHERE id = ${pool.escape(id)} AND status = 1
            `;

						await new Promise((resolve) => {
							connection.query(queryUpdateData, async (err, res) => {
								if (err) {
									connection.rollback(function () {
										connection.release();
									});
									console.log(err);
									return resapp.status(500).json({
										pesan: "Ada kesalahan",
										error: hideErr(err),
									});
								} else {
									resolve(true);
								}
							});
						});

						await connection.commit(function (err) {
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

		resapp.status(200).json({status: 99, pesan: `Data sukses diperbarui`});
	},

	async addCategoryProduct(req, resapp) {
		const {query, headers, body} = req;
		let {name} = body;
		let maxRowOrder;

		const queryMaxroworder = `
      SELECT 
        MAX(roworder) AS maxroworder
        FROM categoryproduct WHERE status = 1
    `;

		const dataMaxRowOrder = await new Promise((resolve) => {
			pool.query(queryMaxroworder, (err, res) => {
				if (err) {
					return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
				} else {
					resolve(res);
				}
			});
		});

		if (dataMaxRowOrder.length === 0) {
			maxRowOrder = 1;
		} else {
			maxRowOrder = dataMaxRowOrder[0].maxroworder + 1;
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
						var queryTambah = "INSERT INTO categoryproduct (name, roworder, status) VALUES (?, ?, 1)";

						await new Promise((resolve) => {
							connection.query(queryTambah, [name, maxRowOrder], async (err, res) => {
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

		resapp.status(200).json({status: 99, pesan: `Data sukses ditambah`});
	},

	async deleteCategoryProduct(req, resapp) {
		const {query, headers, body} = req;
		const encValidate = process.env.ENC_KEY_CATEGORY;
		const id = await configFungsi.decrypt(body.id, encValidate);
		// ...
	},

	/////////////product/////////////////
	async getProduct(req, resapp) {
		const {query, headers, body} = req;
		const encValidateCategoryProduct = process.env.ENC_KEY_CATEGORY;
		const encValidateProduct = process.env.ENC_KEY_PRODUCT;
		let {halaman, cari, totaltampil} = query;
		halaman = isNaN(halaman) || halaman === "" ? 1 : parseInt(halaman);
		totaltampil = isNaN(totaltampil) || totaltampil === "" ? 10 : parseInt(totaltampil);

		const baseQuery = `
      SELECT 
        FC_ENCRYPT(cp.id, '${encValidateCategoryProduct}') AS idcategoryproduct,
        FC_ENCRYPT(p.id, '${encValidateProduct}') AS idproduct,
        cp.name AS categoryproduct,
        p.name,
        CONCAT('${productImageUrl}', p.image) AS image,
        p.description,
        p.price,
        p.is_pricedisplayed,
        p.is_superior
        FROM product p
        LEFT JOIN categoryproduct cp ON cp.id = p.id_categoryproduct AND cp.status = 1
        WHERE p.status = 1
    `;

		// Berdasarkan pencarian
		let queryTotal, paramTotal, queryList, paramList;
		const length = parseInt(totaltampil);
		const start = (parseInt(halaman) - 1) * length;

		if (!cari) {
			queryTotal = `SELECT COUNT(id) AS total FROM product WHERE status = 1`;
			paramTotal = [];
		} else {
			queryTotal = `
        SELECT COUNT(id) AS total 
        FROM product 
        WHERE 
        status = 1 
        AND (name LIKE CONCAT('%', TRIM(?), '%') ESCAPE '!')
        `;
			paramTotal = [cari];
		}

		const dataTotal = await new Promise((resolve) => {
			pool.query(queryTotal, paramTotal, (err, res) => {
				if (err) {
					return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
				} else {
					resolve(res[0].total);
				}
			});
		});

		if (dataTotal === null) return;

		const total = dataTotal;
		if (halaman > Math.ceil(total / length) && total !== 0) {
			return resapp.status(200).json({status: 2, pesan: "Memperbarui halaman"});
		}

		if (!cari) {
			queryList = `${baseQuery} ORDER BY p.id DESC LIMIT ?, ?`;
			paramList = [start, length];
		} else {
			queryList = `
        ${baseQuery}
        AND (p.name LIKE CONCAT('%', TRIM(?), '%') ESCAPE '!') 
        ORDER BY p.id DESC LIMIT ?, ?`;
			paramList = [cari, start, length];
		}

		const data = await new Promise((resolve) => {
			pool.query(queryList, paramList, (err, res) => {
				if (err) {
					return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
				} else {
					resolve(res);
				}
			});
		});

		const totaldata = data.length;
		const pagerows = Math.ceil(total / length);
		resapp.status(200).type("application/json; charset=utf-8").json({
			status: 99,
			data,
			total,
			totaldata,
			length,
			start,
			pagerows,
		});
	},

	async getProductById(req, resapp) {
		const {query, headers, body} = req;
		const encValidateCategoryProduct = process.env.ENC_KEY_CATEGORY;
		const encValidateProduct = process.env.ENC_KEY_PRODUCT;
		const id = await configFungsi.decrypt(query.id, encValidateProduct);
		const baseQuery = `
      SELECT 
        FC_ENCRYPT(cp.id, '${encValidateCategoryProduct}') AS idcategoryproduct,
        FC_ENCRYPT(p.id, '${encValidateProduct}') AS idproduct,
        cp.name AS categoryproduct,
        p.name,
        CONCAT('${productImageUrl}', p.image) AS image,
        p.description,
        p.price,
        p.is_pricedisplayed,
        p.is_superior
        FROM product p
        LEFT JOIN categoryproduct cp ON cp.id = p.id_categoryproduct AND cp.status = 1
        WHERE p.status = 1 AND p.id = ${pool.escape(id)}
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

		if (data.length === 0) {
			return resapp.status(200).type("application/json; charset=utf-8").json({
				status: 1,
				pesan: "Data tidak ditemukan",
			});
		}
		resapp.status(200).type("application/json; charset=utf-8").json({
			status: 99,
			data,
		});
	},

	async updateProduct(req, resapp) {
		const {query, headers, body} = req;
		const encValidateCategoryProduct = process.env.ENC_KEY_CATEGORY;
		const encValidateProduct = process.env.ENC_KEY_PRODUCT;
		const idcategoryproduct = await configFungsi.decrypt(body.idcategoryproduct, encValidateCategoryProduct);
		const idproduct = await configFungsi.decrypt(body.idproduct, encValidateProduct);
		const {name, description, price, is_pricedisplayed, is_superior} = body;
		// Gambar baru opsional saat edit produk.
		let newImage = null;
		const upImage = req.files && req.files[0];
		if (upImage) {
			newImage = "remora_product_" + Date.now() + "_" + String(name || "produk").replace(/\s+/g, "").toLowerCase().replace(/[^a-z0-9]/g, "") + ".png";
			fs.writeFileSync(path.join(IMAGES_DIR, "products", newImage), upImage.buffer);
		}

		const queryCheckIdCategory = `
      SELECT 
        id
        FROM categoryproduct WHERE status = 1 AND id = ${pool.escape(idcategoryproduct)}
    `;

		const queryCheckIdProduct = `
      SELECT 
        id
        FROM product WHERE status = 1 AND id = ${pool.escape(idproduct)}
    `;

		const dataIdCategoryProduct = await new Promise((resolve) => {
			pool.query(queryCheckIdCategory, (err, res) => {
				if (err) {
					return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
				} else {
					resolve(res);
				}
			});
		});

		if (dataIdCategoryProduct.length === 0) {
			return resapp.status(200).json({status: 1, pesan: `Data kategori produk tidak ditemukan`});
		}

		const dataIdProduct = await new Promise((resolve) => {
			pool.query(queryCheckIdProduct, (err, res) => {
				if (err) {
					return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
				} else {
					resolve(res);
				}
			});
		});

		if (dataIdProduct.length === 0) {
			return resapp.status(200).json({status: 1, pesan: `Data produk tidak ditemukan`});
		}

		//Update data
		await new Promise((resolve) => {
			pool.getConnection(async function (err, connection) {
				await connection.beginTransaction(async function (err) {
					if (err) {
						connection.rollback(function () {
							connection.release();
						});
						return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
					} else {
						const queryUpdateData = `
              UPDATE product
              SET id_categoryproduct = ${pool.escape(idcategoryproduct)}, name = ${pool.escape(name)}, description = ${pool.escape(description)}, price = ${pool.escape(price)}, is_pricedisplayed = ${pool.escape(is_pricedisplayed)}, is_superior = ${pool.escape(is_superior)}${newImage ? `, image = ${pool.escape(newImage)}` : ""}
              WHERE id = ${pool.escape(idproduct)} AND status = 1
            `;

						await new Promise((resolve) => {
							connection.query(queryUpdateData, async (err, res) => {
								if (err) {
									connection.rollback(function () {
										connection.release();
									});
									console.log(err);
									return resapp.status(500).json({
										pesan: "Ada kesalahan",
										error: hideErr(err),
									});
								} else {
									resolve(true);
								}
							});
						});

						await connection.commit(function (err) {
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

		resapp.status(200).json({status: 99, pesan: `Data sukses diperbarui`});
	},

	async addProduct(req, resapp) {
		const {query, headers, body, files} = req;
		const encValidateCategoryProduct = process.env.ENC_KEY_CATEGORY;
		const idcategoryproduct = await configFungsi.decrypt(body.idcategoryproduct, encValidateCategoryProduct);
		const {name, description, price, is_pricedisplayed, is_superior} = body;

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
						let image = files[0];
						const imagename =
							"remora_product_" +
							Date.now() +
							"_" +
							name
								.replace(/\s+/g, "")
								.toLowerCase()
								.replace(/[()'\/\\-]/g, "") +
							".png";
						const uploadPath = path.join(IMAGES_DIR, "products", imagename);
						fs.writeFileSync(uploadPath, image?.buffer);

						var queryTambah =
							"INSERT INTO product (id_categoryproduct, name, image, description, price, is_pricedisplayed, is_superior, status) VALUES (?, ?, ?, ? , ?, ?, ?, 1)";

						await new Promise((resolve) => {
							connection.query(
								queryTambah,
								[idcategoryproduct, name, imagename, description, price, is_pricedisplayed, is_superior],
								async (err, res) => {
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
								}
							);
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

		resapp.status(200).json({status: 99, pesan: `Data sukses ditambah`});
	},

	async deleteProduct(req, resapp) {
		const {query, headers, body} = req;
		const encValidateProduct = process.env.ENC_KEY_PRODUCT;
		const idproduct = await configFungsi.decrypt(body.id, encValidateProduct);

		const queryCheckIdProduct = `
      SELECT 
        id
        FROM product WHERE status = 1 AND id = ${pool.escape(idproduct)}
    `;

		const dataIdProduct = await new Promise((resolve) => {
			pool.query(queryCheckIdProduct, (err, res) => {
				if (err) {
					return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
				} else {
					resolve(res);
				}
			});
		});

		if (dataIdProduct.length === 0) {
			return resapp.status(200).json({status: 1, pesan: `Data produk tidak ditemukan`});
		}

		//Update data
		await new Promise((resolve) => {
			pool.getConnection(async function (err, connection) {
				await connection.beginTransaction(async function (err) {
					if (err) {
						connection.rollback(function () {
							connection.release();
						});
						return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
					} else {
						const queryUpdateData = `
              UPDATE product
              SET status = 2
              WHERE id = ${pool.escape(idproduct)} AND status = 1
            `;

						await new Promise((resolve) => {
							connection.query(queryUpdateData, async (err, res) => {
								if (err) {
									connection.rollback(function () {
										connection.release();
									});
									console.log(err);
									return resapp.status(500).json({
										pesan: "Ada kesalahan",
										error: hideErr(err),
									});
								} else {
									resolve(true);
								}
							});
						});

						await connection.commit(function (err) {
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

		resapp.status(200).json({status: 99, pesan: `Data sukses dihapus`});
	},

	///////news//////
	async getNews(req, resapp) {
		const {query} = req;
		let {halaman, cari, totaltampil} = query;
		const encValidateNews = process.env.ENC_KEY_NEWS;

		halaman = isNaN(halaman) || halaman === "" ? 1 : parseInt(halaman);
		totaltampil = isNaN(totaltampil) || totaltampil === "" ? 10 : parseInt(totaltampil);

		const baseQuery = `
      SELECT 
        FC_ENCRYPT(n.id, '${encValidateNews}') AS id,
        n.title,
        n.slug,
        n.description,
        CONCAT('${newsImageUrl}', n.thumbnail) AS thumbnail,
        n.author,
        n.keyword,
        n.is_featured
      FROM news n
      WHERE n.status = 1
    `;

		let queryTotal, paramTotal, queryList, paramList;
		const length = parseInt(totaltampil);
		const start = (parseInt(halaman) - 1) * length;

		if (!cari) {
			queryTotal = `SELECT COUNT(id) AS total FROM news WHERE status = 1`;
			paramTotal = [];
		} else {
			queryTotal = `
        SELECT COUNT(id) AS total 
        FROM news 
        WHERE status = 1 
        AND (title LIKE CONCAT('%', TRIM(?), '%') ESCAPE '!')
      `;
			paramTotal = [cari];
		}

		const dataTotal = await new Promise((resolve) => {
			pool.query(queryTotal, paramTotal, (err, res) => {
				if (err) return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
				resolve(res[0].total);
			});
		});

		if (dataTotal === null) return;
		const total = dataTotal;
		if (halaman > Math.ceil(total / length) && total !== 0) {
			return resapp.status(200).json({status: 2, pesan: "Memperbarui halaman"});
		}

		if (!cari) {
			queryList = `${baseQuery} ORDER BY n.id DESC LIMIT ?, ?`;
			paramList = [start, length];
		} else {
			queryList = `${baseQuery} AND (n.title LIKE CONCAT('%', TRIM(?), '%') ESCAPE '!') ORDER BY n.id DESC LIMIT ?, ?`;
			paramList = [cari, start, length];
		}

		const data = await new Promise((resolve) => {
			pool.query(queryList, paramList, (err, res) => {
				if (err) return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
				resolve(res);
			});
		});

		const totaldata = data.length;
		const pagerows = Math.ceil(total / length);
		resapp.status(200).type("application/json; charset=utf-8").json({
			status: 99,
			data,
			total,
			totaldata,
			length,
			start,
			pagerows,
		});
	},

	async getNewsById(req, resapp) {
		const {query} = req;
		const encValidateNews = process.env.ENC_KEY_NEWS;
		const id = await configFungsi.decrypt(query.id, encValidateNews);

		const baseQuery = `
      SELECT 
        FC_ENCRYPT(id, '${encValidateNews}') AS id,
        title,
        slug,
        description,
        content,
        author,
        keyword,
        is_featured,
        CONCAT('${newsImageUrl}', thumbnail) AS thumbnail
      FROM news
      WHERE status = 1 AND id = ?
    `;

		const data = await new Promise((resolve) => {
			pool.query(baseQuery, [id], (err, res) => {
				if (err) {
					return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
				} else {
					resolve(res);
				}
			});
		});

		if (data.length === 0) {
			return resapp.status(200).type("application/json; charset=utf-8").json({
				status: 1,
				pesan: "Data tidak ditemukan",
			});
		}

		resapp.status(200).type("application/json; charset=utf-8").json({
			status: 99,
			data,
		});
	},

	async addNews(req, resapp) {
		const {body, files} = req;

		const {title, slug, description, content, author, keyword, is_featured} = body;

		await new Promise((resolve) => {
			pool.getConnection(async function (err, connection) {
				if (err) {
					return resapp.status(500).json({pesan: "Ada kesalahan koneksi", error: hideErr(err)});
				}

				await connection.beginTransaction(async function (err) {
					if (err) {
						connection.rollback(() => connection.release());
						return resapp.status(500).json({pesan: "Gagal mulai transaksi", error: hideErr(err)});
					}

					try {
						let thumbnail = files?.[0];
						let thumbnailname = "";

						if (thumbnail) {
							thumbnailname =
								"remora_news_" +
								Date.now() +
								"_" +
								"thumbnailnews.png";

							const uploadPath = path.join(IMAGES_DIR, "news", thumbnailname);
							fs.writeFileSync(uploadPath, thumbnail.buffer);
						}

						const queryInsert = `
            INSERT INTO news 
            (title, slug, description, content, author, keyword, is_featured, thumbnail, created_at, status) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), 1)
          `;

						await new Promise((resolveInsert, rejectInsert) => {
							connection.query(queryInsert, [title, slug, description, content, author, keyword, is_featured, thumbnailname], (err, res) => {
								if (err) return rejectInsert(err);
								resolveInsert(res);
							});
						});

						await connection.commit();
						connection.release();
						resolve(true);
					} catch (err) {
						connection.rollback(() => connection.release());
						return resapp.status(500).json({pesan: `Gagal menyimpan berita. Kirim artikel yang ingin disimpan ke Developer untuk peninjauan lebih lanjut. Err: ${err}.`, error: hideErr(err)});
					}
				});
			});
		});

		resapp.status(200).json({status: 99, pesan: `Berita berhasil ditambahkan`});
	},

	async updateNews(req, resapp) {
		const {body, files} = req;
		const {id, title, slug, description, content, author, keyword, is_featured} = body;
		const encValidateNews = process.env.ENC_KEY_NEWS;

		const idDecrypt = await configFungsi.decrypt(id, encValidateNews);

		await new Promise((resolve) => {
			pool.getConnection(async function (err, connection) {
				if (err) {
					return resapp.status(500).json({pesan: "Ada kesalahan koneksi", error: hideErr(err)});
				}

				await connection.beginTransaction(async function (err) {
					if (err) {
						connection.rollback(() => connection.release());
						return resapp.status(500).json({pesan: "Gagal mulai transaksi", error: hideErr(err)});
					}

					try {
						let thumbnail = files?.[0];
						let thumbnailname = null;

						if (thumbnail) {
							thumbnailname =
								"remora_news_" +
								Date.now() +
								"_" +
								"thumbnailnews.png";

							const uploadPath = path.join(IMAGES_DIR, "news", thumbnailname);
							fs.writeFileSync(uploadPath, thumbnail.buffer);
						}

						const queryUpdate = `
              UPDATE news SET 
                title = ?, 
                slug = ?, 
                description = ?, 
                content = ?, 
                author = ?, 
                keyword = ?, 
                is_featured = ? 
                ${thumbnailname ? ", thumbnail = ?" : ""}
              WHERE id = ?
            `;

						const param = [title, slug, description, content, author, keyword, is_featured];

						if (thumbnailname) param.push(thumbnailname);
						param.push(idDecrypt);

						await new Promise((resolveUpdate, rejectUpdate) => {
							connection.query(queryUpdate, param, (err, res) => {
								if (err) return rejectUpdate(err);
								resolveUpdate(res);
							});
						});

						await connection.commit();
						connection.release();
						resolve(true);
					} catch (err) {
						connection.rollback(() => connection.release());
						return resapp.status(500).json({pesan: "Gagal memperbarui berita", error: hideErr(err)});
					}
				});
			});
		});

		resapp.status(200).json({status: 99, pesan: `Berita berhasil diperbarui`});
	},

	async deleteNews(req, resapp) {
		const {body} = req;
		const encValidateNews = process.env.ENC_KEY_NEWS;

		if (!body.id) {
			return resapp.status(400).json({pesan: "ID tidak ditemukan"});
		}

		const idDecrypt = await configFungsi.decrypt(body.id, encValidateNews);

		const queryDelete = `UPDATE news SET status = 2 WHERE id = ?`;

		pool.query(queryDelete, [idDecrypt], (err, result) => {
			if (err) {
				return resapp.status(500).json({pesan: "Gagal menghapus berita", error: hideErr(err)});
			}

			return resapp.status(200).json({status: 99, pesan: "Berita berhasil dihapus"});
		});
	},

	async uploadNewsImg(req, resapp) {
		try {
			const image = req.files[0];
			if (!image) return resapp.status(400).json({status: 0, pesan: "No image uploaded"});

			const ext = path.extname(image.originalname);
			const baseName = path
				.basename(image.originalname, ext)
				.replace(/\s+/g, "_")
				.replace(/[()'\/\\-]/g, "");
			const uniqueName = `${Date.now()}-${baseName}${ext}`;

			const uploadPath = path.join(IMAGES_DIR, "news", uniqueName);
			fs.writeFileSync(uploadPath, image.buffer);

			return resapp.status(200).json({
				status: 99,
				url: `${newsImageUrl}${uniqueName}`,
			});
		} catch (err) {
			console.error(err);
			return resapp.status(500).json({status: 0, pesan: "Upload error"});
		}
	},

	//////TRACKING/////////
	async getVisitorStats(req, resapp) {
		const today = new Date();
		const todayStart = today.toISOString().slice(0, 10) + " 00:00:00";
		const monthStart = today.toISOString().slice(0, 7) + "-01 00:00:00";

		const sql = `
    SELECT 
      (SELECT COUNT(*) FROM visitors) as total,
      (SELECT COUNT(*) FROM visitors WHERE created_at >= ?) as today,
      (SELECT COUNT(*) FROM visitors WHERE created_at >= ?) as month
  `;
		pool.query(sql, [todayStart, monthStart], (err, rows) => {
			if (err) {
				return resapp.status(500).json({pesan: "Gagal ambil statistik", error: hideErr(err)});
			}
			resapp.json({status: 99, data: rows[0]});
		});
	},

	async getRecentVisitors(req, resapp) {
		const sql = `
    SELECT ip_address, user_agent, created_at 
    FROM visitors 
    ORDER BY created_at DESC 
    LIMIT 10
  `;
		pool.query(sql, (err, rows) => {
			if (err) return resapp.status(500).json({pesan: "Gagal ambil data pengunjung", error: hideErr(err)});
			resapp.json({status: 99, data: rows});
		});
	},

	/////partner//////
	async getPartner(req, resapp) {
		const {query, headers, body} = req;
		const encValidatePartner = process.env.ENC_KEY_PARTNER;
		let {halaman, cari, totaltampil} = query;
		halaman = isNaN(halaman) || halaman === "" ? 1 : parseInt(halaman);
		totaltampil = isNaN(totaltampil) || totaltampil === "" ? 10 : parseInt(totaltampil);

		const baseQuery = `
      SELECT * FROM partner WHERE status = 1
    `;

		// Berdasarkan pencarian
		let queryTotal, paramTotal, queryList, paramList;
		const length = parseInt(totaltampil);
		const start = (parseInt(halaman) - 1) * length;

		if (!cari) {
			queryTotal = `SELECT COUNT(id) AS total FROM partner WHERE status = 1`;
			paramTotal = [];
		} else {
			queryTotal = `
        SELECT COUNT(id) AS total 
        FROM partner 
        WHERE 
        status = 1 
        AND (name LIKE CONCAT('%', TRIM(?), '%') ESCAPE '!' OR email LIKE CONCAT('%', TRIM(?), '%') ESCAPE '!' OR telp LIKE CONCAT('%', TRIM(?), '%') ESCAPE '!')
        `;
			paramTotal = [cari, cari, cari];
		}

		const dataTotal = await new Promise((resolve) => {
			pool.query(queryTotal, paramTotal, (err, res) => {
				if (err) {
					return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
				} else {
					resolve(res[0].total);
				}
			});
		});

		if (dataTotal === null) return;

		const total = dataTotal;
		if (halaman > Math.ceil(total / length) && total !== 0) {
			return resapp.status(200).json({status: 2, pesan: "Memperbarui halaman"});
		}

		if (!cari) {
			queryList = `${baseQuery} ORDER BY id DESC LIMIT ?, ?`;
			paramList = [start, length];
		} else {
			queryList = `
        ${baseQuery}
        AND (p.name LIKE CONCAT('%', TRIM(?), '%') ESCAPE '!') 
        ORDER BY id DESC LIMIT ?, ?`;
			paramList = [cari, start, length];
		}

		const data = await new Promise((resolve) => {
			pool.query(queryList, paramList, (err, res) => {
				if (err) {
					return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
				} else {
					resolve(res);
				}
			});
		});

		const totaldata = data.length;
		const pagerows = Math.ceil(total / length);
		resapp.status(200).type("application/json; charset=utf-8").json({
			status: 99,
			data,
			total,
			totaldata,
			length,
			start,
			pagerows,
		});
	},

	// GET GALERY
	async getGalery(req, resapp) {
		const query = `SELECT 
    id, 
    filename, 
    format, 
    size, 
    CONCAT('${galeryImageUrl}', filename) AS url 
    FROM galery 
    WHERE status = 1 
    ORDER BY id DESC`;

		pool.query(query, [], (err, results) => {
			if (err) {
				return resapp.status(500).json({pesan: "Ada kesalahan", error: hideErr(err)});
			}
			return resapp.status(200).json({status: 99, data: results});
		});
	},

	// ADD GALERY
	async addGalery(req, resapp) {
		const {files} = req;

		if (!files || files.length === 0) {
			return resapp.status(400).json({pesan: "File tidak ditemukan"});
		}

		const image = files[0];
		const maxSize = 50 * 1024 * 1024; // 25 MB

		if (image.size > maxSize) {
			return resapp.status(200).json({pesan: "Ukuran file melebihi 50MB"});
		}

		const ext = path.extname(image.originalname);
		const format = ext.replace(".", "").toLowerCase();
		const filename = `galery_${Date.now()}${ext}`;
		const uploadPath = path.join(IMAGES_DIR, "galery", filename);

		fs.writeFileSync(uploadPath, image.buffer);

		const query = `INSERT INTO galery (filename, format, size, status) VALUES (?, ?, ?, 1)`;

		pool.query(query, [filename, format, image.size], (err, result) => {
			if (err) {
				return resapp.status(500).json({pesan: "Gagal menambah galeri", error: hideErr(err)});
			}
			return resapp.status(200).json({status: 99, pesan: "File berhasil diupload"});
		});
	},

	// DELETE GALERY
	async deleteGalery(req, resapp) {
		const {id} = req.body;

		if (!id) {
			return resapp.status(400).json({pesan: "ID tidak ditemukan"});
		}

		// Ambil data filename dari galeri dulu
		const selectQuery = `SELECT filename FROM galery WHERE id = ? LIMIT 1`;

		pool.query(selectQuery, [id], (selectErr, selectResult) => {
			if (selectErr) {
				return resapp.status(500).json({pesan: "Gagal mengambil data galeri", error: selectErr});
			}

			if (selectResult.length === 0) {
				return resapp.status(404).json({pesan: "Data galeri tidak ditemukan"});
			}

			const namaFile = selectResult[0].filename;
			const filePath = path.join(IMAGES_DIR, "galery", namaFile);

			// Lanjut update status galeri
			const deleteQuery = `UPDATE galery SET status = 2 WHERE id = ?`;

			pool.query(deleteQuery, [id], (updateErr, result) => {
				if (updateErr) {
					return resapp.status(500).json({pesan: "Gagal menghapus galeri", error: updateErr});
				}

				// Coba hapus file dari sistem
				fs.unlink(filePath, (unlinkErr) => {
					if (unlinkErr && unlinkErr.code !== "ENOENT") {
						// Jika error bukan karena file memang sudah tidak ada
						return resapp.status(500).json({
							status: 98,
							pesan: "Data dihapus, tapi gagal menghapus file gambar",
							error: unlinkErr,
						});
					}

					return resapp.status(200).json({
						status: 99,
						pesan: "Galeri dan file gambar berhasil dihapus",
					});
				});
			});
		});
	},
};
