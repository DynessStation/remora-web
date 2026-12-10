import { ChangeDetectionStrategy, Component, computed, inject, signal, viewChild } from '@angular/core';
import { ADMIN_BASE, AdminApi, PartnerBadgeService, PartnerStats, PartnerV2 } from '@core';
import { STChange, STColumn, STComponent, STReq } from '@delon/abc/st';
import { SHARED_IMPORTS } from '@shared';
import { NzDescriptionsModule } from 'ng-zorro-antd/descriptions';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzMessageService } from 'ng-zorro-antd/message';

@Component({
  selector: 'app-mitra',
  template: `
    <page-header [content]="phContent" [title]="'Permintaan mitra'">
      <ng-template #phContent>Pengajuan dari formulir "Gabung Mitra" di website. Data ini bersifat pribadi, jangan dibagikan ke luar.</ng-template>
    </page-header>

    <div nz-row [nzGutter]="[16, 16]">
      @for (c of cards(); track c.title) {
        <div nz-col [nzXs]="12" [nzLg]="6">
          <nz-card class="stat" [class.hot]="c.hot">
            <div class="stat-title">{{ c.title }}</div>
            <div class="stat-value">{{ c.value }}</div>
          </nz-card>
        </div>
      }
    </div>

    <div nz-row [nzGutter]="[16, 16]" class="mt-md">
      <div nz-col [nzXs]="24" [nzLg]="16">
        <nz-card nzTitle="Permintaan per bulan (12 bulan)">
          <div class="months">
            @for (m of months(); track m.key) {
              <div class="mcol" [title]="m.label + ': ' + m.total">
                <span class="mval">{{ m.total || '' }}</span>
                <div class="mbar" [style.height.%]="m.pct"></div>
                <span class="mlab">{{ m.short }}</span>
              </div>
            }
          </div>
        </nz-card>
      </div>
      <div nz-col [nzXs]="24" [nzLg]="8">
        <nz-card nzTitle="Kota terbanyak">
          @for (c of stats()?.cities ?? []; track c.city) {
            <div class="row"><span>{{ c.city }}</span><b>{{ c.total }}</b></div>
          } @empty {
            <p class="text-grey">Belum ada data.</p>
          }
        </nz-card>
      </div>
    </div>

    <nz-card class="mt-md">
      <div class="toolbar">
        <nz-segmented [nzOptions]="filters" [(ngModel)]="filter" (ngModelChange)="search()" />
        <nz-input-wrapper class="search">
          <nz-icon nzInputPrefix nzType="search" />
          <input nz-input placeholder="Cari nama, email, telepon, kota" [(ngModel)]="q" (keyup.enter)="search()" aria-label="Cari mitra" />
        </nz-input-wrapper>
      </div>
      <st #st [data]="url" [req]="req" [columns]="columns" size="middle" (change)="onRow($event)">
        <ng-template st-row="nameTpl" let-i>
          @if (!i.is_read) { <nz-badge nzStatus="processing" /> }
          <span [class.unread]="!i.is_read">{{ i.name }}</span>
          <div class="text-grey snippet">{{ i.comment || '(tanpa pesan)' }}</div>
        </ng-template>
        <ng-template st-row="statusTpl" let-i>
          @if (i.replied_at) {
            <nz-tag nzColor="green">Dibalas</nz-tag>
          } @else if (!i.is_read) {
            <nz-tag nzColor="red">Baru</nz-tag>
          } @else {
            <nz-tag>Dibaca</nz-tag>
          }
        </ng-template>
      </st>
    </nz-card>

    <nz-drawer [nzVisible]="!!open()" [nzWidth]="460" nzTitle="Detail permintaan" (nzOnClose)="open.set(null)">
      <ng-container *nzDrawerContent>
        @if (open(); as p) {
          <h3 class="mb-xs">{{ p.name }}</h3>
          <p class="text-grey">{{ p.city }} · {{ p.created_at | date: 'd MMM y, HH:mm' }}</p>
          <nz-descriptions [nzColumn]="1" nzBordered nzSize="small">
            <nz-descriptions-item nzTitle="Email">{{ p.email }}</nz-descriptions-item>
            <nz-descriptions-item nzTitle="Telepon">{{ p.phone }}</nz-descriptions-item>
          </nz-descriptions>
          <h4 class="mt-md">Pesan</h4>
          <div class="msg">{{ p.comment || '(tanpa pesan)' }}</div>

          <h4 class="mt-lg">Balas</h4>
          <textarea nz-input rows="6" [(ngModel)]="reply"></textarea>
          <div class="actions">
            @if (waLink(p.phone)) {
              <a nz-button nzType="primary" [href]="waLink(p.phone) + '?text=' + enc(reply)" target="_blank" rel="noopener" (click)="replied(p)">
                <nz-icon nzType="whats-app" /> Kirim lewat WhatsApp
              </a>
            }
            @if (p.email) {
              <a nz-button routerLink="/email" [queryParams]="{ to: p.email, subject: subject, body: reply }" (click)="replied(p)">
                <nz-icon nzType="mail" /> Balas lewat email info@
              </a>
            }
          </div>
          @if (p.replied_at) {
            <p class="text-grey small mt-sm">Ditandai sudah dibalas {{ p.replied_at | date: 'd MMM y, HH:mm' }}.</p>
          }
          <nz-divider />
          <button nz-button (click)="mark(p, 'unread')">Tandai belum dibaca</button>
          <button nz-button nzDanger class="ml-sm" nz-popconfirm nzPopconfirmTitle="Arsipkan? Data tidak dihapus, hanya disembunyikan." nzOkText="Arsipkan"
            nzCancelText="Batal" (nzOnConfirm)="mark(p, 'archive')">Arsipkan</button>
        }
      </ng-container>
    </nz-drawer>
  `,
  styles: `
    .stat-title { color: rgba(0, 0, 0, 0.55); font-size: 13px; }
    .stat-value { font-size: 28px; font-weight: 600; }
    .stat.hot .stat-value { color: #d81324; }
    .months { display: flex; align-items: flex-end; gap: 6px; height: 160px; }
    .mcol { flex: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: 4px; }
    .mbar { width: 100%; max-width: 36px; background: #d81324; border-radius: 3px 3px 0 0; min-height: 2px; opacity: 0.85; }
    .mval { font-size: 11px; color: #666; }
    .mlab { font-size: 11px; color: #888; }
    .row { display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px solid #fafafa; }
    .toolbar { display: flex; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; align-items: center; }
    .search { max-width: 340px; flex: 1 1 240px; }
    .unread { font-weight: 600; }
    .snippet { font-size: 12px; display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; max-width: 420px; }
    .msg { white-space: pre-line; background: #fafafa; border-radius: 6px; padding: 10px 12px; }
    .actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px; }
    .small { font-size: 12px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...SHARED_IMPORTS, NzDescriptionsModule, NzDrawerModule],
})
export class MitraPage {
  private api = inject(AdminApi);
  private msg = inject(NzMessageService);
  private badge = inject(PartnerBadgeService);
  st = viewChild.required<STComponent>('st');
  url = `${ADMIN_BASE}/v2/partners`;
  req: STReq = { reName: { pi: 'page', ps: 'size' } };
  q = '';
  filters = ['Semua', 'Baru', 'Belum dibalas', 'Dibalas'];
  filter = 'Semua';
  stats = signal<PartnerStats | null>(null);
  open = signal<PartnerV2 | null>(null);
  reply = '';
  subject = 'Tanggapan permintaan kemitraan PT Remora Era Mandiri';
  enc = encodeURIComponent;

  columns: STColumn<PartnerV2>[] = [
    { title: 'Tanggal', index: 'created_at', width: 150, format: (i) => new Date(i.created_at.replace(' ', 'T')).toLocaleDateString('id-ID', { dateStyle: 'medium' }) },
    { title: 'Nama & pesan', index: 'name', render: 'nameTpl' },
    { title: 'Kota', index: 'city', width: 150 },
    { title: 'Status', width: 110, render: 'statusTpl' },
  ];

  cards = computed(() => {
    const s = this.stats();
    return [
      { title: 'Belum dibaca', value: s?.unread ?? 0, hot: !!s?.unread },
      { title: '30 hari terakhir', value: s?.month ?? 0, hot: false },
      { title: 'Sudah dibalas', value: s?.replied ?? 0, hot: false },
      { title: 'Total permintaan', value: s?.total ?? 0, hot: false },
    ];
  });

  months = computed(() => {
    const map = new Map((this.stats()?.monthly ?? []).map((m) => [m.month, m.total]));
    const out: { key: string; total: number; short: string; label: string; pct: number }[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      out.push({ key, total: map.get(key) ?? 0, short: d.toLocaleDateString('id-ID', { month: 'short' }), label: d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }), pct: 0 });
    }
    const max = Math.max(1, ...out.map((m) => m.total));
    out.forEach((m) => (m.pct = (m.total / max) * 85));
    return out;
  });

  constructor() {
    void this.loadStats();
  }

  async loadStats(): Promise<void> {
    this.stats.set(await this.api.partnerStats());
  }

  search(): void {
    const f = { Baru: 'baru', 'Belum dibalas': 'belum-dibalas', Dibalas: 'dibalas' }[this.filter] ?? '';
    this.st().load(1, { q: this.q.trim(), filter: f });
  }

  waLink(phone: string): string {
    const d = String(phone || '').replace(/\D/g, '').replace(/^0/, '62');
    return d.length >= 9 ? `https://wa.me/${d}` : '';
  }

  onRow(e: STChange<PartnerV2>): void {
    if (e.type !== 'click' || !e.click?.item) return;
    const p = e.click.item;
    this.reply = `Halo ${p.name},\n\nTerima kasih atas minat Anda menjadi mitra PT Remora Era Mandiri. `;
    this.open.set(p);
    if (!p.is_read) void this.mark(p, 'read', true);
  }

  async replied(p: PartnerV2): Promise<void> {
    await this.mark(p, 'replied', true);
  }

  async mark(p: PartnerV2, action: 'read' | 'unread' | 'replied' | 'archive', quiet = false): Promise<void> {
    try {
      await this.api.markPartner(p.id, action);
      if (action === 'archive' || action === 'unread') this.open.set(null);
      if (!quiet) this.msg.success(action === 'archive' ? 'Diarsipkan' : 'Disimpan');
      this.st().reload();
      void this.loadStats();
      void this.badge.check();
    } catch {
      /* pesan dari interceptor */
    }
  }
}
