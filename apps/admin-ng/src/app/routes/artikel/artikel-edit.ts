import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AdminApi, errMsg } from '@core';
import { environment } from '@env/environment';
import { SHARED_IMPORTS } from '@shared';
import { NzMessageService } from 'ng-zorro-antd/message';
import { QuillEditorComponent } from 'ngx-quill';
import type Quill from 'quill';

interface NewsForm {
  id?: string;
  title: string;
  slug: string;
  description: string;
  content: string;
  author: string;
  keyword: string;
  is_featured: boolean;
  thumbnail?: string;
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

@Component({
  selector: 'app-artikel-edit',
  template: `
    <page-header [title]="f.id ? 'Ubah berita' : 'Tulis berita'" [autoBreadcrumb]="false" [breadcrumb]="bc" [action]="action">
      <ng-template #bc>
        <nz-breadcrumb>
          <nz-breadcrumb-item><a routerLink="/dashboard">Beranda</a></nz-breadcrumb-item>
          <nz-breadcrumb-item><a routerLink="/berita">Berita</a></nz-breadcrumb-item>
          <nz-breadcrumb-item>{{ f.id ? 'Ubah' : 'Baru' }}</nz-breadcrumb-item>
        </nz-breadcrumb>
      </ng-template>
      <ng-template #action>
        @if (f.id) {
          <a nz-button [href]="site + '/berita/' + f.slug" target="_blank" rel="noopener"><nz-icon nzType="export" /> Lihat</a>
        }
        <button nz-button nzType="primary" (click)="save()" [nzLoading]="saving()"><nz-icon nzType="save" /> Simpan</button>
      </ng-template>
    </page-header>

    @if (ready()) {
      <form nz-form nzLayout="vertical" (ngSubmit)="save()">
        <div nz-row [nzGutter]="16">
          <div nz-col [nzXs]="24" [nzXl]="16">
            <nz-card>
              <nz-form-item>
                <nz-form-label nzRequired>Judul</nz-form-label>
                <nz-form-control>
                  <input nz-input nzSize="large" name="title" [(ngModel)]="f.title" (ngModelChange)="onTitle($event)" maxlength="255" />
                </nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label nzRequired>Isi berita</nz-form-label>
                <nz-form-control>
                  <quill-editor name="content" [(ngModel)]="f.content" format="html" class="editor" placeholder="Tulis isi berita…" (onEditorCreated)="onEditor($event)" />
                </nz-form-control>
              </nz-form-item>
            </nz-card>
          </div>
          <div nz-col [nzXs]="24" [nzXl]="8">
            <nz-card nzTitle="Gambar utama" class="mb-md">
              <div class="thumb" (click)="file.click()" (keyup.enter)="file.click()" tabindex="0" role="button" aria-label="Pilih gambar utama">
                @if (preview() || f.thumbnail) {
                  <img [src]="preview() || f.thumbnail" alt="Gambar utama" />
                } @else {
                  <nz-icon nzType="picture" class="pic" />
                  <span>Pilih gambar</span>
                }
              </div>
              <input #file type="file" accept="image/jpeg,image/png,image/webp" hidden (change)="pick($event)" />
              <div class="text-grey text-sm mt-sm">Disarankan 1200×630 px. Dipakai juga saat link dibagikan.</div>
            </nz-card>
            <nz-card nzTitle="Detail & SEO">
              <nz-form-item>
                <nz-form-label nzRequired>Alamat (slug)</nz-form-label>
                <nz-form-control [nzExtra]="'www.remora.co.id/berita/' + (f.slug || '…')">
                  <input nz-input name="slug" [(ngModel)]="f.slug" (ngModelChange)="slugTouched = true" />
                </nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label nzRequired>Ringkasan</nz-form-label>
                <nz-form-control [nzExtra]="(f.description || '').length + '/160 karakter disarankan'">
                  <textarea nz-input name="desc" rows="3" [(ngModel)]="f.description"></textarea>
                </nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label>Penulis</nz-form-label>
                <nz-form-control><input nz-input name="author" [(ngModel)]="f.author" /></nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label>Kata kunci (pisahkan dengan koma)</nz-form-label>
                <nz-form-control><input nz-input name="keyword" [(ngModel)]="f.keyword" /></nz-form-control>
              </nz-form-item>
              <label nz-checkbox name="feat" [(ngModel)]="f.is_featured">Berita unggulan</label>
            </nz-card>
          </div>
        </div>
      </form>
    } @else {
      <nz-card><nz-skeleton [nzActive]="true" [nzParagraph]="{ rows: 12 }" /></nz-card>
    }
  `,
  styles: `
    .editor { display: block; }
    :host ::ng-deep .editor .ql-container { min-height: 420px; font-size: 15px; }
    :host ::ng-deep .editor .ql-editor img { max-width: 100%; }
    .thumb { aspect-ratio: 1200 / 630; border: 1px dashed #d9d9d9; border-radius: 8px; display: flex; flex-direction: column; align-items: center;
      justify-content: center; gap: 6px; cursor: pointer; overflow: hidden; background: #fafafa; color: rgba(0, 0, 0, 0.45); }
    .thumb:hover, .thumb:focus { border-color: #d81324; outline: none; }
    .thumb img { width: 100%; height: 100%; object-fit: cover; }
    .pic { font-size: 28px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...SHARED_IMPORTS, QuillEditorComponent],
})
export class ArtikelEdit {
  private api = inject(AdminApi);
  private msg = inject(NzMessageService);
  private router = inject(Router);
  id = input<string>();
  site = environment['siteUrl'];
  ready = signal(false);
  saving = signal(false);
  preview = signal('');
  slugTouched = false;
  f: NewsForm = { title: '', slug: '', description: '', content: '', author: 'Admin Remora', keyword: '', is_featured: false };
  private thumbnail: File | null = null;

  constructor() {
    effect(() => {
      const id = this.id();
      if (!id) {
        this.ready.set(true);
        return;
      }
      this.slugTouched = true;
      this.api.news(id).then((d) => {
        const n = Array.isArray(d) ? d[0] : d;
        this.f = {
          id: n.id,
          title: n.title,
          slug: n.slug,
          description: n.description ?? '',
          content: n.content ?? '',
          author: n.author ?? '',
          keyword: n.keyword ?? '',
          is_featured: !!+n.is_featured,
          thumbnail: n.thumbnail,
        };
        this.ready.set(true);
      });
    });
  }

  onTitle(t: string): void {
    if (!this.slugTouched) this.f.slug = slugify(t);
  }

  /** Tombol gambar di editor: unggah ke server lalu sisipkan URL-nya (bukan base64). */
  onEditor(q: Quill): void {
    const toolbar = q.getModule('toolbar') as { addHandler: (n: string, fn: () => void) => void };
    toolbar.addHandler('image', () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/jpeg,image/png,image/webp,image/gif';
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) return void this.msg.warning('Maksimal 5 MB per gambar');
        const loading = this.msg.loading('Mengunggah gambar…', { nzDuration: 0 }).messageId;
        try {
          const url = await this.api.uploadNewsImage(file);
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
    if (file.size > 5 * 1024 * 1024) return void this.msg.warning('Maksimal 5 MB');
    this.thumbnail = file;
    this.preview.set(URL.createObjectURL(file));
  }

  async save(): Promise<void> {
    const f = this.f;
    // Slug berita lama dibiarkan apa adanya supaya link yang sudah tersebar tidak rusak.
    f.slug = f.id ? f.slug.trim() : slugify(f.slug || f.title);
    if (!f.title.trim() || !f.slug || !f.description.trim() || !f.content?.trim()) {
      this.msg.warning('Judul, slug, ringkasan, dan isi berita wajib diisi');
      return;
    }
    if (!f.id && !this.thumbnail) {
      this.msg.warning('Pilih gambar utama');
      return;
    }
    const body = {
      id: f.id,
      title: f.title.trim(),
      slug: f.slug,
      description: f.description.trim(),
      content: f.content,
      author: f.author,
      keyword: f.keyword,
      is_featured: f.is_featured ? 1 : 0,
    };
    this.saving.set(true);
    try {
      if (f.id) await this.api.updateNews(body, this.thumbnail);
      else await this.api.addNews(body, this.thumbnail);
      this.msg.success('Berita disimpan');
      this.router.navigateByUrl('/berita');
    } catch {
      /* pesan dari interceptor */
    } finally {
      this.saving.set(false);
    }
  }
}
