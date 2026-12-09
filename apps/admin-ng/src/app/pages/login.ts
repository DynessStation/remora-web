import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule, MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatProgressBarModule],
  template: `
    <main class="wrap">
      <mat-card class="card" appearance="outlined">
        @if (loading()) { <mat-progress-bar mode="indeterminate" /> }
        <mat-card-content>
          <img src="logo.png" alt="Remora" class="logo" />
          <h1>Admin Website</h1>
          <p class="muted">PT. Remora Era Mandiri</p>
          <form (ngSubmit)="submit()">
            <mat-form-field appearance="outline">
              <mat-label>Username</mat-label>
              <input matInput name="username" [(ngModel)]="username" autocomplete="username" required />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Password</mat-label>
              <input matInput name="password" type="password" [(ngModel)]="password" autocomplete="current-password" required />
            </mat-form-field>
            @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
            <button mat-flat-button type="submit" [disabled]="loading() || !username || !password">Masuk</button>
          </form>
        </mat-card-content>
      </mat-card>
    </main>
  `,
  styles: `
    .wrap { min-height: 100vh; display: grid; place-items: center; padding: 16px; background: var(--mat-sys-surface-container); }
    .card { width: min(380px, 100%); }
    .logo { height: 56px; display: block; margin: 8px auto 0; }
    h1 { text-align: center; margin: 12px 0 0; font: var(--mat-sys-headline-small); }
    .muted { text-align: center; color: var(--mat-sys-on-surface-variant); margin: 4px 0 20px; }
    form { display: flex; flex-direction: column; }
    .error { color: var(--mat-sys-error); margin: 0 0 12px; }
  `,
})
export class LoginPage {
  private auth = inject(AuthService);
  private router = inject(Router);
  username = '';
  password = '';
  loading = signal(false);
  error = signal<string | null>(null);

  async submit() {
    this.loading.set(true);
    this.error.set(null);
    const err = await this.auth.login(this.username.trim(), this.password);
    this.loading.set(false);
    if (err) this.error.set(err);
    else this.router.navigateByUrl('/');
  }
}
