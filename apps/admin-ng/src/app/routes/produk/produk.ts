import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { ADMIN_BASE, AdminApi, Category, Product } from '@core';
import { STColumn, STComponent } from '@delon/abc/st';
import { SHARED_IMPORTS } from '@shared';
import { NzMessageService } from 'ng-zorro-antd/message';

interface ProductForm {
  idproduct?: string;
  idcategoryproduct: string;
  name: string;
  description: string;
  price: string;
  is_pricedisplayed: boolean;
  is_superior: boolean;
  image?: string;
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
      <div class="toolbar">
        <nz-input-wrapper class="search">
          <nz-icon nzInputPrefix nzType="search" />
          <input nz-input placeholder="Cari nama produk" [(ngModel)]="q" (keyup.enter)="search()" aria-label="Cari produk" />
        </nz-input-wrapper>
        <button nz-button (click)="search()">Cari</button>
      </div>
      <st #st [data]="url" [columns]="columns" [req]="{ params: params }" size="middle">
        <ng-template st-row="nameTpl" let-i>
          <span class="pname">{{ i.name }}</span>
          @if (+i.is_superior) {
            <nz-tag nzColor="red" class="ml-sm"><nz-icon nzType="star" nzTheme="fill" /> Unggulan</nz-tag>
          }
        </ng-template>
      </st>
    </nz-card>

    <nz-modal [nzVisible]="formOpen()" [nzTitle]="f.idproduct ? 'Ubah produk' : 'Tambah produk'" nzOkText="Simpan" nzCancelText="Batal" [nzWidth]="720"
      [nzOkLoading]="busy()" [nzMaskClosable]="false" (nzOnOk)="submit()" (nzOnCancel)="formOpen.set(false)">
      <ng-container *nzModalContent>
        <form nz-form nzLayout="vertical">
          <div nz-row [nzGutter]="16">
            <div nz-col [nzXs]="24" [nzMd]="15">
              <nz-form-item>
                <nz-form-label nzRequired>Nama produk</nz-form-label>
                <nz-form-control><input nz-input name="name" [(ngModel)]="f.name" maxlength="200" /></nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label nzRequired>Kategori</nz-form-label>
                <nz-form-control>
                  <nz-select name="cat" [(ngModel)]="f.idcategoryproduct" nzPlaceHolder="Pilih kategori">
                    @for (c of categories(); track c.id) {
                      <nz-option [nzValue]="c.id" [nzLabel]="c.name" />
                    }
                  </nz-select>
                </nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label>Deskripsi</nz-form-label>
                <nz-form-control><textarea nz-input name="desc" rows="5" [(ngModel)]="f.description"></textarea></nz-form-control>
              </nz-form-item>
              <div nz-row [nzGutter]="16">
                <div nz-col [nzSpan]="12">
                  <nz-form-item>
                    <nz-form-label>Harga</nz-form-label>
                    <nz-form-control><input nz-input name="price" [(ngModel)]="f.price" placeholder="cth. 150000" /></nz-form-control>
                  </nz-form-item>
                </div>
                <div nz-col [nzSpan]="12">
                  <nz-form-item>
                    <nz-form-label>Tampilkan harga</nz-form-label>
                    <nz-switch name="pd" [(ngModel)]="f.is_pricedisplayed" />
                  </nz-form-item>
                </div>
              </div>
              <label nz-checkbox name="sup" [(ngModel)]="f.is_superior">Produk unggulan (tampil di beranda)</label>
            </div>
            <div nz-col [nzXs]="24" [nzMd]="9">
              <nz-form-item>
                <nz-form-label [nzRequired]="!f.idproduct">Foto produk</nz-form-label>
                <div class="photo" (click)="file.click()" (keyup.enter)="file.click()" tabindex="0" role="button" aria-label="Pilih foto produk">
                  @if (previewUrl() || f.image) {
                    <img [src]="previewUrl() || f.image" alt="Foto produk" />
                  } @else {
                    <nz-icon nzType="camera" class="cam" />
                    <span>Pilih foto</span>
                  }
                </div>
                <input #file type="file" accept="image/jpeg,image/png,image/webp" hidden (change)="pick($event)" />
                <div class="text-grey text-sm mt-sm">JPG/PNG/WEBP, maks. 5 MB. Rasio persegi paling bagus.</div>
              </nz-form-item>
            </div>
          </div>
        </form>
      </ng-container>
    </nz-modal>
  `,
  styles: `
    .toolbar { display: flex; gap: 8px; margin-bottom: 16px; }
    .search { max-width: 320px; }
    .photo { aspect-ratio: 1; border: 1px dashed #d9d9d9; border-radius: 8px; display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 6px; cursor: pointer; overflow: hidden; background: #fafafa; color: rgba(0, 0, 0, 0.45); }
    .photo:hover, .photo:focus { border-color: #d81324; outline: none; }
    .photo img { width: 100%; height: 100%; object-fit: contain; background: #fff; }
    .cam { font-size: 28px; }
    .pname { font-weight: 500; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...SHARED_IMPORTS],
})
export class ProdukPage {
  private api = inject(AdminApi);
  private msg = inject(NzMessageService);
  st = viewChild.required<STComponent>('st');
  url = `${ADMIN_BASE}/getproduct`;
  params: Record<string, string> = {};
  q = '';
  categories = signal<Category[]>([]);
  formOpen = signal(false);
  busy = signal(false);
  previewUrl = signal('');
  f: ProductForm = this.blank();
  private image: File | null = null;

  columns: STColumn<Product>[] = [
    { title: 'Foto', index: 'image', type: 'img', width: 80, safeType: 'safeHtml' },
    { title: 'Nama', index: 'name', render: 'nameTpl' },
    { title: 'Kategori', index: 'categoryproduct', width: 160 },
    {
      title: 'Harga',
      index: 'price',
      width: 170,
      format: (i) => (i.price ? `Rp ${Number(i.price).toLocaleString('id-ID')}` : '-') + (+i.is_pricedisplayed ? '' : ' · tidak tampil'),
    },
    {
      title: '',
      width: 160,
      buttons: [
        { text: 'Ubah', icon: 'edit', click: (i) => this.openForm(i) },
        {
          text: 'Hapus',
          icon: 'delete',
          className: 'text-error',
          pop: { title: 'Hapus produk ini?', okText: 'Hapus', cancelText: 'Batal', okType: 'danger' },
          click: (i) => this.remove(i),
        },
      ],
    },
  ];

  constructor() {
    this.api.categories().then((c) => this.categories.set(c));
  }

  private blank(): ProductForm {
    return { idcategoryproduct: '', name: '', description: '', price: '', is_pricedisplayed: true, is_superior: false };
  }

  search(): void {
    this.params = this.q.trim() ? { cari: this.q.trim() } : {};
    this.st().load(1, this.params);
  }

  async openForm(p?: Product): Promise<void> {
    this.image = null;
    this.previewUrl.set('');
    this.f = this.blank();
    if (p) {
      const d = await this.api.product(p.idproduct);
      const row = Array.isArray(d) ? d[0] : d;
      this.f = {
        idproduct: row.idproduct,
        idcategoryproduct: row.idcategoryproduct,
        name: row.name,
        description: row.description ?? '',
        price: row.price == null ? '' : String(row.price),
        is_pricedisplayed: !!+row.is_pricedisplayed,
        is_superior: !!+row.is_superior,
        image: row.image,
      };
    }
    this.formOpen.set(true);
  }

  pick(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      this.msg.warning('Maksimal 5 MB');
      return;
    }
    this.image = file;
    this.previewUrl.set(URL.createObjectURL(file));
  }

  async submit(): Promise<boolean> {
    const f = this.f;
    if (!f.name.trim() || !f.idcategoryproduct) {
      this.msg.warning('Nama dan kategori wajib diisi');
      return false;
    }
    if (!f.idproduct && !this.image) {
      this.msg.warning('Pilih foto produk');
      return false;
    }
    const body = {
      idcategoryproduct: f.idcategoryproduct,
      name: f.name.trim(),
      description: f.description,
      price: f.price.replace(/\D/g, '') || '0',
      is_pricedisplayed: f.is_pricedisplayed ? 1 : 0,
      is_superior: f.is_superior ? 1 : 0,
    };
    this.busy.set(true);
    try {
      if (f.idproduct) await this.api.updateProduct({ ...body, idproduct: f.idproduct }, this.image);
      else await this.api.addProduct(body, this.image!);
      this.msg.success('Produk disimpan');
      this.formOpen.set(false);
      this.st().reload();
      return true;
    } catch {
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  async remove(p: Product): Promise<void> {
    try {
      await this.api.deleteProduct(p.idproduct);
      this.msg.success('Produk dihapus');
      this.st().reload();
    } catch {
      /* pesan dari interceptor */
    }
  }
}
