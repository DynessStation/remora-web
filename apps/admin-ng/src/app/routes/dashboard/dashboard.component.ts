import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AdminApi, Dashboard } from '@core';
import { DecimalPipe } from '@angular/common';
import { ACLService } from '@delon/acl';
import { environment } from '@env/environment';
import { SHARED_IMPORTS } from '@shared';

interface Check {
  label: string;
  bad: number;
  total?: number;
  link: string;
  hint: string;
}

@Component({
  selector: 'app-dashboard',
  template: `
    <page-header [content]="phContent" [title]="'Selamat datang di Admin Remora'" [breadcrumb]="emptyBc">
      <ng-template #phContent>Ringkasan pengunjung website, kesehatan data, dan pintasan pekerjaan.</ng-template>
    </page-header>

    @if (!d()) {
      <nz-card><nz-skeleton [nzActive]="true" [nzParagraph]="{ rows: 8 }" /></nz-card>
    } @else {
      <div nz-row [nzGutter]="[16, 16]">
        @for (c of cards(); track c.title) {
          <div nz-col [nzXs]="12" [nzLg]="6">
            <nz-card class="stat">
              <div class="stat-title"><nz-icon [nzType]="c.icon" /> {{ c.title }}</div>
              <div class="stat-value">{{ c.value | number }}</div>
              <div class="stat-sub" [class.up]="c.trend > 0" [class.down]="c.trend < 0">{{ c.sub }}</div>
            </nz-card>
          </div>
        }
      </div>

      <div nz-row [nzGutter]="[16, 16]" class="mt-md">
        <div nz-col [nzXs]="24" [nzLg]="16">
          <nz-card nzTitle="Pengunjung 30 hari terakhir">
            <svg class="chart" [attr.viewBox]="'0 0 ' + W + ' ' + H" preserveAspectRatio="none" role="img" aria-label="Grafik pengunjung harian">
              @for (g of grid(); track g.y) {
                <line [attr.x1]="0" [attr.x2]="W" [attr.y1]="g.y" [attr.y2]="g.y" class="grid" />
              }
              @for (b of bars(); track b.date) {
                <rect [attr.x]="b.x" [attr.y]="b.y" [attr.width]="b.w" [attr.height]="b.h" rx="2" class="bar">
                  <title>{{ b.label }}: {{ b.total }} kunjungan</title>
                </rect>
              }
            </svg>
            <div class="axis">
              <span>{{ bars()[0]?.label }}</span><span>{{ bars()[14]?.label }}</span><span>{{ bars()[29]?.label }}</span>
            </div>
          </nz-card>
        </div>
        <div nz-col [nzXs]="24" [nzLg]="8">
          <nz-card nzTitle="Perangkat (30 hari)">
            @for (x of devices(); track x.name) {
              <div class="dev">
                <span>{{ x.name }}</span>
                <nz-progress [nzPercent]="x.pct" nzSize="small" [nzFormat]="fmtPct" />
              </div>
            }
          </nz-card>
          <nz-card nzTitle="Halaman paling dilihat" class="mt-md">
            @if (d()!.pages.length) {
              @for (p of d()!.pages; track p.path) {
                <div class="row"><code>{{ p.path }}</code><b>{{ p.n }}</b></div>
              }
            } @else {
              <p class="text-grey small">Data per halaman mulai terkumpul setelah website versi baru tayang.</p>
            }
          </nz-card>
        </div>
      </div>

      <div nz-row [nzGutter]="[16, 16]" class="mt-md">
        <div nz-col [nzXs]="24" [nzLg]="14">
          <nz-card nzTitle="Kesehatan data" [nzExtra]="score">
            <ng-template #score>
              <nz-tag [nzColor]="okCount() === checks().length ? 'green' : 'orange'">{{ okCount() }}/{{ checks().length }} beres</nz-tag>
            </ng-template>
            @for (c of checks(); track c.label) {
              <a class="check" [routerLink]="c.link">
                @if (c.bad === 0) {
                  <nz-icon nzType="check-circle" nzTheme="fill" class="ok" />
                } @else {
                  <nz-icon nzType="warning" nzTheme="fill" class="warn" />
                }
                <div class="check-body">
                  <div>{{ c.label }} @if (c.bad) { <b>· {{ c.bad }}{{ c.total ? ' dari ' + c.total : '' }}</b> }</div>
                  @if (c.bad) { <div class="text-grey small">{{ c.hint }}</div> }
                </div>
              </a>
            }
          </nz-card>
        </div>
        <div nz-col [nzXs]="24" [nzLg]="10">
          <nz-card nzTitle="Isi website">
            <div class="mini">
              <a routerLink="/artikel"><b>{{ h()['articles'] }}</b><span>Artikel</span></a>
              <a routerLink="/produk"><b>{{ h()['products'] }}</b><span>Produk</span></a>
              <a routerLink="/galeri"><b>{{ h()['galery'] }}/{{ h()['galery_max'] }}</b><span>Galeri</span></a>
              @if (isAdmin()) {
                <a routerLink="/mitra"><b>{{ h()['partners_unread'] }}</b><span>Mitra belum dibaca</span></a>
              }
            </div>
            <p class="text-grey small mt-sm">Artikel terakhir: {{ h()['last_article'] ? (h()['last_article'] | date: 'd MMM y') : '-' }}</p>
          </nz-card>
          <nz-card nzTitle="Pintasan" class="mt-md">
            <div class="shortcuts">
              @for (s of shortcuts; track s.link) {
                <a [routerLink]="s.link" class="shortcut"><nz-icon [nzType]="s.icon" /><span>{{ s.text }}</span></a>
              }
              <a [href]="siteUrl" target="_blank" rel="noopener" class="shortcut"><nz-icon nzType="global" /><span>Lihat website</span></a>
            </div>
          </nz-card>
        </div>
      </div>
    }
    <ng-template #emptyBc></ng-template>
  `,
  styles: `
    .stat-title { color: rgba(0, 0, 0, 0.55); font-size: 13px; display: flex; gap: 6px; align-items: center; }
    .stat-value { font-size: 28px; font-weight: 600; line-height: 1.3; margin-top: 4px; }
    .stat-sub { font-size: 12px; color: #888; }
    .stat-sub.up { color: #389e0d; }
    .stat-sub.down { color: #cf1322; }
    .chart { width: 100%; height: 220px; display: block; }
    .chart .bar { fill: #d81324; opacity: 0.85; }
    .chart .bar:hover { opacity: 1; }
    .chart .grid { stroke: #f0f0f0; stroke-width: 1; }
    .axis { display: flex; justify-content: space-between; font-size: 12px; color: #888; margin-top: 6px; }
    .dev { display: grid; grid-template-columns: 80px 1fr; align-items: center; gap: 8px; margin-bottom: 6px; }
    .row { display: flex; justify-content: space-between; padding: 4px 0; border-bottom: 1px solid #fafafa; }
    .row code { font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 80%; }
    .check { display: flex; gap: 10px; padding: 8px 0; border-bottom: 1px solid #f5f5f5; color: inherit; }
    .check:last-child { border-bottom: 0; }
    .check:hover { background: #fafafa; }
    .check-body { flex: 1; }
    .ok { color: #52c41a; font-size: 16px; margin-top: 2px; }
    .warn { color: #faad14; font-size: 16px; margin-top: 2px; }
    .small { font-size: 12px; }
    .mini { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
    .mini a { border: 1px solid #f0f0f0; border-radius: 8px; padding: 10px 12px; color: inherit; display: flex; flex-direction: column; }
    .mini a:hover { border-color: #d81324; }
    .mini b { font-size: 22px; }
    .mini span { color: #888; font-size: 12px; }
    .shortcuts { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
    .shortcut { display: flex; gap: 8px; align-items: center; padding: 10px 12px; border: 1px solid #f0f0f0; border-radius: 8px; color: inherit; }
    .shortcut:hover { border-color: #d81324; color: #d81324; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...SHARED_IMPORTS, DecimalPipe],
})
export class DashboardComponent {
  private api = inject(AdminApi);
  private acl = inject(ACLService);
  siteUrl = environment['siteUrl'];
  d = signal<Dashboard | null>(null);
  W = 600;
  H = 200;
  fmtPct = (p: number) => `${Math.round(p)}%`;
  isAdmin = () => this.acl.can('admin');
  shortcuts = [
    { text: 'Tulis artikel', link: '/artikel/baru', icon: 'edit' },
    { text: 'Tambah produk', link: '/produk', icon: 'shopping' },
    { text: 'Unggah ke galeri', link: '/galeri', icon: 'picture' },
    { text: 'Ubah halaman', link: '/halaman', icon: 'layout' },
  ];

  h = computed(() => this.d()?.health ?? {});

  cards = computed(() => {
    const v = this.d()?.visitors;
    if (!v) return [];
    const day = new Date().getDate();
    const pace = day ? Math.round((v.month / day) * 30) : 0;
    const trend = v.last_month ? Math.round(((pace - v.last_month) / v.last_month) * 100) : 0;
    return [
      { title: 'Hari ini', value: v.today, icon: 'eye', sub: 'kunjungan', trend: 0 },
      { title: '7 hari', value: v.week, icon: 'calendar', sub: `rata-rata ${Math.round(v.week / 7)}/hari`, trend: 0 },
      { title: 'Bulan ini', value: v.month, icon: 'bar-chart', sub: `${trend >= 0 ? '▲' : '▼'} ${Math.abs(trend)}% perkiraan vs bulan lalu`, trend },
      { title: 'Total', value: v.total, icon: 'team', sub: 'sejak website tayang', trend: 0 },
    ];
  });

  bars = computed(() => {
    const daily = this.d()?.daily ?? [];
    const map = new Map(daily.map((x) => [String(x.date).slice(0, 10), x.total]));
    const days: { date: string; total: number; label: string }[] = [];
    for (let i = 29; i >= 0; i--) {
      const dt = new Date();
      dt.setDate(dt.getDate() - i);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      days.push({ date: key, total: map.get(key) ?? 0, label: dt.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) });
    }
    const max = Math.max(5, ...days.map((x) => x.total));
    const slot = this.W / days.length;
    return days.map((x, i) => {
      const h = (x.total / max) * (this.H - 10);
      return { ...x, x: i * slot + 2, w: slot - 4, h, y: this.H - h };
    });
  });

  grid = computed(() => [0.25, 0.5, 0.75].map((f) => ({ y: this.H * f })));

  devices = computed(() => {
    const dv = this.d()?.devices ?? {};
    const sum = Object.values(dv).reduce((a, b) => a + b, 0) || 1;
    return Object.entries(dv).map(([name, n]) => ({ name, pct: (n / sum) * 100 }));
  });

  checks = computed<Check[]>(() => {
    const h = this.h() as Record<string, number>;
    if (!this.d()) return [];
    return [
      { label: 'Artikel tanpa deskripsi SEO', bad: h['articles_no_seo'], total: h['articles'], link: '/artikel', hint: 'Isi Deskripsi SEO supaya tampil rapi di Google.' },
      { label: 'Artikel tanpa kata kunci', bad: h['articles_no_keyword'], total: h['articles'], link: '/artikel', hint: 'Tambahkan kata kunci agar artikel saling terhubung.' },
      { label: 'Gambar artikel belum dioptimasi', bad: h['articles_heavy_image'], link: '/artikel', hint: 'Unggah ulang gambar utama; sistem otomatis mengecilkan.' },
      { label: 'Produk dengan deskripsi terlalu pendek', bad: h['products_short_desc'], total: h['products'], link: '/produk', hint: 'Minimal 30 karakter supaya calon pembeli paham.' },
      { label: 'Foto produk belum dioptimasi', bad: h['products_heavy_image'], link: '/produk', hint: 'Unggah ulang foto produk.' },
      { label: 'Kategori tanpa produk', bad: h['empty_categories'], link: '/kategori', hint: 'Isi atau gabungkan kategori yang kosong.' },
      { label: 'Media galeri belum dioptimasi', bad: h['galery_heavy'], link: '/galeri', hint: 'Unggah ulang item lama.' },
      { label: 'Produk unggulan untuk beranda', bad: h['products_superior'] ? 0 : 1, link: '/produk', hint: 'Tandai minimal satu produk sebagai unggulan.' },
    ];
  });
  okCount = computed(() => this.checks().filter((c) => !c.bad).length);

  constructor() {
    void this.api.dashboard().then((d) => this.d.set(d));
  }
}
