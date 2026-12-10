import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { SECTION_TYPES, SiteSection } from '@core';
import { environment } from '@env/environment';
import { ImageField, SHARED_IMPORTS } from '@shared';
import { NZ_MODAL_DATA, NzModalRef } from 'ng-zorro-antd/modal';

/** Form edit satu bagian halaman; isian menyesuaikan jenis bagian. */
@Component({
  selector: 'app-section-modal',
  template: `
    <form nz-form nzLayout="vertical">
      <nz-form-item>
        <nz-form-label>Nama bagian <span class="text-grey">(hanya terlihat di admin)</span></nz-form-label>
        <nz-form-control><input nz-input name="label" [(ngModel)]="s.label" /></nz-form-control>
      </nz-form-item>

      @switch (s.type) {
        @case ('page_header') {
          <nz-form-item>
            <nz-form-label>Judul</nz-form-label>
            <nz-form-control><input nz-input name="title" [(ngModel)]="s.data['title']" /></nz-form-control>
          </nz-form-item>
          <nz-form-item>
            <nz-form-label>Sub judul</nz-form-label>
            <nz-form-control><input nz-input name="subtitle" [(ngModel)]="s.data['subtitle']" /></nz-form-control>
          </nz-form-item>
          <nz-form-item>
            <nz-form-label>Gambar latar</nz-form-label>
            <nz-form-control><app-image-field label="Gambar latar" hint="Disarankan 1920×600 px" [(value)]="s.data['image']" /></nz-form-control>
          </nz-form-item>
        }
        @case ('superior_products') {
          <nz-form-item>
            <nz-form-label>Teks kecil di atas judul</nz-form-label>
            <nz-form-control><input nz-input name="eyebrow" [(ngModel)]="s.data['eyebrow']" /></nz-form-control>
          </nz-form-item>
          <nz-form-item>
            <nz-form-label>Judul</nz-form-label>
            <nz-form-control><input nz-input name="title" [(ngModel)]="s.data['title']" /></nz-form-control>
          </nz-form-item>
          <nz-alert nzType="info" nzShowIcon nzMessage="Produk yang tampil adalah produk bertanda Unggulan di menu Produk." />
        }
        @case ('career_list') {
          <nz-form-item>
            <nz-form-label>Judul</nz-form-label>
            <nz-form-control><input nz-input name="title" [(ngModel)]="s.data['title']" /></nz-form-control>
          </nz-form-item>
          <nz-form-item>
            <nz-form-label>Pengantar</nz-form-label>
            <nz-form-control><textarea nz-input name="intro" rows="3" [(ngModel)]="s.data['intro']"></textarea></nz-form-control>
          </nz-form-item>
          <nz-alert nzType="info" nzShowIcon nzMessage="Daftar lowongan diambil dari data karier." />
        }
        @case ('galery') {
          <nz-alert nzType="info" nzShowIcon nzMessage="Bagian ini menampilkan semua foto dan video dari menu Galeri. Tidak ada isian tambahan." />
        }
        @case ('html') {
          <nz-segmented [nzOptions]="tabs" [ngModel]="tab()" (ngModelChange)="tab.set($event)" name="tab" class="mb-sm" />
          @if (tab() === 'Kode HTML') {
            <textarea class="code" name="html" [(ngModel)]="s.data['html']" (ngModelChange)="html.set($event)" spellcheck="false" aria-label="Kode HTML"></textarea>
          } @else {
            <iframe class="preview" sandbox="allow-same-origin" [srcdoc]="preview()" title="Pratinjau bagian"></iframe>
          }
          <div class="text-grey text-sm mt-sm mb-md">Gunakan class Bootstrap 5 seperti halaman lain. Unggah gambar di bawah lalu salin alamatnya ke kode.</div>
          <app-image-field label="Unggah gambar untuk dipakai di kode" [(value)]="uploaded" />
        }
      }
      <nz-divider />
      <label nz-checkbox name="status" [ngModel]="!!s.status" (ngModelChange)="s.status = $event ? 1 : 0">Tampilkan di website</label>
    </form>
  `,
  styles: `
    .code { width: 100%; min-height: 420px; padding: 12px; border-radius: 6px; border: 1px solid #d9d9d9; font: 13px/1.5 ui-monospace, Consolas, monospace; tab-size: 2; resize: vertical; }
    .code:focus { outline: none; border-color: #d81324; }
    .preview { width: 100%; height: 440px; border: 1px solid #d9d9d9; border-radius: 6px; background: #fff; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...SHARED_IMPORTS, ImageField],
})
export class SectionModal {
  private sanitizer = inject(DomSanitizer);
  ref = inject(NzModalRef<SectionModal, SiteSection>);
  s: SiteSection = structuredClone(inject<SiteSection>(NZ_MODAL_DATA));
  typeLabel = SECTION_TYPES.find((t) => t.type === this.s.type)?.label ?? this.s.type;
  tabs = ['Kode HTML', 'Pratinjau'];
  tab = signal('Kode HTML');
  html = signal<string>(this.s.data?.['html'] ?? '');
  uploaded = '';

  preview = computed(() => {
    const site = environment['siteUrl'];
    const doc = `<!doctype html><html><head><base href="${site}/" target="_blank">
      <link href="${site}/css/bootstrap.min.css" rel="stylesheet"><link href="${site}/css/style.css" rel="stylesheet">
      <link href="${site}/css/site.css" rel="stylesheet">
      <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css" rel="stylesheet">
      <link href="https://fonts.googleapis.com/css2?family=Barlow:wght@600;700&family=Ubuntu:wght@400;500&display=swap" rel="stylesheet">
      <style>.wow{visibility:visible!important}</style></head><body>${this.html()}</body></html>`;
    // Hanya untuk pratinjau admin; iframe tanpa allow-scripts sehingga script di dalamnya tidak jalan.
    return this.sanitizer.bypassSecurityTrustHtml(doc);
  });

  constructor() {
    this.s.data ??= {};
  }

  /** Dipanggil tombol Simpan di footer modal. */
  value(): SiteSection {
    return this.s;
  }
}
