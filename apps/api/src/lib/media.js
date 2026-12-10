// Olah unggahan supaya ringan di website:
// - gambar -> WebP, lebar maksimal sesuai pemakaian, metadata EXIF dibuang, rotasi diperbaiki
// - video  -> MP4 H.264 maks 1280px + poster WebP (diproses di latar belakang)
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { spawn } = require("child_process");
const sharp = require("sharp");
const { imagesDir } = require("../config/env");

const PRESET = {
  product: { dir: "products", width: 900, quality: 82 },
  article: { dir: "news", width: 1200, quality: 80 },
  articleBody: { dir: "news", width: 1200, quality: 80 },
  galery: { dir: "galery", width: 1920, quality: 80 },
  page: { dir: "pages", width: 1920, quality: 80 },
};
const IMAGE_EXT = /\.(jpe?g|png|gif|webp|avif|heic|heif)$/i;
const VIDEO_EXT = /\.(mp4|mov|m4v|webm)$/i;

function ffmpegBin() {
  if (process.env.FFMPEG_BIN) return process.env.FFMPEG_BIN;
  try { return require("ffmpeg-static") || "ffmpeg"; } catch { return "ffmpeg"; }
}

const baseName = (original, prefix) => {
  const clean = path.basename(original || "file", path.extname(original || "")).toLowerCase()
    .normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50) || "file";
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString("hex")}-${clean}`;
};

async function saveImage(file, kind) {
  const p = PRESET[kind];
  if (!p) throw new Error("Jenis unggahan tidak dikenal");
  if (!IMAGE_EXT.test(file.originalname)) throw Object.assign(new Error("File harus berupa gambar"), { status: 400 });
  const name = `${baseName(file.originalname, kind)}.webp`;
  const dest = path.join(imagesDir, p.dir, name);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const info = await sharp(file.buffer, { failOn: "error" })
    .rotate()
    .resize({ width: p.width, withoutEnlargement: true })
    .webp({ quality: p.quality })
    .toFile(dest);
  return { name, dir: p.dir, width: info.width, height: info.height, size: info.size, format: "webp" };
}

function run(args) {
  return new Promise((ok, no) => {
    const c = spawn(ffmpegBin(), ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: ["ignore", "ignore", "pipe"] });
    let err = "";
    c.stderr.on("data", (d) => (err += d));
    c.on("error", no);
    c.on("close", (code) => (code === 0 ? ok() : no(new Error(err.slice(-300) || `ffmpeg keluar ${code}`))));
  });
}

// Video: simpan dulu file asli (supaya respons cepat), lalu konversi. onDone dipanggil setelah selesai.
function saveVideo(file, kind, onDone) {
  const p = PRESET[kind];
  if (!VIDEO_EXT.test(file.originalname)) throw Object.assign(new Error("File harus berupa video MP4/MOV/WEBM"), { status: 400 });
  const base = baseName(file.originalname, kind);
  const dir = path.join(imagesDir, p.dir);
  fs.mkdirSync(dir, { recursive: true });
  const original = `${base}-asli${path.extname(file.originalname).toLowerCase()}`;
  fs.writeFileSync(path.join(dir, original), file.buffer);
  const name = `${base}.mp4`, poster = `${base}-poster.webp`;
  (async () => {
    try {
      await run(["-i", path.join(dir, original), "-vf", "scale='min(1280,iw)':-2", "-c:v", "libx264", "-preset", "medium", "-crf", "28",
        "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", path.join(dir, name)]);
      await run(["-ss", "1", "-i", path.join(dir, name), "-frames:v", "1", "-vf", "scale='min(960,iw)':-2", path.join(dir, `${base}-poster.png`)]);
      await sharp(path.join(dir, `${base}-poster.png`)).webp({ quality: 75 }).toFile(path.join(dir, poster));
      fs.rmSync(path.join(dir, `${base}-poster.png`), { force: true });
      const meta = await sharp(path.join(dir, poster)).metadata();
      onDone?.(null, { name, poster, size: fs.statSync(path.join(dir, name)).size, width: meta.width, height: meta.height });
    } catch (e) {
      onDone?.(e);
    }
  })();
  return { original, name, poster, dir: p.dir };
}

module.exports = { saveImage, saveVideo, IMAGE_EXT, VIDEO_EXT };
