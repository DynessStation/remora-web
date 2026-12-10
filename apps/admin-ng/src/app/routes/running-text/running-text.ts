import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AdminApi, RunningText } from '@core';
import { SHARED_IMPORTS } from '@shared';
import { NzMessageService } from 'ng-zorro-antd/message';

@Component({
  selector: 'app-running-text',
  template: `
    <page-header [content]="phContent" [title]="'Running text'">
      <ng-template #phContent>Teks berjalan di bawah menu navigasi website.</ng-template>
    </page-header>
    @for (r of items(); track r.id) {
      <nz-card class="mb-md">
        <form nz-form nzLayout="vertical" (ngSubmit)="save(r)">
          <nz-form-item>
            <nz-form-label>Teks</nz-form-label>
            <nz-form-control nzExtra="Diubah {{ r.updated_at | date: 'dd MMM yyyy, HH:mm' }}">
              <textarea nz-input name="text" rows="3" [(ngModel)]="r.text" maxlength="1000"></textarea>
            </nz-form-control>
          </nz-form-item>
          <div class="preview" aria-label="Pratinjau">
            <span class="badge">Info</span>
            <div class="track"><span>{{ r.text }}</span></div>
          </div>
          <nz-form-item>
            <nz-switch name="status" [ngModel]="r.status === 1" (ngModelChange)="r.status = $event ? 1 : 0" />
            <span class="ml-sm">{{ r.status === 1 ? 'Ditampilkan' : 'Disembunyikan' }}</span>
          </nz-form-item>
          <button nz-button nzType="primary" type="submit" [nzLoading]="saving()"><nz-icon nzType="save" /> Simpan</button>
        </form>
      </nz-card>
    } @empty {
      <nz-card><nz-skeleton [nzActive]="true" /></nz-card>
    }
  `,
  styles: `
    .preview { display: flex; align-items: center; gap: 12px; background: #0b2154; color: #fff; padding: 8px 12px; border-radius: 6px; margin-bottom: 16px; overflow: hidden; }
    .badge { background: #d81324; padding: 2px 10px; border-radius: 4px; font-weight: 600; flex: none; }
    .track { overflow: hidden; white-space: nowrap; flex: 1; }
    .track span { display: inline-block; padding-left: 100%; animation: run 18s linear infinite; }
    @keyframes run { to { transform: translateX(-100%); } }
    @media (prefers-reduced-motion: reduce) { .track span { animation: none; padding-left: 0; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...SHARED_IMPORTS],
})
export class RunningTextPage {
  private api = inject(AdminApi);
  private msg = inject(NzMessageService);
  items = signal<RunningText[]>([]);
  saving = signal(false);

  constructor() {
    this.api.runningText().then((d) => this.items.set(d));
  }

  async save(r: RunningText): Promise<void> {
    if (!r.text.trim()) {
      this.msg.warning('Teks tidak boleh kosong');
      return;
    }
    this.saving.set(true);
    try {
      await this.api.saveRunningText({ id: r.id, text: r.text.trim(), status: r.status });
      this.msg.success('Running text disimpan');
    } catch {
      /* pesan dari interceptor */
    } finally {
      this.saving.set(false);
    }
  }
}
