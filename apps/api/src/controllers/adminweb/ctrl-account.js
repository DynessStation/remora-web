// Login admin dan manajemen akun (menu "Akun" di admin).
const mysql = require("mysql");
const jwt = require("jsonwebtoken");
const config = require("../../config/database");
const { jwtSecret, jwtExpiresIn } = require("../../config/env");
const { hideErr } = require("../../lib/errors");
const pw = require("../../lib/password");
const { encodeId, decodeId } = require("../../lib/ids");

const pool = mysql.createPool({ ...config, charset: "utf8mb4_unicode_ci" });
const q = (sql, args = []) => new Promise((ok, no) => pool.query(sql, args, (e, r) => (e ? no(e) : ok(r))));
const fail = (res, e) => res.status(500).json({ status: 0, pesan: "Ada kesalahan", error: hideErr(e) });
const reject = (res, pesan) => res.status(200).json({ status: 1, pesan });

const ROLES = ["superadmin", "admin", "editor"];
const ROLE_LABEL = { superadmin: "Super admin", admin: "Admin", editor: "Editor konten" };
const str = (v, n) => String(v ?? "").trim().slice(0, n);
const validUsername = (u) => /^[a-z0-9._-]{3,40}$/.test(u);
const validEmail = (e) => !e || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);

function sign(acc) {
  return jwt.sign({ sub: encodeId(acc.id, "account"), role: acc.role, v: acc.token_version }, jwtSecret, { expiresIn: jwtExpiresIn });
}
const view = (a) => ({
  id: encodeId(a.id, "account"), username: a.username, name: a.name, email: a.email, role: a.role,
  role_label: ROLE_LABEL[a.role] || a.role, position: a.position, active: a.status === 1,
  created_at: a.created_at, last_login_at: a.last_login_at,
});

// Cek token: akun harus masih aktif dan versi token sama (password belum diganti).
const cache = new Map();
async function loadSession(payload) {
  const id = decodeId(payload.sub, "account");
  if (!id) return null;
  const hit = cache.get(id);
  if (hit && hit.until > Date.now()) return hit.acc;
  const rows = await q("SELECT id, username, name, email, role, token_version, status FROM account WHERE id = ?", [id]);
  const acc = rows[0] && rows[0].status === 1 ? rows[0] : null;
  cache.set(id, { acc, until: Date.now() + 30000 });
  return acc;
}
const forget = (id) => cache.delete(id);

module.exports = {
  ROLES,
  loadSession,

  async login(req, res) {
    try {
      const username = str(req.body.username, 60).toLowerCase();
      const password = String(req.body.password ?? "");
      if (!username || !password) return reject(res, "Username dan password wajib diisi");
      const rows = await q("SELECT * FROM account WHERE username = ? AND status = 1 LIMIT 1", [username]);
      let acc = rows[0];
      let ok = false;
      if (acc && acc.password_hash) ok = pw.verify(password, acc.password_hash);
      else if (acc) {
        // Akun lama: cocokkan cara lama sekali, lalu simpan hash baru.
        const legacy = await q("SELECT id FROM account WHERE id = ? AND password = FC_encrypt(?, ?)", [acc.id, password, process.env.LOGIN_PASSWORD_KEY + password]);
        ok = legacy.length === 1;
        if (ok) await q("UPDATE account SET password_hash = ? WHERE id = ?", [pw.hash(password), acc.id]);
      }
      if (!ok) return reject(res, "Username / password salah");
      await q("UPDATE account SET last_login_at = NOW() WHERE id = ?", [acc.id]);
      res.json({ status: 99, pesan: "Login sukses", token: sign(acc), username: acc.username, name: acc.name, role: acc.role });
    } catch (e) { fail(res, e); }
  },

  async me(req, res) {
    const a = req.account;
    res.json({ status: 99, data: { username: a.username, name: a.name, email: a.email, role: a.role, role_label: ROLE_LABEL[a.role] } });
  },

  // Ganti password sendiri (wajib password lama).
  async changeOwnPassword(req, res) {
    try {
      const { old_password, new_password } = req.body;
      const why = pw.weakReason(new_password);
      if (why) return reject(res, why);
      const [acc] = await q("SELECT * FROM account WHERE id = ?", [req.account.id]);
      let ok = acc.password_hash ? pw.verify(old_password, acc.password_hash)
        : (await q("SELECT id FROM account WHERE id = ? AND password = FC_encrypt(?, ?)", [acc.id, String(old_password), process.env.LOGIN_PASSWORD_KEY + old_password])).length === 1;
      if (!ok) return reject(res, "Password lama salah");
      await q("UPDATE account SET password_hash = ?, token_version = token_version + 1, updated_at = NOW() WHERE id = ?", [pw.hash(new_password), acc.id]);
      forget(acc.id);
      const [fresh] = await q("SELECT * FROM account WHERE id = ?", [acc.id]);
      res.json({ status: 99, pesan: "Password diganti", token: sign(fresh) });
    } catch (e) { fail(res, e); }
  },

  // ----- khusus superadmin -----
  async list(req, res) {
    try {
      const rows = await q("SELECT * FROM account ORDER BY status DESC, role = 'superadmin' DESC, name");
      res.json({ status: 99, data: rows.map(view), roles: ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r] })) });
    } catch (e) { fail(res, e); }
  },

  async create(req, res) {
    try {
      const username = str(req.body.username, 40).toLowerCase();
      const name = str(req.body.name, 120), email = str(req.body.email, 200), role = str(req.body.role, 20), position = str(req.body.position, 120);
      if (!validUsername(username)) return reject(res, "Username 3-40 karakter: huruf kecil, angka, titik, strip");
      if (!name) return reject(res, "Nama wajib diisi");
      if (!validEmail(email)) return reject(res, "Format email tidak valid");
      if (!ROLES.includes(role)) return reject(res, "Hak akses tidak dikenal");
      const why = pw.weakReason(req.body.password);
      if (why) return reject(res, why);
      if ((await q("SELECT id FROM account WHERE username = ?", [username])).length) return reject(res, "Username sudah dipakai");
      await q(`INSERT INTO account (username, password, password_hash, name, email, level, role, position, created_at, updated_at, status)
               VALUES (?, '', ?, ?, ?, ?, ?, ?, NOW(), NOW(), 1)`,
        [username, pw.hash(req.body.password), name, email || null, role === "superadmin" ? 1 : 2, role, position || ROLE_LABEL[role]]);
      res.json({ status: 99, pesan: "Akun dibuat" });
    } catch (e) { fail(res, e); }
  },

  async update(req, res) {
    try {
      const id = decodeId(req.body.id, "account");
      if (!id) return reject(res, "Akun tidak ditemukan");
      const [acc] = await q("SELECT * FROM account WHERE id = ?", [id]);
      if (!acc) return reject(res, "Akun tidak ditemukan");
      const name = str(req.body.name, 120), email = str(req.body.email, 200), role = str(req.body.role, 20), position = str(req.body.position, 120);
      const active = req.body.active === true || req.body.active === "true" || req.body.active === "1";
      if (!name) return reject(res, "Nama wajib diisi");
      if (!validEmail(email)) return reject(res, "Format email tidak valid");
      if (!ROLES.includes(role)) return reject(res, "Hak akses tidak dikenal");
      if (id === req.account.id && (role !== "superadmin" || !active)) return reject(res, "Tidak bisa menurunkan hak akses atau menonaktifkan akun sendiri");
      if (acc.role === "superadmin" && (role !== "superadmin" || !active)) {
        const [{ n }] = await q("SELECT COUNT(*) n FROM account WHERE role = 'superadmin' AND status = 1 AND id <> ?", [id]);
        if (!n) return reject(res, "Harus ada minimal satu super admin aktif");
      }
      const bump = acc.role !== role || (acc.status === 1) !== active ? 1 : 0;
      await q("UPDATE account SET name = ?, email = ?, role = ?, level = ?, position = ?, status = ?, token_version = token_version + ?, updated_at = NOW() WHERE id = ?",
        [name, email || null, role, role === "superadmin" ? 1 : 2, position || acc.position, active ? 1 : 0, bump, id]);
      forget(id);
      res.json({ status: 99, pesan: "Akun disimpan" });
    } catch (e) { fail(res, e); }
  },

  async resetPassword(req, res) {
    try {
      const id = decodeId(req.body.id, "account");
      if (!id) return reject(res, "Akun tidak ditemukan");
      const why = pw.weakReason(req.body.password);
      if (why) return reject(res, why);
      const r = await q("UPDATE account SET password_hash = ?, token_version = token_version + 1, updated_at = NOW() WHERE id = ?", [pw.hash(req.body.password), id]);
      if (!r.affectedRows) return reject(res, "Akun tidak ditemukan");
      forget(id);
      res.json({ status: 99, pesan: "Password akun diganti. Akun tersebut perlu login ulang." });
    } catch (e) { fail(res, e); }
  },
};
