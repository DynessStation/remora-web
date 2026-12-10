import type { APIRoute } from "astro";
import { api } from "../lib/api";
import { newsUrl } from "../lib/news";

export const GET: APIRoute = async ({ site }) => {
  const [articles, cats, pagesRes] = await Promise.all([
    api<any>("/public/article-index"),
    api<any>("/public/categories"),
    api<any>("/client/sitepages"),
  ]);
  const base = site!.href.replace(/\/$/, "");
  const urls: { loc: string; lastmod?: string; priority?: string }[] = [
    { loc: "/", priority: "1.0" },
    { loc: "/product", priority: "0.9" },
    { loc: "/artikel", priority: "0.8" },
  ];
  const cmsPages: { slug: string; updated_at: string }[] = pagesRes?.status === 99 ? pagesRes.data : [];
  for (const p of cmsPages) if (!["home", "404", "berita", "product"].includes(p.slug)) urls.push({ loc: `/${p.slug}`, lastmod: p.updated_at, priority: "0.7" });
  for (const c of cats?.data ?? []) urls.push({ loc: `/product?kategori=${c.slug}`, priority: "0.7" });
  for (const n of articles?.data ?? []) urls.push({ loc: newsUrl(n.slug), lastmod: String(n.updated_at).replace(" ", "T"), priority: "0.6" });
  const xmlEsc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map((u) => `  <url><loc>${xmlEsc(base + u.loc)}</loc>${u.lastmod ? `<lastmod>${new Date(u.lastmod).toISOString().slice(0, 10)}</lastmod>` : ""}${u.priority ? `<priority>${u.priority}</priority>` : ""}</url>`)
  .join("\n")}
</urlset>`;
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
};
