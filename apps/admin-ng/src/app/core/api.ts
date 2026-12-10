import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { SILENT } from './net/default.interceptor';

/* ---------------- Tipe data ---------------- */

export type SectionType = 'page_header' | 'html' | 'superior_products' | 'galery' | 'career_list';

export interface SitePageSummary {
  id: number;
  slug: string;
  name: string;
  title: string;
  status: number;
  updated_at: string;
  sections: number;
}
export interface SitePage {
  id: number;
  slug: string;
  name: string;
  title: string;
  meta_description: string | null;
  keywords: string | null;
  og_title: string | null;
  og_description: string | null;
  og_image: string | null;
  status: number;
  updated_at: string;
}
export interface SiteSection {
  id?: number;
  page_id?: number;
  section_key?: string;
  label: string;
  type: SectionType;
  data: Record<string, any>;
  roworder?: number;
  status: number;
}
export interface SitePhone {
  label: string;
  display: string;
  wa: string;
}
export interface SiteSettings {
  company: string;
  shortAddress: string;
  mapsUrl: string;
  topbarHours: string;
  email: string;
  phones: SitePhone[];
  socials: { tiktok?: string; linkedin?: string; instagram?: string; facebook?: string };
  hours: Array<{ days: string; time: string }>;
  footerCredit?: { text: string; url: string; year: string };
}

export const SECTION_TYPES: Array<{ type: SectionType; label: string; hint: string; icon: string }> = [
  { type: 'page_header', label: 'Header halaman', hint: 'Judul besar dengan gambar latar di atas halaman', icon: 'picture' },
  { type: 'html', label: 'Konten bebas (HTML)', hint: 'Teks, gambar, kartu, dsb. Ditulis dalam HTML dengan class Bootstrap', icon: 'code' },
  { type: 'superior_products', label: 'Produk unggulan', hint: 'Carousel produk yang ditandai unggulan di menu Produk', icon: 'star' },
  { type: 'galery', label: 'Galeri foto & video', hint: 'Isi diambil dari menu Galeri', icon: 'appstore' },
  { type: 'career_list', label: 'Daftar lowongan', hint: 'Isi diambil dari data karier', icon: 'solution' },
];

export interface Category {
  id: string;
  name: string;
  roworder: number;
}
export interface Product {
  idproduct: string;
  idcategoryproduct: string;
  categoryproduct: string;
  name: string;
  image: string;
  description: string;
  price: string | number | null;
  is_pricedisplayed: number;
  is_superior: number;
}
export interface News {
  id: string;
  title: string;
  slug: string;
  description: string;
  content?: string;
  thumbnail: string;
  author: string;
  keyword: string;
  is_featured: number;
}
export interface GaleryItem {
  id: number;
  filename: string;
  format: string;
  size: number;
  url: string;
}
export interface RunningText {
  id: string;
  text: string;
  status: number;
  updated_at: string;
}
export interface VisitorStats {
  total: number;
  today: number;
  month: number;
}
export interface Visitor {
  ip_address: string;
  user_agent: string;
  created_at: string;
}

export interface Account {
  id: string;
  username: string;
  name: string;
  email: string | null;
  role: 'superadmin' | 'admin' | 'editor';
  role_label: string;
  position: string;
  active: boolean;
  created_at: string;
  last_login_at: string | null;
}

interface Res<T> {
  status: number;
  pesan?: string;
  data: T;
  id?: number;
  url?: string;
}

export const ADMIN_BASE = 'adminweb/controlpanel';

/** Ubah objek biasa menjadi FormData (API lama memakai multipart/urlencoded). */
export function toForm(obj: Record<string, unknown>, files: Record<string, File | null | undefined> = {}): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    fd.append(k, typeof v === 'boolean' ? (v ? '1' : '0') : String(v));
  }
  for (const [k, f] of Object.entries(files)) if (f) fd.append(k, f);
  return fd;
}

@Injectable({ providedIn: 'root' })
export class AdminApi {
  private http = inject(HttpClient);

  get<T>(path: string, params: Record<string, string | number> = {}, silent = false): Promise<T> {
    return firstValueFrom(
      this.http.get<Res<T>>(`${ADMIN_BASE}/${path}`, { params, context: new HttpContext().set(SILENT, silent) }),
    ).then((r) => r.data);
  }
  post<T = unknown>(path: string, body: unknown): Promise<Res<T>> {
    return firstValueFrom(this.http.post<Res<T>>(`${ADMIN_BASE}/${path}`, body));
  }

  /* ----- Halaman website ----- */
  pages() {
    return this.get<SitePageSummary[]>('site/pages');
  }
  page(id: number) {
    return this.get<{ page: SitePage; sections: SiteSection[] }>('site/page', { id });
  }
  savePage(page: Partial<SitePage>) {
    return this.post('site/page', page);
  }
  saveSection(s: SiteSection) {
    return this.post('site/section', s);
  }
  deleteSection(id: number) {
    return this.post('site/section/delete', { id });
  }
  reorderSections(ids: number[]) {
    return this.post('site/section/reorder', { ids });
  }
  settings() {
    return this.get<Record<string, any>>('site/settings');
  }
  saveSettings(value: SiteSettings) {
    return this.post('site/settings', { key: 'site', value });
  }
  async uploadImage(file: File): Promise<string> {
    const r = await this.post<never>('site/upload', toForm({}, { image: file }));
    return r.url!;
  }

  /* ----- Akun ----- */
  async accounts(): Promise<{ data: Account[]; roles: { value: string; label: string }[] }> {
    const r = await firstValueFrom(this.http.get<{ data: Account[]; roles: { value: string; label: string }[] }>(`${ADMIN_BASE}/accounts`));
    return r;
  }
  createAccount(v: Record<string, unknown>) {
    return this.post('accounts/create', v);
  }
  updateAccount(v: Record<string, unknown>) {
    return this.post('accounts/update', v);
  }
  resetAccountPassword(id: string, password: string) {
    return this.post('accounts/password', { id, password });
  }
  changeOwnPassword(old_password: string, new_password: string) {
    return this.post<never>('me/password', { old_password, new_password }) as Promise<{ status: number; token?: string }>;
  }

  /* ----- Running text ----- */
  runningText() {
    return this.get<RunningText[]>('getrunningtext');
  }
  saveRunningText(v: { id: string; text: string; status: number }) {
    return this.post('updaterunningtext', toForm(v));
  }

  /* ----- Kategori & produk ----- */
  categories() {
    return this.get<Category[]>('getcategoryproduct');
  }
  addCategory(name: string) {
    return this.post('addcategoryproduct', toForm({ name }));
  }
  updateCategory(v: { id: string; name: string; roworder: number }) {
    return this.post('updatecategoryproduct', toForm(v));
  }
  product(id: string) {
    return this.get<Product>('getproductbyid', { id });
  }
  addProduct(v: Record<string, unknown>, image: File) {
    return this.post('addproduct', toForm(v, { image }));
  }
  updateProduct(v: Record<string, unknown>, image?: File | null) {
    return this.post('updateproduct', toForm(v, { image }));
  }
  deleteProduct(id: string) {
    return this.post('deleteproduct', toForm({ id }));
  }

  /* ----- Berita ----- */
  news(id: string) {
    return this.get<News>('getnewsbyid', { id });
  }
  addNews(v: Record<string, unknown>, thumbnail?: File | null) {
    return this.post('addnews', toForm(v, { thumbnail }));
  }
  updateNews(v: Record<string, unknown>, thumbnail?: File | null) {
    return this.post('updatenews', toForm(v, { thumbnail }));
  }
  deleteNews(id: string) {
    return this.post('deletenews', toForm({ id }));
  }
  async uploadNewsImage(file: File): Promise<string> {
    const r = await this.post<never>('uploadnewsimg', toForm({}, { image: file }));
    return r.url!;
  }

  /* ----- Galeri ----- */
  galery() {
    return this.get<GaleryItem[]>('getgalery');
  }
  addGalery(file: File) {
    return this.post('addgalery', toForm({}, { file }));
  }
  deleteGalery(id: number) {
    return this.post('deletegalery', toForm({ id }));
  }

  /* ----- Dashboard ----- */
  visitorStats() {
    return this.get<VisitorStats>('visitorstats');
  }
  recentVisitors() {
    return this.get<Visitor[]>('recentvisitors');
  }
}
