import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AdminApi, errMsg } from '@core';
import { environment } from '@env/environment';
import { SHARED_IMPORTS } from '@shared';
import { NzMessageService } from 'ng-zorro-antd/message';
import { QuillEditorComponent } from 'ngx-quill';
import type Quill from 'quill';

/** Sama dengan aturan slug di server: huruf kecil, strip, maksimal 80 karakter di batas kata. */
export function slugify(s: string): string {
  const x = s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' dan ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return x.length <= 80 ? x : x.slice(0, 81).replace(/-[^-]*$/, '');
}
export const titleCase = (s: string) =>
  s.replace(/\s+/g, ' ').toLowerCase().replace(/(^|[\s\-'(])(\p{L})/gu, (_m, a: string, b: string) => a + b.toUpperCase());

interface Form {
  id?: string;
  title: string;
  description: string;
  content: string;
  author: string;
  keywords: string[];
  featured: boolean;
  seo_title: string;
  seo_description: string;
  thumbnail?: string | null;
  slug?: string;
}

@Component({
  selector: 'app-artikel-edit',
  template: `
    <page-header [title]="f.id ? 'Ubah artikel' : 'Tulis artikel'" [autoBreadcrumb]="false" [breadcrumb]="bc" [action]="action">
      <ng-template #bc>
        <nz-breadcrumb>
          <nz-breadcrumb-item><a routerLink="/">Beranda</a></nz-breadcrumb-item>
          <nz-breadcrumb-item><a routerLink="/artikel">Artikel</a></nz-breadcrumb-item>
          <nz-breadcrumb-item>{{ f.id ? 'Ubah' : 'Tulis' }}</nz-breadcrumb-item>
        </nz-breadcrumb>
      </ng-template>
      <ng-template #action>
        @if (f.slug) {
          <a nz-button [href]="site + '/artikel/' + f.slug" target="_blank" rel="noopener"><nz-icon nzType="export" /> Lihat di website</a>
        }
        <button nz-button nzType="primary" [nzLoading]="saving()" (click)="save()"><nz-icon nzType="save" /> {{ f.id ? 'Simpan' : 'Terbitkan' }}</button>
      </ng-template>
    </page-header>

    @if (!ready()) {
      <nz-card><nz-skeleton [nzActive]="true" [nzParagraph]="{ rows: 10 }" /></nz-card>
    } @else {
      <form nz-form nzLayout="vertical" (ngSubmit)="save()">
        <div nz-row [nzGutter]="16">
          <div nz-col [nzXs]="24" [nzLg]="16">
            <nz-card>
              <nz-form-item>
                <nz-form-label nzRequired>Judul</nz-form-label>
                <nz-form-control [nzExtra]="'Alamat: ' + site.replace('http://', '').replace('https://', '') + '/artikel/' + (slug() || '…')">
                  <input nz-input name="title" [ngModel]="f.title" (ngModelChange)="f.title = $event; title.set($event)" maxlength="200"
                    placeholder="mis. Cara Memilih Kampas Rem yang Aman" />
                </nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label nzRequired>Ringkasan</nz-form-label>
                <nz-form-control nzExtra="1-2 kalimat. Tampil di daftar artikel.">
                  <textarea nz-input name="desc" [(ngModel)]="f.description" rows="2" maxlength="300"></textarea>
                </nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label nzRequired>Isi artikel</nz-form-label>
                <nz-form-control>
                  <quill-editor name="content" [(ngModel)]="f.content" format="html" class="editor" placeholder="Tulis isi artikel…"
                    (onEditorCreated)="onEditor($event)" />
                </nz-form-control>
              </nz-form-item>
            </nz-card>

            <nz-card nzTitle="SEO (tampilan di Google & saat dibagikan)" class="mt-md">
              <nz-form-item>
                <nz-form-label>Judul SEO</nz-form-label>
                <nz-form-control [nzExtra]="counter(seoTitle(), 60)">
                  <input nz-input name="seot" [(ngModel)]="f.seo_title" maxlength="120" [placeholder]="f.title" />
                </nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label>Deskripsi SEO</nz-form-label>
                <nz-form-control [nzExtra]="counter(seoDesc(), 160)">
                  <textarea nz-input name="seod" [(ngModel)]="f.seo_description" rows="3" maxlength="300" [placeholder]="f.description"></textarea>
                </nz-form-control>
              </nz-form-item>
              <div class="serp">
                <div class="serp-url">www.remora.co.id › artikel › {{ slug() || '…' }}</div>
                <div class="serp-title">{{ seoTitle() || 'Judul artikel' }}</div>
                <div class="serp-desc">{{ seoDesc() || 'Deskripsi artikel akan tampil di sini.' }}</div>
              </div>
            </nz-card>
          </div>

          <div nz-col [nzXs]="24" [nzLg]="8">
            <nz-card nzTitle="Gambar utama">
              <label class="thumb" [class.empty]="!(preview() || f.thumbnail)">
                @if (preview() || f.thumbnail) {
                  <img [src]="preview() || f.thumbnail" alt="Gambar utama" />
                } @else {
                  <nz-icon nzType="picture" class="pic" />
                  <span>Pilih gambar</span>
                }
                <input type="file" accept="image/*" (change)="pick($event)" hidden />
              </label>
              <p class="text-grey hint">Ukuran ideal 1200×630 px. Gambar otomatis dikecilkan dan diubah ke WebP saat disimpan.</p>
            </nz-card>

            <nz-card nzTitle="Detail" class="mt-md">
              <nz-form-item>
                <nz-form-label nzRequired>Penulis</nz-form-label>
                <nz-form-control>
                  <input nz-input name="author" [ngModel]="f.author" (ngModelChange)="f.author = $event" (blur)="f.author = titleCase(f.author)" maxlength="80" />
                </nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label>Kata kunci</nz-form-label>
                <nz-form-control nzExtra="Ketik lalu tekan Enter atau koma. Satu kata kunci boleh berisi beberapa kata.">
                  <nz-select name="kw" nzMode="tags" [(ngModel)]="f.keywords" [nzTokenSeparators]="[',']" nzPlaceHolder="mis. kampas rem non asbestos"
                    [nzMaxMultipleCount]="15" nzShowSearch>
                    @for (k of history(); track k.keyword) {
                      <nz-option [nzValue]="k.keyword" [nzLabel]="k.keyword + ' (' + k.total + ')'" />
                    }
                  </nz-select>
                </nz-form-control>
              </nz-form-item>
              <label nz-checkbox name="feat" [(ngModel)]="f.featured">Artikel unggulan (tampil paling atas)</label>
            </nz-card>
          </div>
        </div>
      </form>
    }
  `,
  styles: `
    .editor { display: block; }
    :host ::ng-deep .editor .ql-editor { min-height: 360px; font-size: 15px; }
    .thumb { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; aspect-ratio: 1200 / 630;
      border-radius: 6px; overflow: hidden; cursor: pointer; background: #f5f5f5; border: 1px dashed #d9d9d9; color: #888; }
    .thumb img { width: 100%; height: 100%; object-fit: cover; }
    .pic { font-size: 28px; }
    .hint { margin: 8px 0 0; font-size: 12px; }
    .serp { border: 1px solid #f0f0f0; border-radius: 8px; padding: 12px 14px; background: #fff; font-family: Arial, sans-serif; }
    .serp-url { color: #202124; font-size: 12px; }
    .serp-title { color: #1a0dab; font-size: 18px; line-height: 1.3; margin: 2px 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .serp-desc { color: #4d5156; font-size: 13px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...SHARED_IMPORTS, QuillEditorComponent],
})
export class ArtikelEdit {
  private api = inject(AdminApi);
  private msg = inject(NzMessageService);
  private router = inject(Router);
  id = input<string>();
  site = environment['siteUrl'] as string;
  ready = signal(false);
  saving = signal(false);
  preview = signal('');
  history = signal<{ keyword: string; total: number }[]>([]);
  title = signal('');
  slug = computed(() => slugify(this.title()));
  titleCase = titleCase;
  f: Form = { title: '', description: '', content: '', author: '', keywords: [], featured: false, seo_title: '', seo_description: '' };
  private thumbnail: File | null = null;

  seoTitle = () => (this.f.seo_title || this.f.title || '').trim();
  seoDesc = () => (this.f.seo_description || this.f.description || '').trim();
  counter = (s: string, ideal: number) => `${s.length}/${ideal} karakter${s.length > ideal ? ' (terlalu panjang, akan terpotong di Google)' : ''}`;

  constructor() {
    void this.api.keywordHistory().then((h) => this.history.set(h));
    effect(() => {
      const id = this.id();
      if (!id) {
        this.ready.set(true);
        return;
      }
      void this.api.article(id).then((a) => {
        this.f = {
          id: a.id,
          title: a.title,
          description: a.description ?? '',
          content: a.content ?? '',
          author: a.author ?? '',
          keywords: a.keywords ?? [],
          featured: a.featured,
          seo_title: a.seo_title ?? '',
          seo_description: a.seo_description ?? '',
          thumbnail: a.thumbnail,
          slug: a.slug,
        };
        this.title.set(a.title);
        this.ready.set(true);
      });
    });
  }

  /** Tombol gambar di editor: unggah ke server (otomatis WebP) lalu sisipkan URL-nya. */
  onEditor(q: Quill): void {
    const toolbar = q.getModule('toolbar') as { addHandler: (n: string, fn: () => void) => void };
    toolbar.addHandler('image', () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) return;
        if (file.size > 15 * 1024 * 1024) return void this.msg.warning('Maksimal 15 MB per gambar');
        const loading = this.msg.loading('Mengunggah gambar…', { nzDuration: 0 }).messageId;
        try {
          const url = await this.api.articleImage(file);
          const range = q.getSelection(true);
          q.insertEmbed(range.index, 'image', url, 'user');
          q.setSelection(range.index + 1, 0);
        } catch (e) {
          this.msg.error(errMsg(e));
        } finally {
          this.msg.remove(loading);
        }
      };
      input.click();
    });
  }

  pick(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) return void this.msg.warning('Maksimal 15 MB');
    this.thumbnail = file;
    this.preview.set(URL.createObjectURL(file));
  }

  async save(): Promise<void> {
    const f = this.f;
    f.author = titleCase(f.author.trim());
    const plain = (f.content || '').replace(/<[^>]*>/g, '').trim();
    if (!f.title.trim() || !f.description.trim() || !plain || !f.author) {
      this.msg.warning('Judul, ringkasan, isi, dan penulis wajib diisi');
      return;
    }
    if (!f.id && !this.thumbnail) {
      this.msg.warning('Pilih gambar utama');
      return;
    }
    this.saving.set(true);
    try {
      const r = await this.api.saveArticle(
        {
          id: f.id,
          title: f.title.trim(),
          description: f.description.trim(),
          content: f.content,
          author: f.author,
          keywords: f.keywords.join(','),
          featured: f.featured,
          seo_title: f.seo_title.trim(),
          seo_description: f.seo_description.trim(),
        },
        this.thumbnail,
      );
      if (r.slug && f.slug && r.slug !== f.slug) this.msg.info('Alamat artikel ikut judul baru. Link lama tetap diarahkan ke sini.');
      this.msg.success(f.id ? 'Artikel disimpan' : 'Artikel diterbitkan');
      this.router.navigateByUrl('/artikel');
    } catch {
      /* pesan dari interceptor */
    } finally {
      this.saving.set(false);
    }
  }
}
