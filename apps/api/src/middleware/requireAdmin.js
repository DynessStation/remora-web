// Wajib token admin (dari /adminweb/akun/login) di header: Authorization: Bearer <token>
const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/env');

module.exports = function requireAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ pesan: 'Silakan login dulu' });
  try {
    req.admin = jwt.verify(token, jwtSecret);
    return next();
  } catch (e) {
    return res.status(401).json({ pesan: 'Sesi login habis, silakan login lagi' });
  }
};
