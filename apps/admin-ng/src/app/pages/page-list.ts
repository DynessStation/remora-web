import { Component, inject, resource } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { SiteApi } from '../core/site-api';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-page-list',
  imports: [DatePipe, RouterLink, MatTableModule, MatChipsModule, MatButtonModule, MatIconModule, MatProgressBarModule],
  template: `
    <header class="head">
      <div>
        <h1>Halaman website</h1>
        <p class="muted">Atur isi dan SEO tiap halaman. Perubahan tampil di website dalam ±1 menit.</p>
      </div>
    </header>
    @if (pages.isLoading()) { <mat-progress-bar mode="indeterminate" /> }
    @if (pages.error()) { <p class="error">Gagal memuat daftar halaman.</p> }
    @if (pages.value(); as rows) {
      <table mat-table [dataSource]="rows" class="table">
        <ng-container matColumnDef="name">
          <th mat-header-cell *matHeaderCellDef>Halaman</th>
          <td mat-cell *matCellDef="let p">
            <a [routerLink]="['/halaman', p.id]" class="name">{{ p.name }}</a>
            <div class="muted small">{{ path(p.slug) }}</div>
          </td>
        </ng-container>
        <ng-container matColumnDef="title">
          <th mat-header-cell *matHeaderCellDef class="hide-sm">Judul (SEO)</th>
          <td mat-cell *matCellDef="let p" class="hide-sm">{{ p.title }}</td>
        </ng-container>
        <ng-container matColumnDef="status">
          <th mat-header-cell *matHeaderCellDef>Status</th>
          <td mat-cell *matCellDef="let p">
            <mat-chip-set><mat-chip [class.off]="!p.status">{{ p.status ? 'Tayang' : 'Disembunyikan' }}</mat-chip></mat-chip-set>
          </td>
        </ng-container>
        <ng-container matColumnDef="updated">
          <th mat-header-cell *matHeaderCellDef class="hide-sm">Diubah</th>
          <td mat-cell *matCellDef="let p" class="hide-sm nowrap">{{ p.updated_at | date: 'd MMM y, HH:mm' }}</td>
        </ng-container>
        <ng-container matColumnDef="actions">
          <th mat-header-cell *matHeaderCellDef></th>
          <td mat-cell *matCellDef="let p" class="actions">
            <a mat-icon-button [href]="site + path(p.slug)" target="_blank" rel="noopener" aria-label="Lihat di website"><mat-icon>open_in_new</mat-icon></a>
            <a mat-flat-button [routerLink]="['/halaman', p.id]">Edit</a>
          </td>
        </ng-container>
        <tr mat-header-row *matHeaderRowDef="cols"></tr>
        <tr mat-row *matRowDef="let row; columns: cols"></tr>
      </table>
    }
  `,
  styles: `
    h1 { font: var(--mat-sys-headline-small); margin: 0; }
    .head { margin-bottom: 16px; }
    .muted { color: var(--mat-sys-on-surface-variant); margin: 4px 0 0; }
    .small { font: var(--mat-sys-body-small); }
    .name { font-weight: 500; color: inherit; }
    .actions { text-align: right; white-space: nowrap; }
    .table { border: 1px solid var(--mat-sys-outline-variant); border-radius: 12px; overflow: hidden; }
    .off { opacity: .6; }
    .nowrap { white-space: nowrap; }
    .error { color: var(--mat-sys-error); }
    @media (max-width: 700px) { .hide-sm { display: none; } }
  `,
})
export class PageList {
  private api = inject(SiteApi);
  site = environment.siteUrl;
  cols = ['name', 'title', 'status', 'updated', 'actions'];
  pages = resource({ loader: () => this.api.pages() });
  path(slug: string) {
    return slug === 'home' ? '/' : slug === '404' ? '/halaman-tidak-ada' : `/${slug}`;
  }
}
