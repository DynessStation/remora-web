import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SiteApi, SiteSettings, errMsg } from '../core/site-api';

const EMPTY: SiteSettings = {
  company: '', shortAddress: '', mapsUrl: '', topbarHours: '', email: '',
  phones: [], socials: {}, hours: [], footerCredit: { text: '', url: '', year: '' },
};

@Component({
  selector: 'app-settings',
  imports: [FormsModule, MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatProgressBarModule],
  template: `
    <h1>Pengaturan situs</h1>
    <p class="muted">Dipakai di bagian atas (topbar), tombol WhatsApp, dan footer semua halaman.</p>
    @if (loading()) { <mat-progress-bar mode="indeterminate" /> }
    @if (s(); as s) {
      <div class="grid">
        <mat-card appearance="outlined">
          <mat-card-header><mat-card-title>Perusahaan</mat-card-title></mat-card-header>
          <mat-card-content class="form">
            <mat-form-field appearance="outline"><mat-label>Nama perusahaan</mat-label><input matInput [(ngModel)]="s.company" /></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>Alamat singkat</mat-label><input matInput [(ngModel)]="s.shortAddress" /></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>Link Google Maps</mat-label><input matInput [(ngModel)]="s.mapsUrl" /></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>Email</mat-label><input matInput type="email" [(ngModel)]="s.email" /></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>Jam buka (di topbar)</mat-label><input matInput [(ngModel)]="s.topbarHours" /></mat-form-field>
          </mat-card-content>
        </mat-card>

        <mat-card appearance="outlined">
          <mat-card-header><mat-card-title>Nomor WhatsApp / telepon</mat-card-title></mat-card-header>
          <mat-card-content>
            @for (ph of s.phones; track $index) {
              <div class="row">
                <mat-form-field appearance="outline"><mat-label>Nama</mat-label><input matInput [(ngModel)]="ph.label" /></mat-form-field>
                <mat-form-field appearance="outline"><mat-label>Ditampilkan</mat-label><input matInput [(ngModel)]="ph.display" placeholder="0812-3456-7890" /></mat-form-field>
                <mat-form-field appearance="outline"><mat-label>Nomor WA</mat-label><input matInput [(ngModel)]="ph.wa" placeholder="6281234567890" /></mat-form-field>
                <button mat-icon-button (click)="s.phones.splice($index, 1)" aria-label="Hapus nomor"><mat-icon>delete</mat-icon></button>
              </div>
            }
            <button mat-stroked-button (click)="s.phones.push({ label: '', display: '', wa: '' })"><mat-icon>add</mat-icon> Tambah nomor</button>
          </mat-card-content>
        </mat-card>

        <mat-card appearance="outlined">
          <mat-card-header><mat-card-title>Jam operasional (footer)</mat-card-title></mat-card-header>
          <mat-card-content>
            @for (h of s.hours; track $index) {
              <div class="row">
                <mat-form-field appearance="outline"><mat-label>Hari</mat-label><input matInput [(ngModel)]="h.days" /></mat-form-field>
                <mat-form-field appearance="outline"><mat-label>Jam</mat-label><input matInput [(ngModel)]="h.time" /></mat-form-field>
                <button mat-icon-button (click)="s.hours.splice($index, 1)" aria-label="Hapus jam"><mat-icon>delete</mat-icon></button>
              </div>
            }
            <button mat-stroked-button (click)="s.hours.push({ days: '', time: '' })"><mat-icon>add</mat-icon> Tambah baris</button>
          </mat-card-content>
        </mat-card>

        <mat-card appearance="outlined">
          <mat-card-header><mat-card-title>Media sosial</mat-card-title></mat-card-header>
          <mat-card-content class="form">
            <mat-form-field appearance="outline"><mat-label>Instagram</mat-label><input matInput [(ngModel)]="s.socials.instagram" /></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>TikTok</mat-label><input matInput [(ngModel)]="s.socials.tiktok" /></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>LinkedIn</mat-label><input matInput [(ngModel)]="s.socials.linkedin" /></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>Facebook</mat-label><input matInput [(ngModel)]="s.socials.facebook" /></mat-form-field>
            <p class="muted small">Kosongkan untuk menyembunyikan ikonnya.</p>
          </mat-card-content>
        </mat-card>
      </div>
      <div class="actions"><button mat-flat-button (click)="save()" [disabled]="saving()">{{ saving() ? 'Menyimpan…' : 'Simpan pengaturan' }}</button></div>
    }
  `,
  styles: `
    h1 { font: var(--mat-sys-headline-small); margin: 0; }
    .muted { color: var(--mat-sys-on-surface-variant); margin: 4px 0 16px; }
    .small { font: var(--mat-sys-body-small); margin: 0; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(380px, 1fr)); gap: 16px; }
    .form { display: flex; flex-direction: column; }
    .row { display: flex; gap: 8px; align-items: flex-start; flex-wrap: wrap; }
    .row mat-form-field { flex: 1; min-width: 140px; }
    .row button { margin-top: 10px; }
    .actions { display: flex; justify-content: flex-end; margin-top: 16px; position: sticky; bottom: 16px; }
  `,
})
export class SettingsPage {
  private api = inject(SiteApi);
  private snack = inject(MatSnackBar);
  s = signal<SiteSettings | null>(null);
  loading = signal(true);
  saving = signal(false);

  constructor() {
    this.api.settings()
      .then((d) => this.s.set({ ...structuredClone(EMPTY), ...(d['site'] ?? {}) }))
      .catch((e) => this.snack.open(errMsg(e), 'OK'))
      .finally(() => this.loading.set(false));
  }

  async save() {
    const v = this.s();
    if (!v) return;
    v.phones = v.phones.filter((p) => p.display || p.wa);
    v.phones.forEach((p) => (p.wa = (p.wa || '').replace(/\D/g, '').replace(/^0/, '62')));
    v.hours = v.hours.filter((h) => h.days || h.time);
    this.saving.set(true);
    try {
      await this.api.saveSettings(v);
      this.snack.open('Pengaturan disimpan. Website diperbarui dalam ±1 menit.', 'OK', { duration: 4000 });
    } catch (e) {
      this.snack.open(errMsg(e), 'OK');
    } finally {
      this.saving.set(false);
    }
  }
}
