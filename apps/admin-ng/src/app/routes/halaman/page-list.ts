import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AdminApi, SitePageSummary } from '@core';
import { environment } from '@env/environment';
import { SHARED_IMPORTS } from '@shared';

export function pagePath(slug: string): string {
  return slug === 'home' ? '/' : slug === '404' ? '/halaman-tidak-ada' : `/${slug}`;
}

@Component({
  selector: 'app-page-list',
  template: `
    <page-header [content]="phContent" [title]="'Halaman website'">
      <ng-template #phContent>Atur isi dan SEO tiap halaman. Perubahan tampil di website dalam ±1 menit.</ng-template>
    </page-header>
    <nz-card>
      <nz-table #t [nzData]="pages()" [nzLoading]="loading()" [nzShowPagination]="false" nzSize="middle">
        <thead>
          <tr>
            <th>Halaman</th>
            <th nzBreakWord>Judul (SEO)</th>
            <th nzWidth="90px">Bagian</th>
            <th nzWidth="100px">Status</th>
            <th nzWidth="150px">Diubah</th>
            <th nzWidth="150px" nzAlign="right"></th>
          </tr>
        </thead>
        <tbody>
          @for (p of t.data; track p.id) {
            <tr>
              <td>
                <a [routerLink]="[p.id]" class="name">{{ p.name }}</a>
                <div class="text-grey text-sm">{{ path(p.slug) }}</div>
              </td>
              <td>{{ p.title }}</td>
              <td>{{ p.sections }}</td>
              <td>
                <nz-tag [nzColor]="p.status ? 'success' : 'default'">{{ p.status ? 'Tayang' : 'Disembunyikan' }}</nz-tag>
              </td>
              <td class="nowrap">{{ p.updated_at | date: 'dd MMM yyyy, HH:mm' }}</td>
              <td nzAlign="right" class="nowrap">
                <a nz-button nzType="link" [href]="site + path(p.slug)" target="_blank" rel="noopener" nz-tooltip nzTooltipTitle="Lihat di website"><nz-icon nzType="export" /></a>
                <a nz-button nzType="primary" [routerLink]="[p.id]"><nz-icon nzType="edit" /> Edit</a>
              </td>
            </tr>
          }
        </tbody>
      </nz-table>
    </nz-card>
  `,
  styles: `
    .name { font-weight: 500; }
    .nowrap { white-space: nowrap; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...SHARED_IMPORTS],
})
export class PageList {
  private api = inject(AdminApi);
  site = environment['siteUrl'];
  path = pagePath;
  pages = signal<SitePageSummary[]>([]);
  loading = signal(true);

  constructor() {
    this.api
      .pages()
      .then((p) => this.pages.set(p))
      .finally(() => this.loading.set(false));
  }
}
