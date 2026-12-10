import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { ADMIN_BASE } from '@core';
import { STColumn, STComponent } from '@delon/abc/st';
import { SHARED_IMPORTS } from '@shared';

interface Partner {
  id: number;
  name: string;
  email: string;
  telp: string;
  country: string;
  comment: string;
  created_at: string;
}

@Component({
  selector: 'app-mitra',
  template: `
    <page-header [content]="phContent" [title]="'Permintaan mitra'">
      <ng-template #phContent>Pengajuan dari formulir "Jadi mitra" di website. Data ini bersifat pribadi, jangan dibagikan.</ng-template>
    </page-header>
    <nz-card>
      <div class="toolbar">
        <nz-input-wrapper class="search">
          <nz-icon nzInputPrefix nzType="search" />
          <input nz-input placeholder="Cari nama" [(ngModel)]="q" (keyup.enter)="search()" aria-label="Cari mitra" />
        </nz-input-wrapper>
        <button nz-button (click)="search()">Cari</button>
      </div>
      <st #st [data]="url" [columns]="columns" size="middle" [expand]="expand" expandRowByClick>
        <ng-template #expand let-i>
          <div class="comment">{{ i.comment || '(tanpa pesan)' }}</div>
        </ng-template>
        <ng-template st-row="contactTpl" let-i>
          <a [href]="'mailto:' + i.email">{{ i.email }}</a>
          @if (i.telp) {
            <div><a [href]="wa(i.telp)" target="_blank" rel="noopener"><nz-icon nzType="whats-app" /> {{ i.telp }}</a></div>
          }
        </ng-template>
      </st>
    </nz-card>
  `,
  styles: `
    .toolbar { display: flex; gap: 8px; margin-bottom: 16px; }
    .search { max-width: 320px; }
    .comment { white-space: pre-line; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...SHARED_IMPORTS],
})
export class MitraPage {
  st = viewChild.required<STComponent>('st');
  url = `${ADMIN_BASE}/getpartner`;
  q = '';
  columns: STColumn<Partner>[] = [
    { title: 'Tanggal', index: 'created_at', width: 170, format: (i) => new Date(i.created_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) },
    { title: 'Nama', index: 'name' },
    { title: 'Kontak', index: 'email', render: 'contactTpl' },
    { title: 'Negara/kota', index: 'country', width: 160 },
  ];

  search(): void {
    this.st().load(1, { cari: this.q.trim() });
  }

  wa(telp: string): string {
    return 'https://wa.me/' + telp.replace(/\D/g, '').replace(/^0/, '62');
  }
}
