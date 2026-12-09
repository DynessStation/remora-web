import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer } from '@angular/platform-browser';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTabsModule } from '@angular/material/tabs';
import { MatIconModule } from '@angular/material/icon';
import { SECTION_TYPES, SiteSection } from '../core/site-api';
import { ImageField } from './image-field';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-section-dialog',
  imports: [FormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatSlideToggleModule, MatTabsModule, MatIconModule, ImageField],
  template: `
    <h2 mat-dialog-title>{{ s.id ? 'Edit bagian' : 'Tambah bagian' }} · {{ typeLabel }}</h2>
    <mat-dialog-content class="body">
      <mat-form-field appearance="outline" class="full">
        <mat-label>Nama bagian (hanya terlihat di admin)</mat-label>
        <input matInput [(ngModel)]="s.label" />
      </mat-form-field>

      @switch (s.type) {
        @case ('page_header') {
          <mat-form-field appearance="outline" class="full"><mat-label>Judul</mat-label><input matInput [(ngModel)]="s.data.title" /></mat-form-field>
          <mat-form-field appearance="outline" class="full"><mat-label>Sub judul</mat-label><input matInput [(ngModel)]="s.data.subtitle" /></mat-form-field>
          <app-image-field label="Gambar latar" hint="Disarankan 1920×600 px" [(value)]="s.data.image" />
        }
        @case ('superior_products') {
          <mat-form-field appearance="outline" class="full"><mat-label>Teks kecil di atas judul</mat-label><input matInput [(ngModel)]="s.data.eyebrow" /></mat-form-field>
          <mat-form-field appearance="outline" class="full"><mat-label>Judul</mat-label><input matInput [(ngModel)]="s.data.title" /></mat-form-field>
          <p class="muted">Produk yang tampil diambil dari produk bertanda "unggulan".</p>
        }
        @case ('career_list') {
          <mat-form-field appearance="outline" class="full"><mat-label>Judul</mat-label><input matInput [(ngModel)]="s.data.title" /></mat-form-field>
          <mat-form-field appearance="outline" class="full"><mat-label>Pengantar</mat-label><textarea matInput rows="3" [(ngModel)]="s.data.intro"></textarea></mat-form-field>
          <p class="muted">Daftar lowongan diambil dari data karier.</p>
        }
        @case ('galery') {
          <p class="muted">Bagian ini menampilkan semua foto dan video dari menu Galeri. Tidak ada isian tambahan.</p>
        }
        @case ('html') {
          <mat-tab-group animationDuration="0ms" (selectedIndexChange)="tab.set($event)">
            <mat-tab label="Kode HTML">
              <textarea class="code" [(ngModel)]="s.data.html" (ngModelChange)="html.set($event)" spellcheck="false" aria-label="Kode HTML"></textarea>
            </mat-tab>
            <mat-tab label="Pratinjau">
              @if (tab() === 1) { <iframe class="preview" sandbox="allow-same-origin" [srcdoc]="preview()" title="Pratinjau bagian"></iframe> }
            </mat-tab>
          </mat-tab-group>
          <p class="muted small">Gunakan class Bootstrap 5 seperti di halaman lain. Gambar bisa diunggah di bawah lalu salin alamatnya ke kode.</p>
          <app-image-field label="Unggah gambar untuk dipakai di kode" [(value)]="uploaded" />
        }
      }
      <mat-slide-toggle [checked]="!!s.status" (change)="s.status = $event.checked ? 1 : 0">Tampilkan di website</mat-slide-toggle>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Batal</button>
      <button mat-flat-button (click)="ref.close(s)">Simpan</button>
    </mat-dialog-actions>
  `,
  styles: `
    .body { min-width: min(860px, 80vw); }
    .full { width: 100%; }
    .muted { color: var(--mat-sys-on-surface-variant); }
    .small { font: var(--mat-sys-body-small); }
    .code { width: 100%; min-height: 420px; box-sizing: border-box; margin-top: 12px; padding: 12px; border-radius: 8px;
      border: 1px solid var(--mat-sys-outline-variant); font: 13px/1.5 ui-monospace, Consolas, monospace; tab-size: 2; resize: vertical; }
    .preview { width: 100%; height: 480px; margin-top: 12px; border: 1px solid var(--mat-sys-outline-variant); border-radius: 8px; background: #fff; }
  `,
})
export class SectionDialog {
  ref = inject(MatDialogRef<SectionDialog, SiteSection>);
  private sanitizer = inject(DomSanitizer);
  s: SiteSection = structuredClone(inject<SiteSection>(MAT_DIALOG_DATA));
  typeLabel = SECTION_TYPES.find((t) => t.type === this.s.type)?.label ?? this.s.type;
  tab = signal(0);
  html = signal<string>(this.s.data?.html ?? '');
  uploaded = '';

  preview = computed(() => {
    const site = environment.siteUrl;
    const doc = `<!doctype html><html><head><base href="${site}/" target="_blank">
      <link href="${site}/css/bootstrap.min.css" rel="stylesheet"><link href="${site}/css/style.css" rel="stylesheet">
      <link href="${site}/css/site.css" rel="stylesheet">
      <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css" rel="stylesheet">
      <link href="https://fonts.googleapis.com/css2?family=Barlow:wght@600;700&family=Ubuntu:wght@400;500&display=swap" rel="stylesheet">
      <style>.wow{visibility:visible!important}</style></head><body>${this.html()}</body></html>`;
    // Pratinjau hanya untuk admin sendiri; iframe tanpa allow-scripts sehingga script di dalamnya tidak jalan.
    return this.sanitizer.bypassSecurityTrustHtml(doc);
  });

  constructor() {
    this.s.data ??= {};
  }
}
