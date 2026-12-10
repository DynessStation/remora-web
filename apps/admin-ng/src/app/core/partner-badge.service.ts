import { HttpClient } from '@angular/common/http';
import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { ACLService } from '@delon/acl';
import { MenuService } from '@delon/theme';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { Router } from '@angular/router';

import { ADMIN_BASE } from './api';

/** Badge "Permintaan mitra" di menu: cek jumlah yang belum dibaca tiap 30 detik, tanpa perlu refresh. */
@Injectable({ providedIn: 'root' })
export class PartnerBadgeService {
  private http = inject(HttpClient);
  private menu = inject(MenuService);
  private acl = inject(ACLService);
  private notify = inject(NzNotificationService);
  private router = inject(Router);
  readonly unread = signal(0);
  readonly chatUnread = signal(0);
  readonly mailUnread = signal(0);
  private mailTick = 0;
  private chatLast = -1;
  private last: string | null = null;
  private timer?: ReturnType<typeof setInterval>;
  private started = false;

  start(destroy: DestroyRef): void {
    if (this.started || !this.acl.can('admin')) return;
    this.started = true;
    const tick = () => void this.check();
    tick();
    this.timer = setInterval(tick, 15_000);
    const onVis = () => document.visibilityState === 'visible' && tick();
    document.addEventListener('visibilitychange', onVis);
    destroy.onDestroy(() => {
      clearInterval(this.timer);
      document.removeEventListener('visibilitychange', onVis);
      this.started = false;
    });
  }

  /** Dipanggil halaman Mitra setelah menandai dibaca, supaya badge langsung ikut berubah. */
  async check(): Promise<void> {
    if (document.visibilityState === 'hidden' && this.last !== null) return;
    try {
      const r = await new Promise<{ unread: number; last: string | null }>((ok, no) =>
        this.http.get<{ unread: number; last: string | null }>(`${ADMIN_BASE}/v2/partners/unread`).subscribe({ next: ok, error: no }),
      );
      if (this.last !== null && r.last && r.last !== this.last && r.unread > this.unread()) {
        const ref = this.notify.info('Permintaan mitra baru', 'Ada calon mitra yang baru mengisi formulir di website.', { nzDuration: 8000 });
        ref.onClick.subscribe(() => this.router.navigateByUrl('/mitra'));
      }
      this.last = r.last ?? '';
      this.unread.set(r.unread);
      this.menu.setItem('mitra', { badge: r.unread, badgeOverflowCount: 99 } as never);
      await this.checkChat();
      if (this.mailTick++ % 4 === 0) await this.checkMail();
      this.updateTitle();
    } catch {
      /* diam saja: dicoba lagi sebentar lagi */
    }
  }

  async checkChat(): Promise<void> {
    try {
      const c = await new Promise<{ unread: number }>((ok, no) =>
        this.http.get<{ unread: number }>(`${ADMIN_BASE}/v2/chats/unread`).subscribe({ next: ok, error: no }),
      );
      if (this.chatLast >= 0 && c.unread > this.chatLast && !this.router.url.startsWith('/chat')) {
        const ref = this.notify.info('Pesan chat baru', 'Ada pengunjung website yang mengirim pesan.', { nzDuration: 8000 });
        ref.onClick.subscribe(() => this.router.navigateByUrl('/chat'));
      }
      this.chatLast = c.unread;
      this.chatUnread.set(c.unread);
      this.menu.setItem('chat', { badge: c.unread, badgeOverflowCount: 99 } as never);
    } catch {
      /* dicoba lagi nanti */
    }
  }

  /** Email dicek tiap ~1 menit (lebih jarang, karena lewat server email Hostinger). */
  async checkMail(): Promise<void> {
    try {
      const m = await new Promise<{ unread: number }>((ok, no) =>
        this.http.get<{ unread: number }>(`${ADMIN_BASE}/v2/mail/unread`).subscribe({ next: ok, error: no }),
      );
      this.mailUnread.set(m.unread);
      this.menu.setItem('email', { badge: m.unread, badgeOverflowCount: 99 } as never);
    } catch {
      /* email belum dihubungkan / sibuk */
    }
  }

  updateTitle(): void {
    const n = this.unread() + this.chatUnread();
    document.title = document.title.replace(/^\(\d+\) /, '');
    if (n) document.title = `(${n}) ${document.title}`;
  }
}
