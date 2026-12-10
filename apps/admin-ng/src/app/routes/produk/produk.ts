import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { ADMIN_BASE, AdminApi, CategoryV2, ProductV2 } from '@core';
import { STColumn, STComponent, STReq } from '@delon/abc/st';
import { SHARED_IMPORTS } from '@shared';
import { NzMessageService } from 'ng-zorro-antd/message';

interface ProductForm {
  id?: string;
  category_id: string;
  name: string;
  description: string;
  price: number | null;
  show_price: boolean;
  superior: boolean;
  image?: string | null;
}

@Component({
  selector: 'app-produk',
  template: `
    <page-header [content]="phContent" [title]="'Produk'" [action]="action">
      <ng-template #phContent>Produk tampil di halaman Produk. Tandai <b>Unggulan</b> agar muncul di carousel beranda.</ng-template>
      <ng-template #action>
        <button nz-button nzType="primary" (click)="openForm()"><nz-icon nzType="plus" /> Tambah produk</button>
      </ng-template>
    </page-header>
    <nz-card>
      <div class="cats">
        <button nz-button [nzType]="cat === '' ? 'primary' : 'default'" nzShape="round" (click)="setCat('')">Semua ({{ totalAll() }})</button>
        @for (c of categories(); track c.id) {
          <button nz-button [nzType]="cat === c.id ? 'primary' : 'default'" nzShape="round" (click)="setCat(c.id)">{{ c.name }} ({{ c.total }})</button>
        }
      </div>
      <div class="toolbar">
        <nz-input-wrapper class="search">
          <nz-icon nzInputPrefix nzType="search" />
          <input nz-input placeholder="Cari nama produk" [(ngModel)]="q" (keyup.enter)="search()" aria-label="Cari produk" />
        </nz-input-wrapper>
        <label nz-checkbox [(ngModel)]="onlySuperior" (ngModelChange)="search()">Hanya unggulan</label>
      </div>
      <st #st [data]="url" [req]="req" [columns]="columns" size="middle">
        <ng-template st-row="nameTpl" let-i>
          <span class="pname">{{ i.name }}</span>
          @if (i.superior) {
            <nz-tag nzColor="red" class="ml-sm"><nz-icon nzType="star" nzTheme="fill" /> Unggulan</nz-tag>
          }
          <div class="text-grey desc">{{ i.description }}</div>
        </ng-template>
      </st>
    </nz-card>

    <nz-modal [nzVisible]="formOpen()" [nzTitle]="f.id ? 'Ubah produk' : 'Tambah produk'" nzOkText="Simpan" nzCancelText="Batal" [nzWidth]="760"
      [nzOkLoading]="busy()" [nzMaskClosable]="false" (nzOnOk)="submit()" (nzOnCancel)="formOpen.set(false)">
      <ng-container *nzModalContent>
        <form nz-form nzLayout="vertical">
          <div nz-row [nzGutter]="20">
            <div nz-col [nzXs]="24" [nzMd]="15">
              <nz-form-item>
                <nz-form-label nzRequired>Nama produk</nz-form-label>
                <nz-form-control><input nz-input name="name" [(ngModel)]="f.name" maxlength="200" placeholder="mis. Brake Pads Avanza" /></nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label nzRequired>Kategori</nz-form-label>
                <nz-form-control>
                  <nz-select name="cat" [(ngModel)]="f.category_id" nzPlaceHolder="Pilih kategori">
                    @for (c of categories(); track c.id) {
                      <nz-option [nzValue]="c.id" [nzLabel]="c.name" />
                    }
                  </nz-select>
                </nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label>Deskripsi</nz-form-label>
                <nz-form-control nzExtra="Tulis keunggulan singkat. Tampil di kartu produk website.">
                  <textarea nz-input name="desc" rows="4" [(ngModel)]="f.description" maxlength="1000"></textarea>
                </nz-form-control>
              </nz-form-item>
              <div nz-row [nzGutter]="16">
                <div nz-col [nzSpan]="14">
                  <nz-form-item>
                    <nz-form-label>Harga (Rp)</nz-form-label>
                    <nz-form-control>
                      <nz-input-number name="price" [(ngModel)]="f.price" [nzMin]="0" [nzStep]="1000" [nzFormatter]="fmt" [nzParser]="parse"
                        nzPlaceHolder="mis. 150.000" class="w-full" />
                    </nz-form-control>
                  </nz-form-item>
                </div>
                <div nz-col [nzSpan]="10">
                  <nz-form-item>
                    <nz-form-label>Tampilkan harga</nz-form-label>
                    <nz-switch name="pd" [(ngModel)]="f.show_price" nzCheckedChildren="Ya" nzUnCheckedChildren="Tidak" />
                  </nz-form-item>
                </div>
              </div>
              <nz-form-item class="mb0">
                <nz-switch name="sup" [(ngModel)]="f.superior" /> <span class="ml-sm">Produk unggulan (tampil di beranda)</span>
              </nz-form-item>
            </div>
            <div nz-col [nzXs]="24" [nzMd]="9">
              <nz-form-item>
                <nz-form-label [nzRequired]="!f.id">Foto produk</nz-form-label>
                <div class="photo" (click)="file.click()" (keyup.enter)="file.click()" tabindex="0" role="button" aria-label="Pilih foto produk">
                  @if (previewUrl() || f.image) {
                    <img [src]="previewUrl() || f.image" alt="Foto produk" />
                  } @else {
                    <nz-icon nzType="camera" class="cam" />
                    <span>Pilih foto</span>
                  }
                </div>
                <input #file type="file" accept="image/*" hidden (change)="pick($event)" />
                <div class="text-grey hint">Foto persegi paling bagus. Otomatis dikecilkan ke 900 px dan diubah ke WebP.</div>
              </nz-form-item>
            </div>
          </div>
        </form>
      </ng-container>
    </nz-modal>
  `,
  styles: `
    .cats { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
    .toolbar { display: flex; gap: 12px; margin-bottom: 16px; align-items: center; flex-wrap: wrap; }
    .search { max-width: 320px; flex: 1 1 240px; }
    .photo { aspect-ratio: 1; border: 1px dashed #d9d9d9; border-radius: 8px; display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 6px; cursor: pointer; overflow: hidden; background: #fafafa; color: rgba(0, 0, 0, 0.45); }
    .photo:hover, .photo:focus { border-color: #d81324; outline: none; }
    .photo img { width: 100%; height: 100%; object-fit: contain; background: #fff; }
    .cam { font-size: 28px; }
    .pname { font-weight: 500; }
    .desc { font-size: 12px; display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; }
    .hint { font-size: 12px; margin-top: 8px; }
    .w-full { width: 100%; }
    .mb0 { margin-bottom: 0; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...SHARED_IMPORTS],
})
export class ProdukPage {
  private api = inject(AdminApi);
  private msg = inject(NzMessageService);
  st = viewChild.required<STComponent>('st');
  url = `${ADMIN_BASE}/v2/products`;
  req: STReq = { reName: { pi: 'page', ps: 'size' } };
  q = '';
  cat = '';
  onlySuperior = false;
  categories = signal<CategoryV2[]>([]);
  totalAll = signal(0);
  formOpen = signal(false);
  busy = signal(false);
  previewUrl = signal('');
  f: ProductForm = this.blank();
  private image: File | null = null;
  fmt = (v: number) => (v == null || (v as unknown) === '' ? '' : Number(v).toLocaleString('id-ID'));
  parse = (v: string) => Number(String(v).replace(/\D/g, '')) || 0;

  columns: STColumn<ProductV2>[] = [
    { title: 'Foto', index: 'image', type: 'img', width: 80, safeType: 'safeHtml' },
    { title: 'Nama', index: 'name', render: 'nameTpl' },
    { title: 'Kategori', index: 'category', width: 160 },
    {
      title: 'Harga',
      index: 'price',
      width: 170,
      format: (i) => (i.price ? `Rp ${Number(i.price).toLocaleString('id-ID')}` : '-') + (i.show_price ? '' : ' · disembunyikan'),
    },
    {
      title: '',
      width: 170,
      buttons: [
        { text: 'Ubah', icon: 'edit', click: (i) => this.openForm(i) },
        {
          text: 'Arsipkan',
          icon: 'delete',
          className: 'text-error',
          pop: { title: 'Arsipkan produk ini? Hilang dari website, data tetap disimpan.', okText: 'Arsipkan', cancelText: 'Batal', okType: 'danger' },
          click: (i) => this.remove(i),
        },
      ],
    },
  ];

  constructor() {
    void this.loadCategories();
  }

  async loadCategories(): Promise<void> {
    const c = await this.api.categoriesV2();
    this.categories.set(c);
    this.totalAll.set(c.reduce((a, x) => a + x.total, 0));
  }

  private blank(): ProductForm {
    return { category_id: this.cat || '', name: '', description: '', price: null, show_price: true, superior: false };
  }

  setCat(id: string): void {
    this.cat = id;
    this.search();
  }

  search(): void {
    this.st().load(1, { q: this.q.trim(), category: this.cat, superior: this.onlySuperior ? '1' : '' });
  }

  openForm(p?: ProductV2): void {
    this.image = null;
    this.previewUrl.set('');
    this.f = p
      ? { id: p.id, category_id: p.category_id ?? '', name: p.name, description: p.description ?? '', price: p.price || null, show_price: p.show_price, superior: p.superior, image: p.image }
      : this.blank();
    this.formOpen.set(true);
  }

  pick(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) return void this.msg.warning('Maksimal 15 MB');
    this.image = file;
    this.previewUrl.set(URL.createObjectURL(file));
  }

  async submit(): Promise<void> {
    const f = this.f;
    if (!f.name.trim() || !f.category_id) return void this.msg.warning('Nama dan kategori wajib diisi');
    if (!f.id && !this.image) return void this.msg.warning('Pilih foto produk');
    this.busy.set(true);
    try {
      await this.api.saveProduct(
        { id: f.id, category_id: f.category_id, name: f.name.trim(), description: f.description, price: f.price ?? 0, show_price: f.show_price, superior: f.superior },
        this.image,
      );
      this.msg.success('Produk disimpan');
      this.formOpen.set(false);
      this.st().reload();
      void this.loadCategories();
    } catch {
      /* pesan dari interceptor */
    } finally {
      this.busy.set(false);
    }
  }

  async remove(p: ProductV2): Promise<void> {
    try {
      await this.api.deleteProductV2(p.id);
      this.msg.success('Produk diarsipkan');
      this.st().reload();
      void this.loadCategories();
    } catch {
      /* pesan dari interceptor */
    }
  }
}
