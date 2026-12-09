import { api } from "./api";
export interface News { title: string; slug: string; description: string; content: string; thumbnail: string; author: string; keyword: string; created_at: string }
export async function getNewsList() {
  const r = await api<any>("/client/news");
  return {
    featured: (r?.status === 99 ? r.clientDataFeaturedNews : []) as News[],
    basic: (r?.status === 99 ? r.clientDataBasicNews : []) as News[],
  };
}
export async function getNews(slug: string) {
  const r = await api<any>(`/client/newsdetail?slug=${encodeURIComponent(slug)}`);
  return (r?.status === 99 && r.data?.length ? r.data[0] : null) as News | null;
}
export const newsUrl = (slug: string) => `/berita/${encodeURIComponent(slug)}`;
