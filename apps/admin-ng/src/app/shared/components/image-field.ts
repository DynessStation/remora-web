import { ChangeDetectionStrategy, Component, inject, input, model, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminApi, errMsg } from '@core';
import { environment } from '@env/environment';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzImageModule } from 'ng-zorro-antd/image';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';

/** Alamat gambar (bisa diketik) + tombol unggah + pratinjau. Dipakai di editor halaman & pengaturan. */
@Component({
  selector: 'app-image-field',
  template: `
    <nz-input-group nzCompact class="row">
      <input nz-input [ngModel]="value()" (ngModelChange)="value.set($event)" [ngModelOptions]="{ standalone: true }" placeholder="/img/contoh.jpg atau unggah" [attr.aria-label]="label()" />
      <button nz-button type="button" (click)="file.click()" [nzLoading]="busy()"><nz-icon nzType="upload" /> Unggah</button>
    </nz-input-group>
    <input #file type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden (change)="upload($event)" />
    @if (hint()) {
      <div class="hint">{{ hint() }}</div>
    }
    @if (value()) {
      <img nz-image class="preview" [nzSrc]="abs(value())" alt="Pratinjau gambar" />
    }
  `,
  styles: `
    .row { display: flex; }
    .row input { flex: 1; }
    .hint { color: rgba(0, 0, 0, 0.45); font-size: 12px; margin-top: 4px; }
    .preview { display: block; max-width: 100%; max-height: 140px; margin-top: 8px; border-radius: 6px; border: 1px solid #f0f0f0; cursor: zoom-in; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, NzInputModule, NzButtonModule, NzIconModule, NzImageModule],
})
export class ImageField {
  private api = inject(AdminApi);
  private msg = inject(NzMessageService);
  label = input('Gambar');
  hint = input('');
  value = model<string>('');
  busy = signal(false);

  abs(u: string): string {
    return /^https?:/.test(u) ? u : environment['siteUrl'] + (u.startsWith('/') ? '' : '/') + u;
  }

  async upload(ev: Event): Promise<void> {
    const input = ev.target as HTMLInputElement;
    const f = input.files?.[0];
    input.value = '';
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) {
      this.msg.warning('Maksimal 5 MB per gambar');
      return;
    }
    this.busy.set(true);
    try {
      this.value.set(await this.api.uploadImage(f));
      this.msg.success('Gambar terunggah');
    } catch (e) {
      this.msg.error(errMsg(e));
    } finally {
      this.busy.set(false);
    }
  }
}
