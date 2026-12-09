import { Component, inject, input, model, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SiteApi, errMsg } from '../core/site-api';
import { environment } from '../../environments/environment';

/** Kolom URL gambar + tombol unggah + pratinjau. */
@Component({
  selector: 'app-image-field',
  imports: [FormsModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule],
  template: `
    <div class="row">
      <mat-form-field appearance="outline" class="grow">
        <mat-label>{{ label() }}</mat-label>
        <input matInput [ngModel]="value()" (ngModelChange)="value.set($event)" [placeholder]="'/img/contoh.jpg'" />
        @if (hint()) { <mat-hint>{{ hint() }}</mat-hint> }
      </mat-form-field>
      <button mat-stroked-button type="button" (click)="file.click()" [disabled]="busy()">
        <mat-icon>upload</mat-icon> {{ busy() ? 'Mengunggah…' : 'Unggah' }}
      </button>
      <input #file type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden (change)="upload($event)" />
    </div>
    @if (value()) { <img class="preview" [src]="abs(value())" alt="Pratinjau" /> }
  `,
  styles: `
    .row { display: flex; gap: 12px; align-items: flex-start; }
    .row button { margin-top: 10px; }
    .grow { flex: 1; }
    .preview { display: block; max-width: 100%; max-height: 160px; border-radius: 8px; margin: 4px 0 16px; border: 1px solid var(--mat-sys-outline-variant); }
  `,
})
export class ImageField {
  private api = inject(SiteApi);
  private snack = inject(MatSnackBar);
  label = input('Gambar');
  hint = input<string>('');
  value = model<string>('');
  busy = signal(false);

  abs(u: string) {
    return /^https?:/.test(u) ? u : environment.siteUrl + (u.startsWith('/') ? '' : '/') + u;
  }

  async upload(ev: Event) {
    const f = (ev.target as HTMLInputElement).files?.[0];
    (ev.target as HTMLInputElement).value = '';
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) return void this.snack.open('Maksimal 5 MB per gambar', 'OK', { duration: 4000 });
    this.busy.set(true);
    try {
      this.value.set(await this.api.upload(f));
    } catch (e) {
      this.snack.open(errMsg(e), 'OK', { duration: 5000 });
    } finally {
      this.busy.set(false);
    }
  }
}
