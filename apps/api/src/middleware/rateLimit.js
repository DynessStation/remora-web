// Pembatas request sederhana per IP (in-memory, cukup untuk satu proses pm2).
module.exports = function rateLimit({ windowMs, max, message }) {
  const hits = new Map();
  setInterval(() => {
    const now = Date.now();
    for (const [ip, h] of hits) if (h.reset <= now) hits.delete(ip);
  }, windowMs).unref();

  return function (req, res, next) {
    const now = Date.now();
    const ip = req.ip || 'unknown';
    let h = hits.get(ip);
    if (!h || h.reset <= now) { h = { count: 0, reset: now + windowMs }; hits.set(ip, h); }
    h.count += 1;
    if (h.count > max) {
      res.set('Retry-After', String(Math.ceil((h.reset - now) / 1000)));
      return res.status(429).json({ status: 429, pesan: message || 'Terlalu banyak permintaan, coba lagi nanti' });
    }
    next();
  };
};
