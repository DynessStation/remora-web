import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Account, AdminApi } from '@core';
import { SHARED_IMPORTS } from '@shared';
import { NzMessageService } from 'ng-zorro-antd/message';

const ROLE_HELP: Record<string, string> = {
  superadmin: 'Semua menu, termasuk mengelola akun admin.',
  admin: 'Semua menu kecuali Akun admin.',
  editor: 'Hanya konten: halaman, produk, artikel, galeri, running text.',
};

@Component({
  selector: 'app-akun',
  template: `
    <page-header [content]="phContent" [title]="'Akun admin'" [action]="action">
      <ng-template #phContent>Atur siapa saja yang bisa masuk ke admin dan apa yang boleh mereka ubah.</ng-template>
      <ng-template #action>
        <button nz-button nzType="primary" (click)="openForm()"><nz-icon nzType="user-add" /> Tambah akun</button>
      </ng-template>
    </page-header>

    <nz-card>
      <nz-table #t [nzData]="items()" [nzLoading]="loading()" [nzShowPagination]="false">
        <thead>
          <tr>
            <th>Nama</th>
            <th>Username</th>
            <th>Hak akses</th>
            <th>Terakhir masuk</th>
            <th nzWidth="90px">Status</th>
            <th nzWidth="230px" nzAlign="right"></th>
          </tr>
        </thead>
        <tbody>
          @for (a of t.data; track a.id) {
            <tr [class.text-grey]="!a.active">
              <td>
                <div class="name">{{ a.name }}</div>
                <div class="text-grey small">{{ a.email || a.position }}</div>
              </td>
              <td><code>{{ a.username }}</code></td>
              <td><nz-tag [nzColor]="roleColor[a.role]">{{ a.role_label }}</nz-tag></td>
              <td>{{ a.last_login_at ? (a.last_login_at | date: 'd MMM y, HH:mm') : 'Belum pernah' }}</td>
              <td>
                @if (a.active) { <nz-badge nzStatus="success" nzText="Aktif" /> } @else { <nz-badge nzStatus="default" nzText="Nonaktif" /> }
              </td>
              <td nzAlign="right">
                <button nz-button nzType="link" (click)="openForm(a)"><nz-icon nzType="edit" /> Ubah</button>
                <button nz-button nzType="link" (click)="openPassword(a)"><nz-icon nzType="key" /> Password</button>
              </td>
            </tr>
          }
        </tbody>
      </nz-table>
    </nz-card>

    <nz-card nzTitle="Arti hak akses" class="mt-md">
      @for (r of roles(); track r.value) {
        <p><nz-tag [nzColor]="roleColor[r.value]">{{ r.label }}</nz-tag> {{ help[r.value] }}</p>
      }
    </nz-card>

    <nz-modal [nzVisible]="formOpen()" [nzTitle]="editing() ? 'Ubah akun' : 'Tambah akun'" nzOkText="Simpan" nzCancelText="Batal"
      [nzOkLoading]="busy()" (nzOnOk)="submit()" (nzOnCancel)="formOpen.set(false)">
      <ng-container *nzModalContent>
        <form nz-form nzLayout="vertical" (ngSubmit)="submit()">
          <div nz-row [nzGutter]="16">
            <nz-form-item nz-col nzSpan="12">
              <nz-form-label nzRequired>Nama lengkap</nz-form-label>
              <nz-form-control><input nz-input name="name" [(ngModel)]="f.name" maxlength="120" placeholder="mis. Ikbal Ramadhan" /></nz-form-control>
            </nz-form-item>
            <nz-form-item nz-col nzSpan="12">
              <nz-form-label [nzRequired]="!editing()">Username</nz-form-label>
              <nz-form-control nzExtra="Huruf kecil, angka, titik, atau strip">
                <input nz-input name="username" [(ngModel)]="f.username" [disabled]="!!editing()" maxlength="40" autocomplete="off"
                  (ngModelChange)="f.username = $event.toLowerCase().replace(' ', '')" />
              </nz-form-control>
            </nz-form-item>
            <nz-form-item nz-col nzSpan="12">
              <nz-form-label>Email</nz-form-label>
              <nz-form-control><input nz-input type="email" name="email" [(ngModel)]="f.email" maxlength="200" /></nz-form-control>
            </nz-form-item>
            <nz-form-item nz-col nzSpan="12">
              <nz-form-label>Jabatan</nz-form-label>
              <nz-form-control><input nz-input name="position" [(ngModel)]="f.position" maxlength="120" placeholder="mis. Marketing" /></nz-form-control>
            </nz-form-item>
          </div>
          <nz-form-item>
            <nz-form-label nzRequired>Hak akses</nz-form-label>
            <nz-form-control [nzExtra]="help[f.role]">
              <nz-radio-group name="role" [(ngModel)]="f.role">
                @for (r of roles(); track r.value) { <label nz-radio-button [nzValue]="r.value">{{ r.label }}</label> }
              </nz-radio-group>
            </nz-form-control>
          </nz-form-item>
          @if (!editing()) {
            <nz-form-item>
              <nz-form-label nzRequired>Password awal</nz-form-label>
              <nz-form-control nzExtra="Minimal 10 karakter, ada huruf dan angka. Berikan ke pemilik akun lewat jalur pribadi.">
                <nz-input-group [nzSuffix]="gen">
                  <input nz-input name="password" [(ngModel)]="f.password" autocomplete="new-password" />
                </nz-input-group>
                <ng-template #gen><a (click)="f.password = randomPassword()">Buat acak</a></ng-template>
              </nz-form-control>
            </nz-form-item>
          } @else {
            <nz-form-item>
              <nz-form-control>
                <label nz-checkbox name="active" [(ngModel)]="f.active">Akun aktif (bisa login)</label>
              </nz-form-control>
            </nz-form-item>
          }
        </form>
      </ng-container>
    </nz-modal>

    <nz-modal [nzVisible]="!!pwFor()" [nzTitle]="'Ganti password ' + (pwFor()?.name ?? '')" nzOkText="Simpan" nzCancelText="Batal"
      [nzOkLoading]="busy()" (nzOnOk)="savePassword()" (nzOnCancel)="pwFor.set(null)">
      <ng-container *nzModalContent>
        <p class="text-grey">Setelah diganti, akun ini otomatis keluar dari semua perangkat dan harus login dengan password baru.</p>
        <nz-input-group [nzSuffix]="gen2">
          <input nz-input [(ngModel)]="newPassword" autocomplete="new-password" placeholder="Password baru" />
        </nz-input-group>
        <ng-template #gen2><a (click)="newPassword = randomPassword()">Buat acak</a></ng-template>
      </ng-container>
    </nz-modal>
  `,
  styles: [`.name { font-weight: 500; } .small { font-size: 12px; }`],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...SHARED_IMPORTS],
})
export class AkunPage {
  private api = inject(AdminApi);
  private msg = inject(NzMessageService);
  items = signal<Account[]>([]);
  roles = signal<{ value: string; label: string }[]>([]);
  loading = signal(true);
  busy = signal(false);
  formOpen = signal(false);
  editing = signal<Account | null>(null);
  pwFor = signal<Account | null>(null);
  newPassword = '';
  help = ROLE_HELP;
  roleColor: Record<string, string> = { superadmin: 'red', admin: 'blue', editor: 'green' };
  f = this.blank();
  activeCount = computed(() => this.items().filter((a) => a.active).length);

  constructor() {
    void this.load();
  }

  blank() {
    return { name: '', username: '', email: '', position: '', role: 'editor', password: '', active: true };
  }

  async load(): Promise<void> {
    this.loading.set(true);
    try {
      const r = await this.api.accounts();
      this.items.set(r.data);
      this.roles.set(r.roles);
    } finally {
      this.loading.set(false);
    }
  }

  randomPassword(): string {
    const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const a = crypto.getRandomValues(new Uint32Array(14));
    let s = Array.from(a, (n) => chars[n % chars.length]).join('');
    if (!/\d/.test(s)) s = s.slice(0, -1) + '7';
    return s;
  }

  openForm(a?: Account): void {
    this.editing.set(a ?? null);
    this.f = a
      ? { name: a.name, username: a.username, email: a.email ?? '', position: a.position ?? '', role: a.role, password: '', active: a.active }
      : this.blank();
    this.formOpen.set(true);
  }

  async submit(): Promise<void> {
    this.busy.set(true);
    try {
      const a = this.editing();
      if (a) await this.api.updateAccount({ id: a.id, name: this.f.name, email: this.f.email, position: this.f.position, role: this.f.role, active: this.f.active });
      else await this.api.createAccount(this.f);
      this.msg.success(a ? 'Akun disimpan' : 'Akun dibuat');
      this.formOpen.set(false);
      await this.load();
    } catch {
      /* pesan dari interceptor */
    } finally {
      this.busy.set(false);
    }
  }

  openPassword(a: Account): void {
    this.newPassword = '';
    this.pwFor.set(a);
  }

  async savePassword(): Promise<void> {
    const a = this.pwFor();
    if (!a) return;
    this.busy.set(true);
    try {
      await this.api.resetAccountPassword(a.id, this.newPassword);
      this.msg.success('Password diganti');
      this.pwFor.set(null);
    } catch {
      /* pesan dari interceptor */
    } finally {
      this.busy.set(false);
    }
  }
}
