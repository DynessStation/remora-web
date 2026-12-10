import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AdminApi, GaleryItem, errMsg } from '@core';
import { SHARED_IMPORTS } from '@shared';
import { NzMessageService } from 'ng-zorro-antd/message';

const VIDEO = /^(mp4|mov|webm)$/i;

@Component({
  selector: 'app-galeri',
  template: `
    <page-header [content]="phContent" [title]="'Galeri'" [action]="action">
      <ng-template #phContent>Foto dan video di halaman Galeri website. Yang terbaru tampil paling depan.</ng-template>
      <ng-template #action>
        <button nz-button nzType="primary" (click)="file.click()" [nzLoading]="uploading() > 0">
          <nz-icon nzType="cloud-upload" /> {{ uploading() ? 'Mengunggah ' + uploading() + ' file…' : 'Unggah foto/video' }}
        </button>
      </ng-template>
    </page-header>
    <input #file type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/quicktime,video/webm" hidden (change)="upload($event)" />

    <nz-card>
      <div class="toolbar">
        <nz-segmented [nzOptions]="filters" [ngModel]="filter()" (ngModelChange)="filter.set($event)" />
        <span class="text-grey">{{ shown().length }} item</span>
      </div>
      <div class="drop" [class.over]="over()" (dragover)="$event.preventDefault(); over.set(true)" (dragleave)="over.set(false)" (drop)="dropFiles($event)">
        @if (loading()) {
          <nz-skeleton [nzActive]="true" />
        } @else {
          <div class="grid">
            @for (g of shown(); track g.id) {
              <div class="tile">
                @if (isVideo(g)) {
                  <video [src]="g.url" preload="metadata" muted controls></video>
                  <nz-tag class="kind">Video</nz-tag>
                } @else {
                  <img nz-image [nzSrc]="g.url" [alt]="g.filename" loading="lazy" />
                }
                <div class="meta">
                  <span class="text-sm text-grey">{{ size(g.size) }}</span>
                  <button nz-button nzType="text" nzDanger nzSize="small" nz-popconfirm nzPopconfirmTitle="Hapus file ini dari galeri?" nzOkText="Hapus" nzCancelText="Batal" (nzOnConfirm)="remove(g)" aria-label="Hapus">
                    <nz-icon nzType="delete" />
                  </button>
                </div>
              </div>
            } @empty {
              <nz-empty nzNotFoundContent="Belum ada foto/video" class="full" />
            }
          </div>
          <div class="hint text-grey">Tarik & lepas file ke sini untuk mengunggah. Foto maks. 10 MB, video maks. 50 MB.</div>
        }
      </div>
    </nz-card>
  `,
  styles: `
    .toolbar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
    .drop { border: 2px dashed transparent; border-radius: 10px; padding: 4px; transition: border-color 0.2s; }
    .drop.over { border-color: #d81324; background: #fff1f0; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 12px; }
    .tile { position: relative; border: 1px solid #f0f0f0; border-radius: 8px; overflow: hidden; background: #fafafa; }
    .tile img, .tile video { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; background: #000; }
    .kind { position: absolute; top: 8px; left: 8px; }
    .meta { display: flex; align-items: center; justify-content: space-between; padding: 4px 4px 4px 10px; background: #fff; }
    .hint { text-align: center; margin-top: 16px; }
    .full { grid-column: 1 / -1; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...SHARED_IMPORTS],
})
export class GaleriPage {
  private api = inject(AdminApi);
  private msg = inject(NzMessageService);
  items = signal<GaleryItem[]>([]);
  loading = signal(true);
  uploading = signal(0);
  over = signal(false);
  filters = ['Semua', 'Foto', 'Video'];
  filter = signal('Semua');
  shown = computed(() => {
    const f = this.filter();
    return this.items().filter((g) => f === 'Semua' || (f === 'Video') === this.isVideo(g));
  });

  constructor() {
    void this.load();
  }

  isVideo(g: GaleryItem): boolean {
    return VIDEO.test(g.format);
  }

  size(b: number): string {
    return b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
  }

  async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.items.set(await this.api.galery());
    } finally {
      this.loading.set(false);
    }
  }

  upload(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    void this.send(files);
  }

  dropFiles(ev: DragEvent): void {
    ev.preventDefault();
    this.over.set(false);
    void this.send(Array.from(ev.dataTransfer?.files ?? []));
  }

  private async send(files: File[]): Promise<void> {
    const ok = files.filter((f) => {
      const video = f.type.startsWith('video/');
      const max = (video ? 50 : 10) * 1024 * 1024;
      if (!/^(image\/(jpeg|png|webp|gif)|video\/(mp4|quicktime|webm))$/.test(f.type)) {
        this.msg.warning(`${f.name}: jenis file tidak didukung`);
        return false;
      }
      if (f.size > max) {
        this.msg.warning(`${f.name}: lebih dari ${video ? 50 : 10} MB`);
        return false;
      }
      return true;
    });
    if (!ok.length) return;
    this.uploading.set(ok.length);
    let done = 0;
    for (const f of ok) {
      try {
        await this.api.addGalery(f);
        done++;
      } catch (e) {
        this.msg.error(`${f.name}: ${errMsg(e)}`);
      }
      this.uploading.update((n) => n - 1);
    }
    if (done) this.msg.success(`${done} file terunggah`);
    await this.load();
  }

  async remove(g: GaleryItem): Promise<void> {
    try {
      await this.api.deleteGalery(g.id);
      this.items.update((l) => l.filter((x) => x.id !== g.id));
      this.msg.success('File dihapus');
    } catch {
      /* pesan dari interceptor */
    }
  }
}
