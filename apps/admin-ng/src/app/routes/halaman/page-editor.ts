import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { AdminApi, SECTION_TYPES, SectionType, SitePage, SiteSection, errMsg } from '@core';
import { environment } from '@env/environment';
import { ImageField, SHARED_IMPORTS } from '@shared';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';

import { pagePath } from './page-list';
import { SectionModal } from './section-modal';

const DEFAULTS: Record<SectionType, Record<string, any>> = {
  page_header: { title: '', subtitle: 'PT Remora Era Mandiri | Non Asbestos Brake', image: '/img/carousel-bg-7.jpg' },
  html: {
    html: '<div class="container-xxl py-5">\n  <div class="container">\n    <h2 class="mb-3">Judul</h2>\n    <p>Isi teks…</p>\n  </div>\n</div>',
  },
  superior_products: { eyebrow: '// Produk //', title: 'Beberapa Produk Unggulan!' },
  galery: {},
  career_list: { title: 'Peluang Karir', intro: '' },
};

@Component({
  selector: 'app-page-editor',
  template: `
    @if (page(); as p) {
      <page-header [content]="phContent" [title]="p.name" [autoBreadcrumb]="false" [breadcrumb]="bc" [action]="action">
        <ng-template #bc>
          <nz-breadcrumb>
            <nz-breadcrumb-item><a routerLink="/dashboard">Beranda</a></nz-breadcrumb-item>
            <nz-breadcrumb-item><a routerLink="/halaman">Halaman</a></nz-breadcrumb-item>
            <nz-breadcrumb-item>{{ p.name }}</nz-breadcrumb-item>
          </nz-breadcrumb>
        </ng-template>
        <ng-template #phContent>{{ path() }} · diubah {{ p.updated_at | date: 'dd MMM yyyy, HH:mm' }}</ng-template>
        <ng-template #action>
          <a nz-button [href]="site + path()" target="_blank" rel="noopener"><nz-icon nzType="export" /> Lihat halaman</a>
        </ng-template>
      </page-header>

      <div nz-row [nzGutter]="16">
        <div nz-col [nzXs]="24" [nzXl]="13">
          <nz-card nzTitle="Bagian halaman" [nzExtra]="addBtn">
            <ng-template #addBtn>
              <button nz-button nzType="primary" nz-dropdown [nzDropdownMenu]="addMenu"><nz-icon nzType="plus" /> Tambah bagian</button>
              <nz-dropdown-menu #addMenu="nzDropdownMenu">
                <ul nz-menu>
                  @for (t of types; track t.type) {
                    <li nz-menu-item (click)="create(t.type)">
                      <nz-icon [nzType]="t.icon" class="mr-sm" />
                      <span>{{ t.label }}</span>
                    </li>
                  }
                </ul>
              </nz-dropdown-menu>
            </ng-template>
            <p class="text-grey">Seret <nz-icon nzType="holder" /> untuk mengubah urutan tampil di website.</p>
            <div cdkDropList (cdkDropListDropped)="drop($event)" class="list">
              @for (s of sections(); track s.id) {
                <div class="item" cdkDrag [class.off]="!s.status">
                  <nz-icon nzType="holder" cdkDragHandle class="handle" aria-label="Seret untuk mengubah urutan" />
                  <nz-icon [nzType]="typeIcon(s.type)" class="type-icon" />
                  <div class="info">
                    <strong>{{ s.label }}</strong>
                    <span class="text-grey text-sm">{{ typeName(s.type) }}</span>
                  </div>
                  <nz-switch nzSize="small" [ngModel]="!!s.status" (ngModelChange)="toggle(s, $event)" nz-tooltip [nzTooltipTitle]="s.status ? 'Tampil' : 'Disembunyikan'" />
                  <button nz-button nzType="text" (click)="edit(s)" aria-label="Edit bagian"><nz-icon nzType="edit" /></button>
                  <button nz-button nzType="text" nzDanger nz-popconfirm nzPopconfirmTitle="Hapus bagian ini? Tidak bisa dibatalkan." nzOkText="Hapus" nzCancelText="Batal" (nzOnConfirm)="remove(s)" aria-label="Hapus bagian">
                    <nz-icon nzType="delete" />
                  </button>
                </div>
              } @empty {
                <nz-empty nzNotFoundContent="Belum ada bagian" />
              }
            </div>
          </nz-card>
        </div>

        <div nz-col [nzXs]="24" [nzXl]="11">
          <nz-card nzTitle="SEO & berbagi link">
            <form nz-form nzLayout="vertical" (ngSubmit)="savePage()">
              <nz-form-item>
                <nz-form-label>Nama di admin</nz-form-label>
                <nz-form-control><input nz-input name="name" [(ngModel)]="p.name" /></nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label>Judul halaman (title)</nz-form-label>
                <nz-form-control [nzExtra]="titleCount">
                  <input nz-input name="title" [(ngModel)]="p.title" maxlength="255" />
                  <ng-template #titleCount><span [class.text-error]="(p.title || '').length > 60">{{ (p.title || '').length }}/60 karakter disarankan</span></ng-template>
                </nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label>Deskripsi (meta description)</nz-form-label>
                <nz-form-control [nzExtra]="descCount">
                  <textarea nz-input name="desc" rows="3" [(ngModel)]="p.meta_description"></textarea>
                  <ng-template #descCount><span [class.text-error]="(p.meta_description || '').length > 160">{{ (p.meta_description || '').length }}/160 karakter disarankan</span></ng-template>
                </nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label>Kata kunci (pisahkan dengan koma)</nz-form-label>
                <nz-form-control><input nz-input name="keywords" [(ngModel)]="p.keywords" /></nz-form-control>
              </nz-form-item>

              <div class="serp" aria-label="Pratinjau hasil Google">
                <span class="serp-url">www.remora.co.id{{ path() === '/' ? '' : ' › ' + path().slice(1) }}</span>
                <span class="serp-title">{{ p.title }}</span>
                <span class="serp-desc">{{ (p.meta_description || '').slice(0, 160) }}</span>
              </div>

              <nz-divider nzOrientation="left" nzText="Saat dibagikan (WhatsApp, Facebook)" />
              <nz-form-item>
                <nz-form-label>Judul saat dibagikan</nz-form-label>
                <nz-form-control><input nz-input name="og_title" [(ngModel)]="p.og_title" placeholder="Kosongkan = sama dengan judul halaman" /></nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label>Deskripsi saat dibagikan</nz-form-label>
                <nz-form-control><textarea nz-input name="og_desc" rows="2" [(ngModel)]="p.og_description" placeholder="Kosongkan = sama dengan deskripsi"></textarea></nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label>Gambar saat dibagikan</nz-form-label>
                <nz-form-control>
                  <app-image-field label="Gambar saat dibagikan" hint="Disarankan 1200×630 px" [value]="p.og_image || ''" (valueChange)="p.og_image = $event" />
                </nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <label nz-checkbox name="status" [ngModel]="!!p.status" (ngModelChange)="p.status = $event ? 1 : 0" [nzDisabled]="p.slug === 'home' || p.slug === '404'">Halaman tayang</label>
              </nz-form-item>
              <button nz-button nzType="primary" type="submit" [nzLoading]="saving()"><nz-icon nzType="save" /> Simpan SEO</button>
            </form>
          </nz-card>
        </div>
      </div>
    } @else {
      <nz-card><nz-skeleton [nzActive]="true" [nzParagraph]="{ rows: 8 }" /></nz-card>
    }
  `,
  styles: `
    .list { display: flex; flex-direction: column; gap: 8px; }
    .item { display: flex; align-items: center; gap: 10px; padding: 8px 8px 8px 10px; border: 1px solid #f0f0f0; border-radius: 8px; background: #fff; }
    .item:hover { border-color: #ffccc7; }
    .item.off { opacity: 0.55; }
    .info { flex: 1; display: flex; flex-direction: column; min-width: 0; }
    .info strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .handle { cursor: grab; color: rgba(0, 0, 0, 0.45); }
    .type-icon { color: #d81324; font-size: 18px; }
    .cdk-drag-preview { box-shadow: 0 6px 16px rgba(0, 0, 0, 0.15); }
    .cdk-drag-placeholder { opacity: 0.3; }
    .serp { display: flex; flex-direction: column; gap: 2px; padding: 12px; border-radius: 8px; background: #fafafa; border: 1px solid #f0f0f0; margin-bottom: 8px; }
    .serp-url { font-size: 12px; color: #4d5156; }
    .serp-title { color: #1a0dab; font-size: 18px; line-height: 1.3; }
    .serp-desc { color: #4d5156; font-size: 13px; }
    .text-error { color: #ff4d4f; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...SHARED_IMPORTS, DragDropModule, ImageField],
})
export class PageEditor {
  private api = inject(AdminApi);
  private modal = inject(NzModalService);
  private msg = inject(NzMessageService);
  id = input.required<string>();
  site = environment['siteUrl'];
  types = SECTION_TYPES;
  page = signal<SitePage | null>(null);
  sections = signal<SiteSection[]>([]);
  saving = signal(false);
  path = computed(() => pagePath(this.page()?.slug ?? ''));

  constructor() {
    effect(() => void this.load(Number(this.id())));
  }

  typeName(t: string): string {
    return SECTION_TYPES.find((x) => x.type === t)?.label ?? t;
  }
  typeIcon(t: string): string {
    return SECTION_TYPES.find((x) => x.type === t)?.icon ?? 'block';
  }

  async load(id: number): Promise<void> {
    const d = await this.api.page(id);
    this.page.set(d.page);
    this.sections.set(d.sections);
  }

  async savePage(): Promise<void> {
    const p = this.page();
    if (!p) return;
    this.saving.set(true);
    try {
      const r = await this.api.savePage(p);
      this.msg.success(r.pesan || 'Tersimpan');
    } catch {
      /* pesan sudah ditampilkan interceptor */
    } finally {
      this.saving.set(false);
    }
  }

  private async saveSection(s: SiteSection): Promise<void> {
    try {
      await this.api.saveSection({ ...s, page_id: this.page()!.id });
      this.msg.success('Bagian disimpan');
      await this.load(this.page()!.id);
    } catch (e) {
      this.msg.error(errMsg(e));
    }
  }

  private open(data: SiteSection, title: string): void {
    this.modal
      .create<SectionModal, SiteSection, SiteSection>({
        nzTitle: title,
        nzContent: SectionModal,
        nzData: data,
        nzWidth: 900,
        nzMaskClosable: false,
        nzOkText: 'Simpan',
        nzCancelText: 'Batal',
        nzOnOk: (cmp) => {
          void this.saveSection(cmp.value());
        },
      });
  }

  edit(s: SiteSection): void {
    this.open(s, `Edit bagian · ${this.typeName(s.type)}`);
  }

  create(type: SectionType): void {
    this.open({ type, label: this.typeName(type), data: structuredClone(DEFAULTS[type]), status: 1 }, `Tambah bagian · ${this.typeName(type)}`);
  }

  toggle(s: SiteSection, on: boolean): void {
    void this.saveSection({ ...s, status: on ? 1 : 0 });
  }

  async remove(s: SiteSection): Promise<void> {
    try {
      await this.api.deleteSection(s.id!);
      this.msg.success('Bagian dihapus');
      this.sections.update((list) => list.filter((x) => x.id !== s.id));
    } catch (e) {
      this.msg.error(errMsg(e));
    }
  }

  async drop(ev: CdkDragDrop<SiteSection[]>): Promise<void> {
    if (ev.previousIndex === ev.currentIndex) return;
    const list = [...this.sections()];
    moveItemInArray(list, ev.previousIndex, ev.currentIndex);
    this.sections.set(list);
    try {
      await this.api.reorderSections(list.map((s) => s.id!));
      this.msg.success('Urutan disimpan');
    } catch (e) {
      this.msg.error(errMsg(e));
    }
  }
}
