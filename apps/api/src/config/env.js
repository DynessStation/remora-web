// Semua konfigurasi diambil dari environment (.env). Jangan tulis secret di kode.
// ENV_FILE=.env.preview dipakai untuk preview lokal.
require('dotenv').config({ path: require('path').join(__dirname, '../../', process.env.ENV_FILE || '.env'), quiet: true });

const required = [
  'DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME', 'JWT_SECRET',
  'LOGIN_ID_KEY', 'LOGIN_PASSWORD_KEY',
];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`[config] Variabel .env belum diisi: ${missing.join(', ')}`);
  process.exit(1);
}

module.exports = {
  port: Number(process.env.PORT || 9100),
  publicBaseUrl: (process.env.PUBLIC_BASE_URL || 'https://webapi.remora.co.id').replace(/\/$/, ''),
  imagesDir: process.env.IMAGES_DIR || require('path').join(__dirname, '../../images'),
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  corsOrigins: (process.env.CORS_ORIGINS || 'https://www.remora.co.id,https://remora.co.id,https://webadmin.remora.co.id')
    .split(',').map((s) => s.trim()).filter(Boolean),
};
