import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AdminApi, SiteSettings } from '@core';
import { SHARED_IMPORTS } from '@shared';
import { NzMessageService } from 'ng-zorro-antd/message';

const EMPTY: SiteSettings = {
  company: '',
  shortAddress: '',
  mapsUrl: '',
  topbarHours: '',
  email: '',
  phones: [],
  socials: {},
  hours: [],
  footerCredit: { text: '', url: '', year: '' },
};

@Component({
  selector: 'app-settings',
  template: `
    <page-header [content]="phContent" [title]="'Pengaturan situs'" [action]="action">
      <ng-template #phContent>Dipakai di topbar, tombol WhatsApp, dan footer semua halaman.</ng-template>
      <ng-template #action>
        <button nz-button nzType="primary" (click)="save()" [nzLoading]="saving()" [disabled]="!s()"><nz-icon nzType="save" /> Simpan pengaturan</button>
      </ng-template>
    </page-header>
    @if (s(); as s) {
      <form nz-form nzLayout="vertical">
        <div nz-row [nzGutter]="16">
          <div nz-col [nzXs]="24" [nzLg]="12">
            <nz-card nzTitle="Perusahaan" class="mb-md">
              <nz-form-item>
                <nz-form-label>Nama perusahaan</nz-form-label>
                <nz-form-control><input nz-input name="company" [(ngModel)]="s.company" /></nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label>Alamat singkat</nz-form-label>
                <nz-form-control><input nz-input name="addr" [(ngModel)]="s.shortAddress" /></nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label>Link Google Maps</nz-form-label>
                <nz-form-control><input nz-input name="maps" [(ngModel)]="s.mapsUrl" /></nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label>Email</nz-form-label>
                <nz-form-control><input nz-input type="email" name="email" [(ngModel)]="s.email" /></nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label>Jam buka (di topbar)</nz-form-label>
                <nz-form-control><input nz-input name="topbar" [(ngModel)]="s.topbarHours" /></nz-form-control>
              </nz-form-item>
            </nz-card>
            <nz-card nzTitle="Media sosial" class="mb-md">
              @for (so of socials; track so.key) {
                <nz-form-item>
                  <nz-form-label>{{ so.label }}</nz-form-label>
                  <nz-form-control>
                    <nz-input-wrapper>
                      <nz-icon nzInputPrefix [nzType]="so.icon" />
                      <input nz-input [name]="so.key" [(ngModel)]="s.socials[so.key]" placeholder="https://…" />
                    </nz-input-wrapper>
                  </nz-form-control>
                </nz-form-item>
              }
              <div class="text-grey text-sm">Kosongkan untuk menyembunyikan ikonnya.</div>
            </nz-card>
          </div>
          <div nz-col [nzXs]="24" [nzLg]="12">
            <nz-card nzTitle="Nomor WhatsApp / telepon" class="mb-md">
              @for (ph of s.phones; track $index; let i = $index) {
                <div nz-row [nzGutter]="8" class="row">
                  <div nz-col [nzSpan]="7"><input nz-input [name]="'pl' + i" [(ngModel)]="ph.label" placeholder="Nama" aria-label="Nama" /></div>
                  <div nz-col [nzSpan]="8"><input nz-input [name]="'pd' + i" [(ngModel)]="ph.display" placeholder="0812-3456-7890" aria-label="Nomor ditampilkan" /></div>
                  <div nz-col [nzSpan]="7"><input nz-input [name]="'pw' + i" [(ngModel)]="ph.wa" placeholder="6281234567890" aria-label="Nomor WhatsApp" /></div>
                  <div nz-col [nzSpan]="2"><button nz-button nzType="text" nzDanger type="button" (click)="s.phones.splice(i, 1)" aria-label="Hapus nomor"><nz-icon nzType="delete" /></button></div>
                </div>
              }
              <div class="text-grey text-sm mb-sm">Kolom: nama · nomor yang ditampilkan · nomor WhatsApp (awali 62). Nomor pertama dipakai untuk tombol WhatsApp utama.</div>
              <button nz-button nzType="dashed" nzBlock type="button" (click)="s.phones.push({ label: '', display: '', wa: '' })"><nz-icon nzType="plus" /> Tambah nomor</button>
            </nz-card>
            <nz-card nzTitle="Jam operasional (footer)" class="mb-md">
              @for (h of s.hours; track $index; let i = $index) {
                <div nz-row [nzGutter]="8" class="row">
                  <div nz-col [nzSpan]="11"><input nz-input [name]="'hd' + i" [(ngModel)]="h.days" placeholder="Senin - Jumat" aria-label="Hari" /></div>
                  <div nz-col [nzSpan]="11"><input nz-input [name]="'ht' + i" [(ngModel)]="h.time" placeholder="09.00 - 17.00" aria-label="Jam" /></div>
                  <div nz-col [nzSpan]="2"><button nz-button nzType="text" nzDanger type="button" (click)="s.hours.splice(i, 1)" aria-label="Hapus baris"><nz-icon nzType="delete" /></button></div>
                </div>
              }
              <button nz-button nzType="dashed" nzBlock type="button" (click)="s.hours.push({ days: '', time: '' })"><nz-icon nzType="plus" /> Tambah baris</button>
            </nz-card>
          </div>
        </div>
      </form>
    } @else {
      <nz-card><nz-skeleton [nzActive]="true" [nzParagraph]="{ rows: 10 }" /></nz-card>
    }
  `,
  styles: `
    .row { margin-bottom: 8px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...SHARED_IMPORTS],
})
export class SettingsPage {
  private api = inject(AdminApi);
  private msg = inject(NzMessageService);
  s = signal<SiteSettings | null>(null);
  saving = signal(false);
  socials: Array<{ key: keyof SiteSettings['socials']; label: string; icon: string }> = [
    { key: 'instagram', label: 'Instagram', icon: 'instagram' },
    { key: 'tiktok', label: 'TikTok', icon: 'play-square' },
    { key: 'linkedin', label: 'LinkedIn', icon: 'linkedin' },
    { key: 'facebook', label: 'Facebook', icon: 'facebook' },
  ];

  constructor() {
    this.api.settings().then((d) => this.s.set({ ...structuredClone(EMPTY), ...(d['site'] ?? {}) }));
  }

  async save(): Promise<void> {
    const v = this.s();
    if (!v) return;
    v.phones = v.phones.filter((p) => p.display || p.wa);
    v.phones.forEach((p) => (p.wa = (p.wa || '').replace(/\D/g, '').replace(/^0/, '62')));
    v.hours = v.hours.filter((h) => h.days || h.time);
    this.saving.set(true);
    try {
      await this.api.saveSettings(v);
      this.s.set({ ...v });
      this.msg.success('Pengaturan disimpan. Website diperbarui dalam ±1 menit.');
    } catch {
      /* pesan dari interceptor */
    } finally {
      this.saving.set(false);
    }
  }
}
