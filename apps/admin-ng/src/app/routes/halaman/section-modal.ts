import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { SiteSection, blockDef } from '@core';
import { environment } from '@env/environment';
import { BlockForm, ImageField, SHARED_IMPORTS } from '@shared';
import { NZ_MODAL_DATA, NzModalRef } from 'ng-zorro-antd/modal';

/** Form edit satu bagian halaman: isian menyesuaikan jenis bagian, tanpa perlu menulis kode. */
@Component({
  selector: 'app-section-modal',
  template: `
    <form nz-form nzLayout="vertical">
      <nz-form-item>
        <nz-form-label>Nama bagian <span class="text-grey">(hanya terlihat di admin)</span></nz-form-label>
        <nz-form-control><input nz-input name="label" [(ngModel)]="s.label" /></nz-form-control>
      </nz-form-item>

      @if (def?.auto) {
        <nz-alert nzType="info" nzShowIcon [nzMessage]="def!.auto!" class="mb-md" />
      }

      @if (s.type === 'html') {
        <nz-alert nzType="warning" nzShowIcon class="mb-md"
          nzMessage="Bagian ini masih berupa kode HTML lama. Untuk mengubah tanpa kode, tambah bagian baru dengan jenis yang sesuai lalu sembunyikan bagian ini." />
        <nz-segmented [nzOptions]="tabs" [ngModel]="tab()" (ngModelChange)="tab.set($event)" name="tab" class="mb-sm" />
        @if (tab() === 'Kode HTML') {
          <textarea class="code" name="html" [(ngModel)]="s.data['html']" (ngModelChange)="html.set($event)" spellcheck="false" aria-label="Kode HTML"></textarea>
        } @else {
          <iframe class="preview" sandbox="allow-same-origin" [srcdoc]="preview()" title="Pratinjau bagian"></iframe>
        }
        <app-image-field label="Unggah gambar untuk dipakai di kode" [(value)]="uploaded" class="mt-md" />
      } @else if (def) {
        <app-block-form [fields]="def.fields" [data]="s.data" />
      }
      <nz-divider />
      <nz-switch name="status" [ngModel]="!!s.status" (ngModelChange)="s.status = $event ? 1 : 0" /> <span class="ml-sm">Tampilkan di website</span>
    </form>
  `,
  styles: `
    .code { width: 100%; min-height: 420px; padding: 12px; border-radius: 6px; border: 1px solid #d9d9d9; font: 13px/1.5 ui-monospace, Consolas, monospace; tab-size: 2; resize: vertical; }
    .code:focus { outline: none; border-color: #d81324; }
    .preview { width: 100%; height: 440px; border: 1px solid #d9d9d9; border-radius: 6px; background: #fff; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...SHARED_IMPORTS, ImageField, BlockForm],
})
export class SectionModal {
  private sanitizer = inject(DomSanitizer);
  ref = inject(NzModalRef<SectionModal, SiteSection>);
  s: SiteSection = structuredClone(inject<SiteSection>(NZ_MODAL_DATA));
  def = blockDef(this.s.type);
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
