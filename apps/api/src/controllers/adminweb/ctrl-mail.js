// Kotak surat (info@remora.co.id) di admin lewat Hostinger Mail API.
// Token API hanya ada di .env server, tidak pernah dikirim ke browser.
// Tidak ada hapus permanen: "hapus" = pindah ke Trash.
const { hideErr } = require("../../lib/errors");

const BASE = (process.env.MAIL_API_URL || "https://api.mail.hostinger.com").replace(/\/$/, "");
const MAILBOX = process.env.MAIL_MAILBOX_ID;
const ADDRESS = process.env.MAIL_ADDRESS || "info@remora.co.id";
const FOLDER_RE = /^INBOX(\.[A-Za-z0-9 _-]{1,60})*$/;
const EMAIL_RE = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/;

class MailError extends Error {
  constructor(status, msg) { super(msg); this.status = status; }
}

async function call(path, opt = {}) {
  if (!process.env.MAIL_API_TOKEN || !MAILBOX) throw new MailError(503, "Email belum dihubungkan di server");
  const res = await fetch(`${BASE}/api/v1/mailboxes/${MAILBOX}${path}`, {
    method: opt.method || "GET",
    headers: { Authorization: `Bearer ${process.env.MAIL_API_TOKEN}`, ...(opt.body ? { "Content-Type": "application/json" } : {}) },
    body: opt.body ? JSON.stringify(opt.body) : undefined,
    signal: AbortSignal.timeout(opt.timeout || 20000),
  });
  if (opt.raw) {
    if (!res.ok) throw new MailError(res.status, "Lampiran tidak bisa diambil");
    return res;
  }
  if (res.status === 204) return null;
  const j = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 429) throw new MailError(429, "Server email sedang sibuk, coba lagi sebentar lagi");
    if (res.status === 404) throw new MailError(404, "Email tidak ditemukan");
    throw new MailError(502, "Server email menolak permintaan" + (j.code ? ` (${j.code})` : ""));
  }
  return j;
}

const wrap = (fn) => (req, res) =>
  fn(req, res).catch((e) => res.status(e.status && e.status < 600 ? e.status : 500)
    .json({ status: 0, pesan: e instanceof MailError ? e.message : "Ada kesalahan", error: hideErr(e) }));
const folderOf = (v) => {
  const f = String(v || "INBOX");
  if (!FOLDER_RE.test(f)) throw new MailError(400, "Folder tidak valid");
  return encodeURIComponent(f);
};
const uidOf = (v) => {
  const n = parseInt(v, 10);
  if (!(n >= 1)) throw new MailError(400, "Email tidak valid");
  return n;
};
const addrList = (v) => {
  const list = String(v || "").split(/[,;\n]/).map((s) => s.trim()).filter(Boolean);
  const bad = list.find((a) => !EMAIL_RE.test(a));
  if (bad) throw new MailError(400, `Alamat email tidak valid: ${bad}`);
  if (list.length > 30) throw new MailError(400, "Maksimal 30 penerima");
  return list;
};
const brief = (m) => ({
  uid: m.uid, date: m.date, subject: m.subject || "(tanpa subjek)", from: m.from, to: m.to, cc: m.cc,
  unseen: m.unseen, flagged: (m.flags || []).includes("\\Flagged"), answered: (m.flags || []).includes("\\Answered"),
  attachments: (m.attachments || []).filter((a) => !a.inline).length, size: m.size,
});

module.exports = {
  // GET /v2/mail/folders
  folders: wrap(async (req, res) => {
    const r = await call("/folders?perPage=100");
    const order = ["\\Inbox", "\\Sent", "\\Drafts", "\\Junk", "\\Trash"];
    const names = { "\\Inbox": "Kotak masuk", "\\Sent": "Terkirim", "\\Drafts": "Draf", "\\Junk": "Spam", "\\Trash": "Sampah" };
    const data = (r.data || []).map((f) => ({ path: f.path, name: names[f.specialUse] || f.name, special: f.specialUse, total: f.messageCount, unread: f.unreadCount }))
      .sort((a, b) => (order.indexOf(a.special) + 1 || 99) - (order.indexOf(b.special) + 1 || 99));
    res.json({ status: 99, address: ADDRESS, data });
  }),

  // GET /v2/mail/unread
  unread: wrap(async (req, res) => {
    res.set("Cache-Control", "no-store");
    const r = await call("/folders?perPage=100");
    const inbox = (r.data || []).find((f) => f.specialUse === "\\Inbox" || f.path === "INBOX");
    res.json({ status: 99, unread: inbox ? inbox.unreadCount : 0 });
  }),

  // GET /v2/mail/messages?folder=&page=&q=
  messages: wrap(async (req, res) => {
    const folder = folderOf(req.query.folder);
    const page = Math.max(1, Math.min(500, parseInt(req.query.page, 10) || 1));
    const perPage = 30;
    const qs = String(req.query.q || "").trim().slice(0, 200);
    const r = qs
      ? await call(`/folders/${folder}/messages/search?page=${page}&perPage=${perPage}&sort=-date`, { method: "POST", body: { text: qs } })
      : await call(`/folders/${folder}/messages?page=${page}&perPage=${perPage}&sort=-date`);
    res.json({ status: 99, data: (r.data || []).map(brief), total: r.pagination?.total || 0, page, size: perPage });
  }),

  // GET /v2/mail/message?folder=&uid=   (otomatis ditandai sudah dibaca)
  message: wrap(async (req, res) => {
    const folder = folderOf(req.query.folder), uid = uidOf(req.query.uid);
    const [m, t] = await Promise.all([call(`/folders/${folder}/messages/${uid}`), call(`/folders/${folder}/messages/${uid}/text`)]);
    if (m.data.unseen) call(`/folders/${folder}/messages/${uid}`, { method: "PATCH", body: { addFlags: ["\\Seen"] } }).catch(() => {});
    res.json({
      status: 99,
      data: {
        ...brief(m.data), unseen: false, bcc: m.data.bcc, messageId: m.data.messageId,
        text: t.data?.text || "", html: t.data?.html || "",
        files: (m.data.attachments || []).map((a) => ({ id: a.id, name: a.filename || "lampiran", type: a.contentType, size: a.sizeBytes, inline: a.inline, cid: a.contentId })),
      },
    });
  }),

  // GET /v2/mail/attachment?folder=&uid=&id=&name=
  attachment: wrap(async (req, res) => {
    const folder = folderOf(req.query.folder), uid = uidOf(req.query.uid);
    const id = String(req.query.id || "");
    if (!/^[A-Za-z0-9._:-]{1,200}$/.test(id)) throw new MailError(400, "Lampiran tidak valid");
    const r = await call(`/folders/${folder}/messages/${uid}/attachments/${encodeURIComponent(id)}`, { raw: true, timeout: 60000 });
    const name = String(req.query.name || "lampiran").replace(/[^\w.\- ()]/g, "_").slice(0, 120);
    res.set("Content-Type", "application/octet-stream");
    res.set("Content-Disposition", `attachment; filename="${name}"`);
    res.set("X-Content-Type-Options", "nosniff");
    res.send(Buffer.from(await r.arrayBuffer()));
  }),

  // POST /v2/mail/flag {folder, uid, read?: bool, flagged?: bool}
  flag: wrap(async (req, res) => {
    const folder = folderOf(req.body?.folder), uid = uidOf(req.body?.uid);
    const add = [], rem = [];
    if (req.body.read === true || req.body.read === "true") add.push("\\Seen");
    if (req.body.read === false || req.body.read === "false") rem.push("\\Seen");
    if (req.body.flagged === true || req.body.flagged === "true") add.push("\\Flagged");
    if (req.body.flagged === false || req.body.flagged === "false") rem.push("\\Flagged");
    await call(`/folders/${folder}/messages/${uid}`, { method: "PATCH", body: { ...(add.length ? { addFlags: add } : {}), ...(rem.length ? { removeFlags: rem } : {}) } });
    res.json({ status: 99 });
  }),

  // POST /v2/mail/move {folder, uid, target}  (hapus = pindah ke INBOX.Trash)
  move: wrap(async (req, res) => {
    const folder = folderOf(req.body?.folder), uid = uidOf(req.body?.uid);
    const target = String(req.body?.target || "");
    if (!FOLDER_RE.test(target)) throw new MailError(400, "Folder tujuan tidak valid");
    await call(`/folders/${folder}/messages/${uid}/move`, { method: "POST", body: { targetFolder: target } });
    res.json({ status: 99 });
  }),

  // POST /v2/mail/send (multipart) to, cc, bcc, subject, text, reply_folder, reply_uid, mode=reply|forward, files[]
  send: wrap(async (req, res) => {
    const b = req.body || {};
    const to = addrList(b.to), cc = addrList(b.cc), bcc = addrList(b.bcc);
    if (!to.length && !cc.length && !bcc.length) throw new MailError(400, "Isi minimal satu penerima");
    const subject = String(b.subject || "").slice(0, 300);
    const text = String(b.text || "");
    if (!text.trim() && !(req.files || []).length) throw new MailError(400, "Isi pesan masih kosong");
    const files = (req.files || []).map((f) => ({ filename: f.originalname.slice(0, 150), content: f.buffer.toString("base64"), contentType: f.mimetype || "application/octet-stream" }));
    const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const html = `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5">${esc(text).replace(/\n/g, "<br>")}</div>`
      + (b.quote_html ? `<br><blockquote style="margin:0 0 0 8px;border-left:2px solid #ccc;padding-left:8px;color:#555">${String(b.quote_html).slice(0, 500000)}</blockquote>` : "");
    const body = { to, cc, bcc, subject, text, html, displayName: process.env.MAIL_DISPLAY_NAME || "PT. Remora Era Mandiri", attachments: files };
    if (b.reply_uid && b.reply_folder) {
      const ref = { uid: uidOf(b.reply_uid), folder: decodeURIComponent(folderOf(b.reply_folder)) };
      if (b.mode === "forward") body.forwardOf = ref; else body.inReplyTo = ref;
    }
    await call("/send", { method: "POST", body, timeout: 60000 });
    res.json({ status: 99, pesan: "Email terkirim" });
  }),
};
