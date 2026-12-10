import { HttpClient, HttpContext } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { SILENT, StartupService, errMsg } from '@core';
import { ALLOW_ANONYMOUS, DA_SERVICE_TOKEN } from '@delon/auth';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { finalize } from 'rxjs';

interface LoginRes {
  status: number;
  pesan: string;
  token?: string;
  username?: string;
  name?: string;
  role?: string;
}

@Component({
  selector: 'passport-login',
  template: `
    <form nz-form [formGroup]="form" (ngSubmit)="submit()" role="form">
      @if (error()) {
        <nz-alert nzType="error" [nzMessage]="error()" nzShowIcon class="mb-lg" />
      }
      <nz-form-item>
        <nz-form-control nzErrorTip="Isi username">
          <nz-input-wrapper>
            <nz-icon nzInputPrefix nzType="user" />
            <input nz-input nzSize="large" formControlName="username" autocomplete="username" placeholder="Username" aria-label="Username" />
          </nz-input-wrapper>
        </nz-form-control>
      </nz-form-item>
      <nz-form-item>
        <nz-form-control nzErrorTip="Isi password">
          <nz-input-wrapper>
            <nz-icon nzInputPrefix nzType="lock" />
            <input
              nz-input
              nzSize="large"
              [type]="showPass() ? 'text' : 'password'"
              formControlName="password"
              autocomplete="current-password"
              placeholder="Password"
              aria-label="Password"
            />
            <nz-icon nzInputSuffix class="pointer" [nzType]="showPass() ? 'eye-invisible' : 'eye'" (click)="showPass.set(!showPass())" />
          </nz-input-wrapper>
        </nz-form-control>
      </nz-form-item>
      <nz-form-item>
        <button nz-button type="submit" nzType="primary" nzSize="large" [nzLoading]="loading()" nzBlock>Masuk</button>
      </nz-form-item>
    </form>
  `,
  styles: `
    :host { display: block; width: 368px; max-width: 100%; margin: 0 auto; }
    .pointer { cursor: pointer; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, NzAlertModule, NzFormModule, NzInputModule, NzButtonModule, NzIconModule],
})
export class UserLoginComponent {
  private readonly router = inject(Router);
  private readonly tokenService = inject(DA_SERVICE_TOKEN);
  private readonly startupSrv = inject(StartupService);
  private readonly http = inject(HttpClient);

  form = inject(FormBuilder).nonNullable.group({
    username: ['', [Validators.required]],
    password: ['', [Validators.required]],
  });
  error = signal('');
  loading = signal(false);
  showPass = signal(false);

  submit(): void {
    this.error.set('');
    Object.values(this.form.controls).forEach((c) => {
      c.markAsDirty();
      c.updateValueAndValidity();
    });
    if (this.form.invalid) return;

    const body = new URLSearchParams(this.form.getRawValue()).toString();
    this.loading.set(true);
    this.http
      .post<LoginRes>('adminweb/akun/login', body, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        context: new HttpContext().set(ALLOW_ANONYMOUS, true).set(SILENT, true),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          if (!res.token) return this.error.set(res.pesan || 'Login gagal');
          this.tokenService.set({ token: res.token, username: res.username, name: res.name, role: res.role });
          this.startupSrv.setUser();
          let url = this.tokenService.referrer?.url || '/';
          if (url.includes('/passport')) url = '/';
          this.router.navigateByUrl(url);
        },
        error: (e) => this.error.set(errMsg(e)),
      });
  }
}
