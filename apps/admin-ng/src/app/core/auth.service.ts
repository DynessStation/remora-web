import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

const KEY = 'remora_admin_token';

interface LoginResponse { status: number; pesan?: string; token?: string; name?: string }

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private tokenSig = signal<string | null>(localStorage.getItem(KEY));

  readonly token = this.tokenSig.asReadonly();
  readonly user = computed(() => {
    const t = this.tokenSig();
    if (!t) return null;
    try {
      const p = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      if (p.exp && p.exp * 1000 < Date.now()) return null;
      return p as { sub: string; level: number; exp: number };
    } catch {
      return null;
    }
  });

  isLoggedIn() {
    return !!this.user();
  }

  async login(username: string, password: string): Promise<string | null> {
    const body = new URLSearchParams({ username, password });
    const res = await firstValueFrom(
      this.http.post<LoginResponse>(`${environment.apiUrl}/adminweb/akun/login`, body.toString(), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      }),
    ).catch((e) => ({ status: e.status, pesan: e.error?.pesan || 'Tidak bisa terhubung ke server' }) as LoginResponse);
    if (res.token) {
      localStorage.setItem(KEY, res.token);
      this.tokenSig.set(res.token);
      return null;
    }
    return res.pesan || 'Username / password salah';
  }

  logout() {
    localStorage.removeItem(KEY);
    this.tokenSig.set(null);
    this.router.navigateByUrl('/login');
  }
}
