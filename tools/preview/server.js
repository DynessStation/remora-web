// Preview lokal website + admin tanpa mengubah kode aslinya.
// - Website  : http://localhost:5500  (meniru nginx: /about -> about.html, 404.html)
// - Admin    : http://localhost:5600
// Semua alamat API produksi di HTML/JS diganti ke API lokal, jadi preview
// tidak pernah menulis ke database produksi.
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
const PROD_API = 'https://webapi.remora.co.id';
const LOCAL_API = process.env.PREVIEW_API || 'http://localhost:9100';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.gif': 'image/gif', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.ttf': 'font/ttf', '.eot': 'application/vnd.ms-fontobject', '.mp4': 'video/mp4', '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
};
const REWRITE = new Set(['.html', '.js']);

function resolveFile(dir, urlPath) {
  const clean = path.normalize(decodeURIComponent(urlPath)).replace(/^([/\\])+/, '');
  const base = path.join(dir, clean);
  if (!base.startsWith(dir)) return null;
  for (const c of [base, base + '.html', path.join(base, 'index.html')]) {
    try { if (fs.statSync(c).isFile()) return c; } catch {}
  }
  return null;
}

function send(res, file, status = 200) {
  const ext = path.extname(file).toLowerCase();
  let body = fs.readFileSync(file);
  if (REWRITE.has(ext)) body = Buffer.from(body.toString('utf8').split(PROD_API).join(LOCAL_API));
  res.writeHead(status, { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  res.end(body);
}

function proxyToApi(req, res) {
  const target = new URL(req.url, LOCAL_API);
  http.get(target, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); })
    .on('error', () => { res.writeHead(502); res.end('API lokal belum jalan'); });
}

function site(name, dir, port, opts = {}) {
  http.createServer((req, res) => {
    const urlPath = req.url.split('?')[0];
    if (opts.apiPaths && opts.apiPaths.some((p) => urlPath.startsWith(p))) return proxyToApi(req, res);
    const file = resolveFile(dir, urlPath);
    if (file) return send(res, file);
    const notFound = opts.notFound && path.join(dir, opts.notFound);
    if (notFound && fs.existsSync(notFound)) return send(res, notFound, 404);
    res.writeHead(404); res.end('Not found');
  }).listen(port, '127.0.0.1', () => console.log(`${name.padEnd(8)} http://localhost:${port}`));
}

site('Website', path.join(ROOT, 'apps/website'), 5500, { notFound: '404.html', apiPaths: ['/sitemap.xml', '/snap/'] });
site('Admin', path.join(ROOT, 'apps/admin'), 5600);
console.log(`API      ${LOCAL_API} (harus dijalankan terpisah)`);
