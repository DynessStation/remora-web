// ID database tidak pernah dikirim apa adanya. encodeId/decodeId memakai AES-256-GCM
// dengan kunci turunan JWT_SECRET, jadi ID tidak bisa ditebak atau diubah dari luar.
const crypto = require("crypto");
const { jwtSecret } = require("../config/env");

const key = crypto.createHash("sha256").update(`remora-id:${jwtSecret}`).digest();

function encodeId(id, scope = "") {
  const iv = crypto.createHash("sha256").update(`${scope}:${id}`).digest().subarray(0, 12); // deterministik per ID
  const c = crypto.createCipheriv("aes-256-gcm", key, iv);
  c.setAAD(Buffer.from(scope));
  const enc = Buffer.concat([c.update(String(id)), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), enc]).toString("base64url");
}

function decodeId(token, scope = "") {
  try {
    const b = Buffer.from(String(token), "base64url");
    if (b.length < 29) return null;
    const d = crypto.createDecipheriv("aes-256-gcm", key, b.subarray(0, 12));
    d.setAAD(Buffer.from(scope));
    d.setAuthTag(b.subarray(12, 28));
    const v = Buffer.concat([d.update(b.subarray(28)), d.final()]).toString();
    return /^\d+$/.test(v) ? Number(v) : null;
  } catch {
    return null;
  }
}

module.exports = { encodeId, decodeId };
