import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AdminApi, Category } from '@core';
import { SHARED_IMPORTS } from '@shared';
import { NzMessageService } from 'ng-zorro-antd/message';

@Component({
  selector: 'app-kategori',
  template: `
    <page-header [content]="phContent" [title]="'Kategori produk'" [action]="action">
      <ng-template #phContent>Kategori tampil di menu Produk website sesuai urutan di sini.</ng-template>
      <ng-template #action>
        <button nz-button nzType="primary" (click)="openForm()"><nz-icon nzType="plus" /> Tambah kategori</button>
      </ng-template>
    </page-header>
    <nz-card>
      <nz-table #t [nzData]="items()" [nzLoading]="loading()" [nzShowPagination]="false">
        <thead>
          <tr>
            <th nzWidth="80px">Urutan</th>
            <th>Nama</th>
            <th nzWidth="220px" nzAlign="right"></th>
          </tr>
        </thead>
        <tbody>
          @for (c of t.data; track c.id; let first = $first; let last = $last) {
            <tr>
              <td>{{ c.roworder }}</td>
              <td>{{ c.name }}</td>
              <td nzAlign="right">
                <button nz-button nzType="text" [disabled]="first || busy()" (click)="move(c, -1)" nz-tooltip nzTooltipTitle="Naikkan" aria-label="Naikkan"><nz-icon nzType="arrow-up" /></button>
                <button nz-button nzType="text" [disabled]="last || busy()" (click)="move(c, 1)" nz-tooltip nzTooltipTitle="Turunkan" aria-label="Turunkan"><nz-icon nzType="arrow-down" /></button>
                <button nz-button nzType="link" (click)="openForm(c)"><nz-icon nzType="edit" /> Ubah</button>
              </td>
            </tr>
          }
        </tbody>
      </nz-table>
    </nz-card>

    <nz-modal [nzVisible]="formOpen()" [nzTitle]="editing() ? 'Ubah kategori' : 'Tambah kategori'" nzOkText="Simpan" nzCancelText="Batal"
      [nzOkLoading]="busy()" (nzOnOk)="submit()" (nzOnCancel)="formOpen.set(false)">
      <ng-container *nzModalContent>
        <form nz-form nzLayout="vertical" (ngSubmit)="submit()">
          <nz-form-item>
            <nz-form-label nzRequired>Nama kategori</nz-form-label>
            <nz-form-control><input nz-input name="name" [(ngModel)]="name" maxlength="100" /></nz-form-control>
          </nz-form-item>
        </form>
      </ng-container>
    </nz-modal>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...SHARED_IMPORTS],
})
export class KategoriPage {
  private api = inject(AdminApi);
  private msg = inject(NzMessageService);
  items = signal<Category[]>([]);
  loading = signal(true);
  busy = signal(false);
  formOpen = signal(false);
  editing = signal<Category | null>(null);
  name = '';

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.items.set(await this.api.categories());
    } finally {
      this.loading.set(false);
    }
  }

  openForm(c?: Category): void {
    this.editing.set(c ?? null);
    this.name = c?.name ?? '';
    this.formOpen.set(true);
  }

  async submit(): Promise<void> {
    const name = this.name.trim();
    if (!name) {
      this.msg.warning('Nama kategori wajib diisi');
      return;
    }
    this.busy.set(true);
    try {
      const c = this.editing();
      if (c) await this.api.updateCategory({ id: c.id, name, roworder: c.roworder });
      else await this.api.addCategory(name);
      this.msg.success('Kategori disimpan');
      this.formOpen.set(false);
      await this.load();
    } catch {
      /* pesan dari interceptor */
    } finally {
      this.busy.set(false);
    }
  }

  async move(c: Category, dir: -1 | 1): Promise<void> {
    this.busy.set(true);
    try {
      await this.api.updateCategory({ id: c.id, name: c.name, roworder: Number(c.roworder) + dir });
      await this.load();
    } catch {
      /* pesan dari interceptor */
    } finally {
      this.busy.set(false);
    }
  }
}
