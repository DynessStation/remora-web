// Chat pengunjung <-> admin. Pengunjung dikenali lewat token acak (hanya hash-nya disimpan),
// admin melihat thread dengan ID terenkripsi. Pembaruan lewat polling singkat.
const crypto = require("crypto");
const mysql = require("mysql");
const config = require("../../config/database");
const { hideErr } = require("../../lib/errors");
const { encodeId, decodeId } = require("../../lib/ids");

const pool = mysql.createPool({ ...config, charset: "utf8mb4_unicode_ci" });
const q = (sql, args = []) => new Promise((ok, no) => pool.query(sql, args, (e, r) => (e ? no(e) : ok(r))));
const wrap = (fn) => (req, res) => fn(req, res).catch((e) => res.status(500).json({ status: 0, pesan: "Ada kesalahan", error: hideErr(e) }));
const reject = (res, pesan, code = 400) => res.status(code).json({ status: 1, pesan });
const SCOPE = "chat";
const MAX_LEN = 2000;

const hash = (t) => crypto.createHash("sha256").update(String(t)).digest("hex");
const clean = (s, max) => String(s ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim().slice(0, max);
const ago = (d) => new Date(d).toISOString();
const msgOut = (m) => ({ id: m.id, from: m.sender, body: m.body, at: ago(m.created_at), admin: m.admin_name || undefined });

async function threadByToken(token) {
  if (!/^[A-Za-z0-9_-]{32,64}$/.test(String(token || ""))) return null;
  const [t] = await q("SELECT * FROM chat_thread WHERE token_hash = ?", [hash(token)]);
  return t || null;
}

module.exports = {
  // ---------- Publik ----------
  // POST /public/chat/start {name?, contact?, page?, body}
  start: wrap(async (req, res) => {
    const body = clean(req.body?.body, MAX_LEN);
    if (!body) return reject(res, "Pesan masih kosong");
    const name = clean(req.body?.name, 80) || null;
    const contact = clean(req.body?.contact, 120) || null;
    const page = clean(req.body?.page, 255) || null;
    const token = crypto.randomBytes(32).toString("base64url");
    const r = await q(`INSERT INTO chat_thread (token_hash, name, contact, page, unread_admin, last_message_at, created_at)
      VALUES (?, ?, ?, ?, 1, NOW(), NOW())`, [hash(token), name, contact, page]);
    await q("INSERT INTO chat_message (thread_id, sender, body, created_at) VALUES (?, 'visitor', ?, NOW())", [r.insertId, body]);
    res.json({ status: 99, token });
  }),

  // POST /public/chat/send {token, body}
  send: wrap(async (req, res) => {
    const t = await threadByToken(req.body?.token);
    if (!t) return reject(res, "Percakapan tidak ditemukan", 404);
    const body = clean(req.body?.body, MAX_LEN);
    if (!body) return reject(res, "Pesan masih kosong");
    // batas sederhana: maksimal 20 pesan pengunjung per 10 menit per thread
    const [{ n }] = await q("SELECT COUNT(*) n FROM chat_message WHERE thread_id = ? AND sender = 'visitor' AND created_at > NOW() - INTERVAL 10 MINUTE", [t.id]);
    if (n >= 20) return reject(res, "Terlalu banyak pesan, tunggu sebentar ya", 429);
    const r = await q("INSERT INTO chat_message (thread_id, sender, body, created_at) VALUES (?, 'visitor', ?, NOW())", [t.id, body]);
    await q("UPDATE chat_thread SET unread_admin = unread_admin + 1, last_message_at = NOW(), status = 1 WHERE id = ?", [t.id]);
    res.json({ status: 99, id: r.insertId });
  }),

  // GET /public/chat/messages?token=&after=
  messages: wrap(async (req, res) => {
    res.set("Cache-Control", "no-store");
    const t = await threadByToken(req.query.token);
    if (!t) return reject(res, "Percakapan tidak ditemukan", 404);
    const after = Math.max(0, parseInt(req.query.after, 10) || 0);
    const rows = await q(`SELECT m.id, m.sender, m.body, m.created_at, a.name AS admin_name FROM chat_message m
      LEFT JOIN account a ON a.id = m.account_id WHERE m.thread_id = ? AND m.id > ? ORDER BY m.id LIMIT 200`, [t.id, after]);
    if (t.unread_visitor) await q("UPDATE chat_thread SET unread_visitor = 0 WHERE id = ?", [t.id]);
    res.json({ status: 99, data: rows.map(msgOut) });
  }),

  // ---------- Admin ----------
  // GET /v2/chats?filter=aktif|arsip
  threads: wrap(async (req, res) => {
    const status = req.query.filter === "arsip" ? 2 : 1;
    const rows = await q(`SELECT t.*, (SELECT body FROM chat_message m WHERE m.thread_id = t.id ORDER BY m.id DESC LIMIT 1) AS last_body,
      (SELECT sender FROM chat_message m WHERE m.thread_id = t.id ORDER BY m.id DESC LIMIT 1) AS last_sender
      FROM chat_thread t WHERE t.status = ? ORDER BY t.last_message_at DESC LIMIT 200`, [status]);
    res.json({
      status: 99,
      data: rows.map((t) => ({
        _id: encodeId(t.id, SCOPE), name: t.name || "Pengunjung", contact: t.contact, page: t.page, unread: t.unread_admin,
        last: t.last_body, last_from: t.last_sender, last_at: ago(t.last_message_at), created_at: ago(t.created_at), archived: t.status === 2,
      })),
    });
  }),

  // GET /v2/chats/messages?id=&after=
  threadMessages: wrap(async (req, res) => {
    res.set("Cache-Control", "no-store");
    const id = decodeId(req.query.id, SCOPE);
    if (!id) return reject(res, "Percakapan tidak ditemukan", 404);
    const after = Math.max(0, parseInt(req.query.after, 10) || 0);
    const rows = await q(`SELECT m.id, m.sender, m.body, m.created_at, a.name AS admin_name FROM chat_message m
      LEFT JOIN account a ON a.id = m.account_id WHERE m.thread_id = ? AND m.id > ? ORDER BY m.id LIMIT 500`, [id, after]);
    await q("UPDATE chat_thread SET unread_admin = 0 WHERE id = ?", [id]);
    res.json({ status: 99, data: rows.map(msgOut) });
  }),

  // POST /v2/chats/reply {id, body}
  reply: wrap(async (req, res) => {
    const id = decodeId(req.body?.id, SCOPE);
    const body = clean(req.body?.body, MAX_LEN);
    if (!id) return reject(res, "Percakapan tidak ditemukan", 404);
    if (!body) return reject(res, "Pesan masih kosong");
    const r = await q("INSERT INTO chat_message (thread_id, sender, account_id, body, created_at) VALUES (?, 'admin', ?, ?, NOW())", [id, req.account.id, body]);
    await q("UPDATE chat_thread SET unread_visitor = unread_visitor + 1, unread_admin = 0, last_message_at = NOW(), status = 1 WHERE id = ?", [id]);
    res.json({ status: 99, id: r.insertId });
  }),

  // POST /v2/chats/mark {id, action: archive|unarchive}
  mark: wrap(async (req, res) => {
    const id = decodeId(req.body?.id, SCOPE);
    if (!id) return reject(res, "Percakapan tidak ditemukan", 404);
    const status = req.body?.action === "unarchive" ? 1 : 2;
    await q("UPDATE chat_thread SET status = ? WHERE id = ?", [status, id]);
    res.json({ status: 99 });
  }),

  // GET /v2/chats/unread -> jumlah pesan belum dibaca (untuk badge menu)
  unread: wrap(async (req, res) => {
    res.set("Cache-Control", "no-store");
    const [r] = await q("SELECT COALESCE(SUM(unread_admin), 0) AS n, COUNT(CASE WHEN unread_admin > 0 THEN 1 END) AS threads FROM chat_thread WHERE status = 1");
    res.json({ status: 99, unread: Number(r.n), threads: Number(r.threads) });
  }),
};
