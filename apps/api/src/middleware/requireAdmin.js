// Wajib token admin (dari /adminweb/akun/login) di header: Authorization: Bearer <token>.
// Token hanya berlaku kalau akunnya masih aktif dan password belum diganti sejak token dibuat.
const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/env');

const RANK = { editor: 1, admin: 2, superadmin: 3 };

function requireAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ pesan: 'Silakan login dulu' });
  let payload;
  try {
    payload = jwt.verify(token, jwtSecret);
  } catch (e) {
    return res.status(401).json({ pesan: 'Sesi login habis, silakan login lagi' });
  }
  const { loadSession } = require('../controllers/adminweb/ctrl-account');
  loadSession(payload)
    .then((acc) => {
      if (!acc || acc.token_version !== payload.v) return res.status(401).json({ pesan: 'Sesi login tidak berlaku lagi, silakan login lagi' });
      req.admin = payload;
      req.account = acc;
      next();
    })
    .catch(() => res.status(500).json({ pesan: 'Ada kesalahan' }));
}

// Batasi menurut hak akses minimal: requireRole('admin') -> admin & superadmin.
requireAdmin.role = (min) => (req, res, next) =>
  (RANK[req.account?.role] || 0) >= RANK[min] ? next() : res.status(403).json({ status: 1, pesan: 'Hak akses Anda tidak cukup untuk tindakan ini' });

module.exports = requireAdmin;
