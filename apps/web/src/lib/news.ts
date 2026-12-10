import { api } from "./api";
export interface Article {
  title: string; slug: string; description: string; thumbnail: string; author: string; keywords: string[]; created_at: string; featured: boolean;
  content?: string; seo_title?: string; seo_description?: string; updated_at?: string;
}
export const PAGE_SIZE = 12;
export async function getArticles(o: { page?: number; q?: string; tag?: string; size?: number } = {}) {
  const p = new URLSearchParams({ page: String(o.page || 1), size: String(o.size || PAGE_SIZE) });
  if (o.q) p.set("q", o.q);
  if (o.tag) p.set("tag", o.tag);
  const r = await api<any>(`/public/articles?${p}`);
  return { items: (r?.status === 99 ? r.data : []) as Article[], total: Number(r?.total || 0) };
}
export async function getArticle(slug: string) {
  const r = await api<any>(`/public/article?slug=${encodeURIComponent(slug)}`);
  if (r?.redirect) return { redirect: r.redirect as string };
  return r?.status === 99 && r.data ? { article: r.data as Article, related: (r.related || []) as Article[] } : null;
}
export async function getKeywords(size = 16) {
  const r = await api<any>(`/public/keywords?size=${size}`);
  return (r?.status === 99 ? r.data : []) as { keyword: string; total: number }[];
}
export const newsUrl = (slug: string) => `/artikel/${encodeURIComponent(slug)}`;
export const tagUrl = (k: string) => `/artikel?tag=${encodeURIComponent(k)}`;
