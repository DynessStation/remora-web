import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AdminApi } from '@core';
import { DA_SERVICE_TOKEN } from '@delon/auth';
import { SettingsService } from '@delon/theme';
import { NzAvatarModule } from 'ng-zorro-antd/avatar';
import { NzDropdownModule } from 'ng-zorro-antd/dropdown';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMenuModule } from 'ng-zorro-antd/menu';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule } from 'ng-zorro-antd/modal';

@Component({
  selector: 'header-user',
  template: `
    <div class="alain-default__nav-item d-flex align-items-center px-sm" nz-dropdown nzPlacement="bottomRight" [nzDropdownMenu]="userMenu">
      <nz-avatar [nzSrc]="user.avatar" nzSize="small" class="mr-sm" />
      {{ user.name }}
    </div>
    <nz-dropdown-menu #userMenu="nzDropdownMenu">
      <div nz-menu class="width-sm">
        <div nz-menu-item nzDisabled><span class="role">{{ user.email }}</span></div>
        <div nz-menu-item (click)="openPw()">
          <nz-icon nzType="lock" class="mr-sm" />
          Ganti password
        </div>
        <li nz-menu-divider></li>
        <div nz-menu-item (click)="logout()">
          <nz-icon nzType="logout" class="mr-sm" />
          Keluar
        </div>
      </div>
    </nz-dropdown-menu>

    <nz-modal [nzVisible]="pwOpen()" nzTitle="Ganti password saya" nzOkText="Simpan" nzCancelText="Batal" [nzOkLoading]="busy()"
      (nzOnOk)="savePw()" (nzOnCancel)="pwOpen.set(false)">
      <ng-container *nzModalContent>
        <form nz-form nzLayout="vertical" (ngSubmit)="savePw()">
          <nz-form-item>
            <nz-form-label nzRequired>Password sekarang</nz-form-label>
            <nz-form-control><input nz-input type="password" name="old" [(ngModel)]="oldPw" autocomplete="current-password" /></nz-form-control>
          </nz-form-item>
          <nz-form-item>
            <nz-form-label nzRequired>Password baru</nz-form-label>
            <nz-form-control nzExtra="Minimal 10 karakter, ada huruf dan angka. Perangkat lain yang sedang login akan otomatis keluar.">
              <input nz-input type="password" name="new" [(ngModel)]="newPw" autocomplete="new-password" />
            </nz-form-control>
          </nz-form-item>
          <nz-form-item>
            <nz-form-label nzRequired>Ulangi password baru</nz-form-label>
            <nz-form-control><input nz-input type="password" name="new2" [(ngModel)]="newPw2" autocomplete="new-password" /></nz-form-control>
          </nz-form-item>
        </form>
      </ng-container>
    </nz-modal>
  `,
  styles: `.role { font-size: 12px; color: rgba(0, 0, 0, 0.45); }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, NzDropdownModule, NzMenuModule, NzIconModule, NzAvatarModule, NzModalModule, NzFormModule, NzInputModule],
})
export class HeaderUser {
  protected readonly user = inject(SettingsService).user;
  private readonly router = inject(Router);
  private readonly tokenService = inject(DA_SERVICE_TOKEN);
  private readonly api = inject(AdminApi);
  private readonly msg = inject(NzMessageService);
  protected pwOpen = signal(false);
  protected busy = signal(false);
  protected oldPw = '';
  protected newPw = '';
  protected newPw2 = '';

  protected openPw(): void {
    this.oldPw = this.newPw = this.newPw2 = '';
    this.pwOpen.set(true);
  }

  protected async savePw(): Promise<void> {
    if (!this.oldPw || !this.newPw) return void this.msg.warning('Isi semua kolom');
    if (this.newPw !== this.newPw2) return void this.msg.warning('Ulangi password baru belum sama');
    this.busy.set(true);
    try {
      const r = await this.api.changeOwnPassword(this.oldPw, this.newPw);
      if (r.token) this.tokenService.set({ ...this.tokenService.get(), token: r.token });
      this.msg.success('Password diganti');
      this.pwOpen.set(false);
    } catch {
      /* pesan dari interceptor */
    } finally {
      this.busy.set(false);
    }
  }

  protected logout(): void {
    this.tokenService.clear();
    this.router.navigateByUrl(this.tokenService.login_url!);
  }
}
