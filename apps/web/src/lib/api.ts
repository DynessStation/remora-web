// Pemanggil API dengan cache singkat di memori, supaya tiap kunjungan
// tidak selalu memukul database. Konten yang diubah admin muncul dalam <= 60 detik.
const env = (k: string): string | undefined => process.env[k] || (import.meta.env as any)[k];
export const API_URL = (env("API_URL") || "https://webapi.remora.co.id").replace(/\/$/, "");
// Alamat API yang dipakai script di browser (bisa beda dari alamat internal server).
export const PUBLIC_API_URL = (env("PUBLIC_API_URL") || API_URL).replace(/\/$/, "");

const TTL = Number(env("API_CACHE_MS") || 60_000);
const cache = new Map<string, { at: number; data: any }>();

export async function api<T = any>(path: string): Promise<T | null> {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.at < TTL) return hit.data;
  try {
    const res = await fetch(API_URL + path, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return hit?.data ?? null;
    const data = await res.json();
    cache.set(path, { at: Date.now(), data });
    return data;
  } catch (err) {
    console.error("API gagal:", path, (err as Error).message);
    return hit?.data ?? null; // pakai data lama kalau API sedang bermasalah
  }
}

export interface Phone { label: string; display: string; wa: string }
export interface SiteSettings {
  company: string;
  shortAddress: string;
  mapsUrl: string;
  topbarHours: string;
  phones: Phone[];
  email: string;
  socials: { tiktok?: string; linkedin?: string; instagram?: string; facebook?: string };
  hours: { days: string; time: string }[];
  footerCredit?: { text: string; url: string; year: string };
}
export interface Site { settings: SiteSettings; runningText: string | null; categories: { slug: string; name: string }[] }
export interface Section { section_key: string; label: string; type: string; data: any }
export interface Page {
  slug: string; name: string; title: string; meta_description: string | null; keywords: string | null;
  og_title: string | null; og_description: string | null; og_image: string | null; updated_at: string;
}

const FALLBACK_SETTINGS: SiteSettings = {
  company: "PT. Remora Era Mandiri", shortAddress: "Bekasi - Cikarang Utara", mapsUrl: "", topbarHours: "",
  phones: [], email: "info@remora.co.id", socials: {}, hours: [],
};

export async function getSite(): Promise<Site> {
  const r = await api<{ status: number; data: Site }>("/client/site");
  const d = r?.status === 99 ? r.data : null;
  return {
    settings: { ...FALLBACK_SETTINGS, ...(d?.settings as any)?.site },
    runningText: d?.runningText ?? null,
    categories: d?.categories ?? [],
  };
}

export async function getPage(slug: string): Promise<{ page: Page; sections: Section[] } | null> {
  const r = await api<{ status: number; data: { page: Page; sections: Section[] } }>(`/client/page?slug=${encodeURIComponent(slug)}`);
  return r?.status === 99 ? r.data : null;
}

export const esc = (v: unknown) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export const stripHtml = (html: string) => String(html ?? "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

export const tanggal = (d: string) =>
  new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });

export const absUrl = (u: string | null | undefined, site: URL | string) => {
  if (!u) return undefined;
  try { return new URL(u, site).href; } catch { return undefined; }
};
