import { ChangeDetectionStrategy, Component, inject, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { ADMIN_BASE, AdminApi, News } from '@core';
import { STColumn, STComponent } from '@delon/abc/st';
import { environment } from '@env/environment';
import { SHARED_IMPORTS } from '@shared';
import { NzMessageService } from 'ng-zorro-antd/message';

@Component({
  selector: 'app-artikel-list',
  template: `
    <page-header [content]="phContent" [title]="'Berita'" [action]="action">
      <ng-template #phContent>Artikel di halaman Berita. Artikel <b>Unggulan</b> tampil paling atas.</ng-template>
      <ng-template #action>
        <a nz-button nzType="primary" routerLink="baru"><nz-icon nzType="plus" /> Tulis berita</a>
      </ng-template>
    </page-header>
    <nz-card>
      <div class="toolbar">
        <nz-input-wrapper class="search">
          <nz-icon nzInputPrefix nzType="search" />
          <input nz-input placeholder="Cari judul berita" [(ngModel)]="q" (keyup.enter)="search()" aria-label="Cari berita" />
        </nz-input-wrapper>
        <button nz-button (click)="search()">Cari</button>
      </div>
      <st #st [data]="url" [columns]="columns" size="middle">
        <ng-template st-row="titleTpl" let-i>
          <a [routerLink]="[i.id]" class="title">{{ i.title }}</a>
          @if (+i.is_featured) {
            <nz-tag nzColor="red" class="ml-sm">Unggulan</nz-tag>
          }
          <div class="text-grey text-sm desc">{{ i.description }}</div>
        </ng-template>
      </st>
    </nz-card>
  `,
  styles: `
    .toolbar { display: flex; gap: 8px; margin-bottom: 16px; }
    .search { max-width: 320px; }
    .title { font-weight: 500; }
    .desc { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...SHARED_IMPORTS],
})
export class ArtikelList {
  private api = inject(AdminApi);
  private msg = inject(NzMessageService);
  private router = inject(Router);
  st = viewChild.required<STComponent>('st');
  url = `${ADMIN_BASE}/getnews`;
  q = '';

  columns: STColumn<News>[] = [
    { title: 'Gambar', index: 'thumbnail', type: 'img', width: 90, safeType: 'safeHtml' },
    { title: 'Judul', index: 'title', render: 'titleTpl' },
    { title: 'Penulis', index: 'author', width: 150 },
    {
      title: '',
      width: 200,
      buttons: [
        { text: 'Lihat', icon: 'export', click: (i) => window.open(`${environment['siteUrl']}/berita/${encodeURIComponent(i.slug)}`, '_blank', 'noopener') },
        { text: 'Ubah', icon: 'edit', click: (i) => this.router.navigate(['/berita', i.id]) },
        {
          text: 'Hapus',
          icon: 'delete',
          className: 'text-error',
          pop: { title: 'Hapus berita ini?', okText: 'Hapus', cancelText: 'Batal', okType: 'danger' },
          click: (i) => this.remove(i),
        },
      ],
    },
  ];

  search(): void {
    this.st().load(1, this.q.trim() ? { cari: this.q.trim() } : { cari: '' });
  }

  async remove(n: News): Promise<void> {
    try {
      await this.api.deleteNews(n.id);
      this.msg.success('Berita dihapus');
      this.st().reload();
    } catch {
      /* pesan dari interceptor */
    }
  }
}
