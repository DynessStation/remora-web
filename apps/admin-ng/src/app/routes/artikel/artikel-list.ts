import { ChangeDetectionStrategy, Component, inject, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { ADMIN_BASE, AdminApi, Article } from '@core';
import { STColumn, STComponent, STReq } from '@delon/abc/st';
import { environment } from '@env/environment';
import { SHARED_IMPORTS } from '@shared';
import { NzMessageService } from 'ng-zorro-antd/message';

@Component({
  selector: 'app-artikel-list',
  template: `
    <page-header [content]="phContent" [title]="'Artikel'" [action]="action">
      <ng-template #phContent>Artikel tampil di halaman Artikel website. Artikel <b>Unggulan</b> tampil paling atas.</ng-template>
      <ng-template #action>
        <a nz-button nzType="primary" routerLink="baru"><nz-icon nzType="plus" /> Tulis artikel</a>
      </ng-template>
    </page-header>
    <nz-card>
      <div class="toolbar">
        <nz-input-wrapper class="search">
          <nz-icon nzInputPrefix nzType="search" />
          <input nz-input placeholder="Cari judul, kata kunci, atau penulis" [(ngModel)]="q" (keyup.enter)="search()" aria-label="Cari artikel" />
        </nz-input-wrapper>
        <nz-segmented [nzOptions]="filters" [(ngModel)]="filter" (ngModelChange)="search()" />
      </div>
      <st #st [data]="url" [req]="req" [columns]="columns" size="middle">
        <ng-template st-row="titleTpl" let-i>
          <a [routerLink]="[i.id]" class="title">{{ i.title }}</a>
          @if (i.featured) {
            <nz-tag nzColor="red" class="ml-sm">Unggulan</nz-tag>
          }
          <div class="text-grey desc">{{ i.description }}</div>
          <div class="kw">
            @for (k of i.keywords.slice(0, 4); track k) { <nz-tag>{{ k }}</nz-tag> }
          </div>
        </ng-template>
        <ng-template st-row="seoTpl" let-i>
          @if (i.seo_description) {
            <nz-badge nzStatus="success" nzText="Lengkap" />
          } @else {
            <nz-badge nzStatus="warning" nzText="Belum" />
          }
        </ng-template>
      </st>
    </nz-card>
  `,
  styles: `
    .toolbar { display: flex; gap: 8px; margin-bottom: 16px; flex-wrap: wrap; align-items: center; }
    .search { max-width: 360px; flex: 1 1 260px; }
    .title { font-weight: 500; }
    .desc { font-size: 13px; display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; }
    .kw { margin-top: 4px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...SHARED_IMPORTS],
})
export class ArtikelList {
  private api = inject(AdminApi);
  private msg = inject(NzMessageService);
  private router = inject(Router);
  st = viewChild.required<STComponent>('st');
  url = `${ADMIN_BASE}/v2/articles`;
  req: STReq = { reName: { pi: 'page', ps: 'size' } };
  q = '';
  filters = ['Semua', 'Unggulan'];
  filter = 'Semua';

  columns: STColumn<Article>[] = [
    { title: 'Gambar', index: 'thumbnail', type: 'img', width: 90, safeType: 'safeHtml' },
    { title: 'Judul', index: 'title', render: 'titleTpl' },
    { title: 'Penulis', index: 'author', width: 140 },
    { title: 'Tanggal', index: 'created_at', width: 130, format: (i) => new Date(i.created_at.replace(' ', 'T')).toLocaleDateString('id-ID', { dateStyle: 'medium' }) },
    { title: 'SEO', width: 90, render: 'seoTpl' },
    {
      title: '',
      width: 210,
      buttons: [
        { text: 'Lihat', icon: 'export', click: (i) => window.open(`${environment['siteUrl']}/artikel/${encodeURIComponent(i.slug)}`, '_blank', 'noopener') },
        { text: 'Ubah', icon: 'edit', click: (i) => this.router.navigate(['/artikel', i.id]) },
        {
          text: 'Arsipkan',
          icon: 'delete',
          className: 'text-error',
          pop: { title: 'Arsipkan artikel ini? Artikel hilang dari website tapi datanya tetap disimpan.', okText: 'Arsipkan', cancelText: 'Batal', okType: 'danger' },
          click: (i) => this.remove(i),
        },
      ],
    },
  ];

  search(): void {
    this.st().load(1, { q: this.q.trim(), featured: this.filter === 'Unggulan' ? '1' : '' });
  }

  async remove(n: Article): Promise<void> {
    try {
      await this.api.deleteArticle(n.id);
      this.msg.success('Artikel diarsipkan');
      this.st().reload();
    } catch {
      /* pesan dari interceptor */
    }
  }
}
