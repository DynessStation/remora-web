import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

export type SectionType = 'page_header' | 'html' | 'superior_products' | 'galery' | 'career_list';

export interface SitePageSummary { id: number; slug: string; name: string; title: string; status: number; updated_at: string; sections: number }
export interface SitePage {
  id: number; slug: string; name: string; title: string; meta_description: string | null; keywords: string | null;
  og_title: string | null; og_description: string | null; og_image: string | null; status: number; updated_at: string;
}
export interface SiteSection { id?: number; page_id?: number; section_key?: string; label: string; type: SectionType; data: any; roworder?: number; status: number }
export interface SiteSettings {
  company: string; shortAddress: string; mapsUrl: string; topbarHours: string; email: string;
  phones: { label: string; display: string; wa: string }[];
  socials: { tiktok?: string; linkedin?: string; instagram?: string; facebook?: string };
  hours: { days: string; time: string }[];
  footerCredit?: { text: string; url: string; year: string };
}

export const SECTION_TYPES: { type: SectionType; label: string; hint: string }[] = [
  { type: 'page_header', label: 'Header halaman', hint: 'Judul besar dengan gambar latar di atas halaman' },
  { type: 'html', label: 'Konten bebas (HTML)', hint: 'Teks, gambar, kartu, dsb. Ditulis dalam HTML dengan class Bootstrap' },
  { type: 'superior_products', label: 'Produk unggulan', hint: 'Carousel produk yang ditandai unggulan di menu Produk' },
  { type: 'galery', label: 'Galeri foto & video', hint: 'Isi diambil dari menu Galeri' },
  { type: 'career_list', label: 'Daftar lowongan', hint: 'Isi diambil dari data karier' },
];

interface Res<T> { status: number; pesan?: string; data: T; id?: number; url?: string }

@Injectable({ providedIn: 'root' })
export class SiteApi {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/adminweb/controlpanel/site`;

  private get<T>(path: string) {
    return firstValueFrom(this.http.get<Res<T>>(this.base + path)).then((r) => r.data);
  }
  private post<T = unknown>(path: string, body: unknown) {
    return firstValueFrom(this.http.post<Res<T>>(this.base + path, body));
  }

  pages() { return this.get<SitePageSummary[]>('/pages'); }
  page(id: number) { return this.get<{ page: SitePage; sections: SiteSection[] }>(`/page?id=${id}`); }
  savePage(page: Partial<SitePage>) { return this.post('/page', page); }
  saveSection(s: SiteSection) { return this.post('/section', s); }
  deleteSection(id: number) { return this.post('/section/delete', { id }); }
  reorder(ids: number[]) { return this.post('/section/reorder', { ids }); }
  settings() { return this.get<Record<string, any>>('/settings'); }
  saveSettings(value: SiteSettings) { return this.post('/settings', { key: 'site', value }); }
  async upload(file: File): Promise<string> {
    const fd = new FormData();
    fd.append('image', file);
    const r = await this.post<never>('/upload', fd);
    return r.url!;
  }
}

export const errMsg = (e: any) => e?.error?.pesan || e?.message || 'Terjadi kesalahan';
