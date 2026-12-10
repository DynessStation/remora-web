// Hash password dengan scrypt bawaan Node (tanpa dependensi tambahan).
const crypto = require("crypto");

const N = 16384, r = 8, p = 1, KEYLEN = 64;

function hash(password) {
  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(String(password), salt, KEYLEN, { N, r, p });
  return `scrypt$${N}$${r}$${p}$${salt.toString("base64")}$${key.toString("base64")}`;
}

function verify(password, stored) {
  const parts = String(stored || "").split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, n, rr, pp, salt, key] = parts;
  const expected = Buffer.from(key, "base64");
  const got = crypto.scryptSync(String(password), Buffer.from(salt, "base64"), expected.length, { N: +n, r: +rr, p: +pp });
  return crypto.timingSafeEqual(expected, got);
}

// Aturan password admin: minimal 10 karakter, ada huruf dan angka.
function weakReason(password) {
  const s = String(password || "");
  if (s.length < 10) return "Password minimal 10 karakter";
  if (!/[a-zA-Z]/.test(s) || !/[0-9]/.test(s)) return "Password harus berisi huruf dan angka";
  return null;
}

module.exports = { hash, verify, weakReason };
