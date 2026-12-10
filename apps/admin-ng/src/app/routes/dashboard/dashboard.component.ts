import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AdminApi, SitePageSummary, Visitor, VisitorStats } from '@core';
import { environment } from '@env/environment';
import { SHARED_IMPORTS } from '@shared';

@Component({
  selector: 'app-dashboard',
  template: `
    <page-header [content]="phContent" [title]="'Selamat datang di Admin Remora'" [breadcrumb]="emptyBc">
      <ng-template #phContent>Ringkasan pengunjung website dan pintasan pekerjaan yang sering dilakukan.</ng-template>
    </page-header>

    <div nz-row [nzGutter]="16">
      @for (c of cards; track c.key) {
        <div nz-col [nzXs]="24" [nzSm]="8">
          <nz-card class="stat">
            <nz-statistic [nzValue]="stats()?.[c.key] ?? 0" [nzTitle]="c.title" [nzPrefix]="icon" />
            <ng-template #icon><nz-icon [nzType]="c.icon" class="text-primary mr-sm" /></ng-template>
          </nz-card>
        </div>
      }
    </div>

    <div nz-row [nzGutter]="16" class="mt-md">
      <div nz-col [nzXs]="24" [nzLg]="9">
        <nz-card nzTitle="Pintasan">
          <div class="shortcuts">
            @for (s of shortcuts; track s.link) {
              <a [routerLink]="s.link" class="shortcut">
                <nz-icon [nzType]="s.icon" />
                <span>{{ s.text }}</span>
              </a>
            }
            <a [href]="siteUrl" target="_blank" rel="noopener" class="shortcut">
              <nz-icon nzType="global" />
              <span>Lihat website</span>
            </a>
          </div>
        </nz-card>
        <nz-card nzTitle="Halaman website" class="mt-md" [nzExtra]="allPages">
          <ng-template #allPages><a routerLink="/halaman">Semua</a></ng-template>
          <nz-list nzSize="small" [nzLoading]="pages() === null">
            @for (p of (pages() ?? []).slice(0, 6); track p.id) {
              <nz-list-item>
                <a [routerLink]="['/halaman', p.id]">{{ p.name }}</a>
                <span class="text-grey">{{ p.updated_at | date: 'dd MMM yyyy' }}</span>
              </nz-list-item>
            }
          </nz-list>
        </nz-card>
      </div>
      <div nz-col [nzXs]="24" [nzLg]="15">
        <nz-card nzTitle="Pengunjung terakhir">
          <nz-table #t [nzData]="visitors() ?? []" [nzLoading]="visitors() === null" nzSize="small" [nzPageSize]="8" [nzShowPagination]="(visitors()?.length ?? 0) > 8">
            <thead>
              <tr>
                <th nzWidth="170px">Waktu</th>
                <th>Perangkat</th>
              </tr>
            </thead>
            <tbody>
              @for (v of t.data; track $index) {
                <tr>
                  <td>{{ v.created_at | date: 'dd MMM yyyy, HH:mm' }}</td>
                  <td class="ua" [title]="v.user_agent">{{ device(v.user_agent) }}</td>
                </tr>
              }
            </tbody>
          </nz-table>
        </nz-card>
      </div>
    </div>
  `,
  styles: `
    .stat { height: 100%; }
    .shortcuts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
    .shortcut { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 14px 6px; border-radius: 8px;
      color: rgba(0, 0, 0, 0.75); text-align: center; transition: background 0.2s; }
    .shortcut:hover { background: #fff1f0; color: #d81324; }
    .shortcut nz-icon { font-size: 22px; color: #d81324; }
    .ua { max-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; width: 100%; }
    nz-list-item { display: flex; justify-content: space-between; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...SHARED_IMPORTS],
})
export class DashboardComponent {
  private api = inject(AdminApi);
  protected siteUrl = environment['siteUrl'];
  protected emptyBc = null as any;
  stats = signal<VisitorStats | null>(null);
  visitors = signal<Visitor[] | null>(null);
  pages = signal<SitePageSummary[] | null>(null);

  cards: Array<{ key: keyof VisitorStats; title: string; icon: string }> = [
    { key: 'today', title: 'Pengunjung hari ini', icon: 'user' },
    { key: 'month', title: 'Pengunjung bulan ini', icon: 'calendar' },
    { key: 'total', title: 'Total pengunjung', icon: 'line-chart' },
  ];
  shortcuts = [
    { text: 'Tambah berita', link: '/berita/baru', icon: 'edit' },
    { text: 'Produk', link: '/produk', icon: 'shopping' },
    { text: 'Unggah ke galeri', link: '/galeri', icon: 'cloud-upload' },
    { text: 'Edit beranda', link: '/halaman', icon: 'home' },
    { text: 'Nomor WA & alamat', link: '/pengaturan', icon: 'phone' },
  ];

  constructor() {
    this.api.visitorStats().then((s) => this.stats.set(s), () => this.stats.set(null));
    this.api.recentVisitors().then((v) => this.visitors.set(v), () => this.visitors.set([]));
    this.api.pages().then((p) => this.pages.set([...p].sort((a, b) => b.updated_at.localeCompare(a.updated_at))), () => this.pages.set([]));
  }

  /** Ringkas user agent jadi "Chrome · Android" agar mudah dibaca. */
  device(ua: string): string {
    if (!ua) return '-';
    const os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iOS' : /Windows/i.test(ua) ? 'Windows' : /Mac OS/i.test(ua) ? 'macOS' : /Linux/i.test(ua) ? 'Linux' : 'Lainnya';
    const br = /bot|crawl|spider/i.test(ua) ? 'Bot' : /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser lain';
    return `${br} · ${os}`;
  }
}
