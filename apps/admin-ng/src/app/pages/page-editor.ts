import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SECTION_TYPES, SectionType, SitePage, SiteSection, SiteApi, errMsg } from '../core/site-api';
import { SectionDialog } from './section-dialog';
import { ImageField } from './image-field';
import { environment } from '../../environments/environment';

const DEFAULTS: Record<SectionType, any> = {
  page_header: { title: '', subtitle: 'PT Remora Era Mandiri | Non Asbestos Brake', image: '/img/carousel-bg-7.jpg' },
  html: { html: '<div class="container-xxl py-5">\n  <div class="container">\n    <h2 class="mb-3">Judul</h2>\n    <p>Isi teks…</p>\n  </div>\n</div>' },
  superior_products: { eyebrow: '// Produk //', title: 'Beberapa Produk Unggulan!' },
  galery: {},
  career_list: { title: 'Peluang Karir', intro: '' },
};

@Component({
  selector: 'app-page-editor',
  imports: [DatePipe, FormsModule, RouterLink, DragDropModule, MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule,
    MatIconModule, MatSlideToggleModule, MatMenuModule, MatProgressBarModule, MatTooltipModule, ImageField],
  template: `
    <a mat-button routerLink="/halaman"><mat-icon>arrow_back</mat-icon> Semua halaman</a>
    @if (loading()) { <mat-progress-bar mode="indeterminate" /> }
    @if (page(); as p) {
      <header class="head">
        <div>
          <h1>{{ p.name }}</h1>
          <p class="muted">{{ path() }} · diubah {{ p.updated_at | date: 'd MMM y, HH:mm' }}</p>
        </div>
        <a mat-stroked-button [href]="site + path()" target="_blank" rel="noopener"><mat-icon>open_in_new</mat-icon> Lihat halaman</a>
      </header>

      <div class="grid">
        <mat-card appearance="outlined">
          <mat-card-header><mat-card-title>Bagian halaman</mat-card-title>
            <mat-card-subtitle>Seret untuk mengubah urutan</mat-card-subtitle></mat-card-header>
          <mat-card-content>
            <div cdkDropList (cdkDropListDropped)="drop($event)" class="list">
              @for (s of sections(); track s.id) {
                <div class="item" cdkDrag [class.off]="!s.status">
                  <mat-icon cdkDragHandle class="handle" aria-label="Seret">drag_indicator</mat-icon>
                  <div class="info">
                    <strong>{{ s.label }}</strong>
                    <span class="muted small">{{ typeName(s.type) }}{{ s.status ? '' : ' · disembunyikan' }}</span>
                  </div>
                  <mat-slide-toggle [checked]="!!s.status" (change)="toggle(s, $event.checked)" [matTooltip]="s.status ? 'Sembunyikan' : 'Tampilkan'" aria-label="Tampilkan bagian" />
                  <button mat-icon-button (click)="edit(s)" aria-label="Edit bagian"><mat-icon>edit</mat-icon></button>
                  <button mat-icon-button (click)="remove(s)" aria-label="Hapus bagian"><mat-icon>delete</mat-icon></button>
                </div>
              } @empty { <p class="muted">Belum ada bagian.</p> }
            </div>
            <button mat-stroked-button [matMenuTriggerFor]="add"><mat-icon>add</mat-icon> Tambah bagian</button>
            <mat-menu #add="matMenu">
              @for (t of types; track t.type) {
                <button mat-menu-item (click)="create(t.type)"><span>{{ t.label }}</span></button>
              }
            </mat-menu>
          </mat-card-content>
        </mat-card>

        <mat-card appearance="outlined">
          <mat-card-header><mat-card-title>SEO & berbagi link</mat-card-title></mat-card-header>
          <mat-card-content class="form">
            <mat-form-field appearance="outline"><mat-label>Nama di admin</mat-label><input matInput [(ngModel)]="p.name" /></mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Judul halaman (title)</mat-label><input matInput [(ngModel)]="p.title" maxlength="255" />
              <mat-hint [class.warn]="(p.title || '').length > 60">{{ (p.title || '').length }}/60 karakter disarankan</mat-hint>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Deskripsi (meta description)</mat-label><textarea matInput rows="4" [(ngModel)]="p.meta_description"></textarea>
              <mat-hint [class.warn]="(p.meta_description || '').length > 160">{{ (p.meta_description || '').length }}/160 karakter disarankan</mat-hint>
            </mat-form-field>
            <mat-form-field appearance="outline"><mat-label>Kata kunci (pisahkan dengan koma)</mat-label><input matInput [(ngModel)]="p.keywords" /></mat-form-field>

            <div class="serp" aria-label="Pratinjau hasil Google">
              <span class="serp-url">www.remora.co.id{{ path() === '/' ? '' : ' › ' + path().slice(1) }}</span>
              <span class="serp-title">{{ p.title }}</span>
              <span class="serp-desc">{{ (p.meta_description || '').slice(0, 160) }}</span>
            </div>

            <h3>Saat dibagikan (WhatsApp, Facebook)</h3>
            <mat-form-field appearance="outline"><mat-label>Judul saat dibagikan</mat-label><input matInput [(ngModel)]="p.og_title" placeholder="Kosongkan = sama dengan judul halaman" /></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>Deskripsi saat dibagikan</mat-label><textarea matInput rows="2" [(ngModel)]="p.og_description"></textarea></mat-form-field>
            <app-image-field label="Gambar saat dibagikan" hint="Disarankan 1200×630 px" [value]="p.og_image || ''" (valueChange)="p.og_image = $event" />
            <mat-slide-toggle [checked]="!!p.status" (change)="p.status = $event.checked ? 1 : 0" [disabled]="p.slug === 'home' || p.slug === '404'">Halaman tayang</mat-slide-toggle>
            <div class="actions"><button mat-flat-button (click)="savePage()" [disabled]="saving()">{{ saving() ? 'Menyimpan…' : 'Simpan SEO' }}</button></div>
          </mat-card-content>
        </mat-card>
      </div>
    }
  `,
  styles: `
    h1 { font: var(--mat-sys-headline-small); margin: 0; }
    h3 { font: var(--mat-sys-title-small); margin: 16px 0 8px; }
    .head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin: 8px 0 16px; }
    .muted { color: var(--mat-sys-on-surface-variant); margin: 4px 0 0; }
    .small { font: var(--mat-sys-body-small); }
    .grid { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 16px; align-items: start; }
    @media (max-width: 1000px) { .grid { grid-template-columns: 1fr; } }
    .list { display: flex; flex-direction: column; gap: 8px; margin: 8px 0 16px; }
    .item { display: flex; align-items: center; gap: 8px; padding: 8px 8px 8px 4px; border: 1px solid var(--mat-sys-outline-variant);
      border-radius: 10px; background: var(--mat-sys-surface); }
    .item.off { opacity: .6; }
    .info { flex: 1; display: flex; flex-direction: column; min-width: 0; }
    .info strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .handle { cursor: grab; color: var(--mat-sys-on-surface-variant); }
    .cdk-drag-preview { box-shadow: var(--mat-sys-level3); }
    .cdk-drag-placeholder { opacity: .3; }
    .form { display: flex; flex-direction: column; }
    .warn { color: var(--mat-sys-error); }
    .serp { display: flex; flex-direction: column; gap: 2px; padding: 12px; border-radius: 8px; background: var(--mat-sys-surface-container-low); margin: 8px 0; }
    .serp-url { font-size: 12px; color: #4d5156; }
    .serp-title { color: #1a0dab; font-size: 18px; line-height: 1.3; }
    .serp-desc { color: #4d5156; font-size: 13px; }
    .actions { display: flex; justify-content: flex-end; margin-top: 16px; }
  `,
})
export class PageEditor {
  private api = inject(SiteApi);
  private dialog = inject(MatDialog);
  private snack = inject(MatSnackBar);
  id = input.required<string>();
  site = environment.siteUrl;
  types = SECTION_TYPES;
  page = signal<SitePage | null>(null);
  sections = signal<SiteSection[]>([]);
  loading = signal(false);
  saving = signal(false);
  path = computed(() => {
    const slug = this.page()?.slug;
    return slug === 'home' ? '/' : slug === '404' ? '/halaman-tidak-ada' : `/${slug}`;
  });

  constructor() {
    effect(() => void this.load(Number(this.id())));
  }

  typeName(t: string) {
    return SECTION_TYPES.find((x) => x.type === t)?.label ?? t;
  }

  private toast(msg: string) {
    this.snack.open(msg, 'OK', { duration: 3500 });
  }

  async load(id: number) {
    this.loading.set(true);
    try {
      const d = await this.api.page(id);
      this.page.set(d.page);
      this.sections.set(d.sections);
    } catch (e) {
      this.toast(errMsg(e));
    } finally {
      this.loading.set(false);
    }
  }

  async savePage() {
    const p = this.page();
    if (!p) return;
    this.saving.set(true);
    try {
      const r = await this.api.savePage(p);
      this.toast(r.pesan || 'Tersimpan');
    } catch (e) {
      this.toast(errMsg(e));
    } finally {
      this.saving.set(false);
    }
  }

  private async saveSection(s: SiteSection) {
    try {
      await this.api.saveSection({ ...s, page_id: this.page()!.id });
      this.toast('Bagian disimpan');
      await this.load(this.page()!.id);
    } catch (e) {
      this.toast(errMsg(e));
    }
  }

  edit(s: SiteSection) {
    this.dialog.open(SectionDialog, { data: s, maxWidth: '95vw', autoFocus: false }).afterClosed()
      .subscribe((res?: SiteSection) => res && this.saveSection(res));
  }

  create(type: SectionType) {
    const label = SECTION_TYPES.find((t) => t.type === type)!.label;
    this.dialog.open(SectionDialog, { data: { type, label, data: structuredClone(DEFAULTS[type]), status: 1 }, maxWidth: '95vw', autoFocus: false })
      .afterClosed().subscribe((res?: SiteSection) => res && this.saveSection(res));
  }

  toggle(s: SiteSection, on: boolean) {
    this.saveSection({ ...s, status: on ? 1 : 0 });
  }

  async remove(s: SiteSection) {
    if (!confirm(`Hapus bagian "${s.label}"? Tindakan ini tidak bisa dibatalkan.`)) return;
    try {
      await this.api.deleteSection(s.id!);
      this.toast('Bagian dihapus');
      this.sections.update((list) => list.filter((x) => x.id !== s.id));
    } catch (e) {
      this.toast(errMsg(e));
    }
  }

  async drop(ev: CdkDragDrop<SiteSection[]>) {
    if (ev.previousIndex === ev.currentIndex) return;
    const list = [...this.sections()];
    moveItemInArray(list, ev.previousIndex, ev.currentIndex);
    this.sections.set(list);
    try {
      await this.api.reorder(list.map((s) => s.id!));
      this.toast('Urutan disimpan');
    } catch (e) {
      this.toast(errMsg(e));
    }
  }
}
