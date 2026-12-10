import { CdkDrag, CdkDragDrop, CdkDragPlaceholder, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AdminApi, GaleryV2, errMsg } from '@core';
import { SHARED_IMPORTS } from '@shared';
import { NzMessageService } from 'ng-zorro-antd/message';

@Component({
  selector: 'app-galeri',
  template: `
    <page-header [content]="phContent" [title]="'Galeri'" [action]="action">
      <ng-template #phContent>
        Foto dan video di halaman Galeri website, tampil sesuai urutan di sini. Geser kartu untuk mengubah urutan.
      </ng-template>
      <ng-template #action>
        <button nz-button nzType="primary" (click)="file.click()" [nzLoading]="uploading()" [disabled]="left() <= 0">
          <nz-icon nzType="cloud-upload" /> {{ uploading() ? 'Mengunggah…' : 'Unggah foto/video' }}
        </button>
      </ng-template>
    </page-header>
    <input #file type="file" multiple accept="image/*,video/mp4,video/quicktime,video/webm" hidden (change)="upload($event)" />

    <nz-card>
      <div class="toolbar">
        <nz-segmented [nzOptions]="filters" [ngModel]="filter()" (ngModelChange)="filter.set($event)" />
        <div class="quota">
          <span>{{ items().length }} / {{ max() }} item</span>
          <nz-progress [nzPercent]="(items().length / max()) * 100" [nzShowInfo]="false" nzSize="small"
            [nzStatus]="left() <= 5 ? 'exception' : 'normal'" />
        </div>
        @if (dirty()) {
          <button nz-button nzType="primary" [nzLoading]="saving()" (click)="saveOrder()"><nz-icon nzType="save" /> Simpan urutan</button>
          <button nz-button (click)="load()">Batal</button>
        }
      </div>
      @if (left() <= 0) {
        <nz-alert nzType="warning" nzShowIcon class="mb-md" nzMessage="Galeri sudah penuh (maksimal 70 item). Hapus item lama dulu sebelum mengunggah." />
      }
      <div class="drop" [class.over]="over()" (dragover)="onDragOver($event)" (dragleave)="over.set(false)" (drop)="dropFiles($event)">
        @if (loading()) {
          <nz-skeleton [nzActive]="true" />
        } @else if (!shown().length) {
          <nz-empty nzNotFoundContent="Belum ada item. Tarik file ke sini atau klik Unggah." />
        } @else {
          <div class="grid" cdkDropList cdkDropListOrientation="mixed" [cdkDropListDisabled]="filter() !== 'Semua'" (cdkDropListDropped)="reorder($event)">
            @for (g of shown(); track g.id; let i = $index) {
              <div class="tile" cdkDrag [cdkDragData]="g">
                <div class="tile-ph" *cdkDragPlaceholder></div>
                <div class="media">
                  @if (g.processing) {
                    <div class="processing"><nz-spin nzSimple /> <span>Video sedang diproses…</span></div>
                  } @else if (g.type === 'video') {
                    <img [src]="g.poster || ''" alt="" loading="lazy" />
                    <a class="play" [href]="g.url" target="_blank" rel="noopener" aria-label="Putar video"><nz-icon nzType="play-circle" nzTheme="fill" /></a>
                  } @else {
                    <img [src]="g.url" alt="" loading="lazy" />
                  }
                  <span class="no">{{ i + 1 }}</span>
                  @if (g.type === 'video') { <nz-tag class="kind" nzColor="blue">Video</nz-tag> }
                </div>
                <div class="meta">
                  <nz-icon nzType="holder" class="handle" cdkDragHandle />
                  <span class="text-grey">{{ size(g.size) }}{{ g.width ? ' · ' + g.width + '×' + g.height : '' }}</span>
                  <a nz-popconfirm nzPopconfirmTitle="Hapus dari galeri?" nzOkText="Hapus" nzCancelText="Batal" nzOkDanger (nzOnConfirm)="remove(g)" class="text-error">
                    <nz-icon nzType="delete" />
                  </a>
                </div>
              </div>
            }
          </div>
        }
        <p class="text-grey hint">Tarik file ke sini untuk mengunggah. Foto otomatis jadi WebP (maks 1920 px), video jadi MP4 ringan + gambar sampul.</p>
      </div>
    </nz-card>
  `,
  styles: `
    .toolbar { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; margin-bottom: 16px; }
    .quota { display: flex; align-items: center; gap: 8px; min-width: 220px; }
    .quota nz-progress { flex: 1; }
    .drop { border: 2px dashed transparent; border-radius: 8px; padding: 4px; transition: border-color 0.2s; }
    .drop.over { border-color: #d81324; background: #fff5f5; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 12px; }
    .tile { border: 1px solid #f0f0f0; border-radius: 8px; overflow: hidden; background: #fff; }
    .tile-ph { border: 2px dashed #d81324; border-radius: 8px; min-height: 180px; background: #fff5f5; }
    .media { position: relative; aspect-ratio: 4 / 3; background: #f5f5f5; }
    .media img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .play { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: 40px; color: rgba(255, 255, 255, 0.9); }
    .processing { height: 100%; display: flex; flex-direction: column; gap: 8px; align-items: center; justify-content: center; color: #888; font-size: 12px; }
    .no { position: absolute; top: 6px; left: 6px; background: rgba(0, 0, 0, 0.6); color: #fff; font-size: 11px; border-radius: 10px; padding: 0 7px; }
    .kind { position: absolute; top: 6px; right: 0; }
    .meta { display: flex; align-items: center; gap: 8px; padding: 6px 10px; font-size: 12px; }
    .meta span { flex: 1; }
    .handle { cursor: grab; color: #999; }
    .hint { font-size: 12px; margin: 12px 0 0; }
    .cdk-drag-preview { box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2); border-radius: 8px; overflow: hidden; }
    .cdk-drag-animating, .grid.cdk-drop-list-dragging .tile:not(.cdk-drag-placeholder) { transition: transform 200ms ease; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...SHARED_IMPORTS, CdkDropList, CdkDrag, CdkDragPlaceholder],
})
export class GaleriPage {
  private api = inject(AdminApi);
  private msg = inject(NzMessageService);
  items = signal<GaleryV2[]>([]);
  max = signal(70);
  loading = signal(true);
  uploading = signal(false);
  saving = signal(false);
  dirty = signal(false);
  over = signal(false);
  filters = ['Semua', 'Foto', 'Video'];
  filter = signal('Semua');
  left = computed(() => this.max() - this.items().length);
  shown = computed(() => {
    const f = this.filter();
    return f === 'Semua' ? this.items() : this.items().filter((g) => (f === 'Video' ? g.type === 'video' : g.type === 'foto'));
  });
  private poll?: ReturnType<typeof setTimeout>;

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    this.loading.set(!this.items().length);
    try {
      const r = await this.api.galeryV2();
      this.items.set(r.data);
      this.max.set(r.max);
      this.dirty.set(false);
      clearTimeout(this.poll);
      if (r.data.some((g) => g.processing)) this.poll = setTimeout(() => void this.load(), 5000);
    } finally {
      this.loading.set(false);
    }
  }

  size(b: number): string {
    if (!b) return '';
    return b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`;
  }

  reorder(e: CdkDragDrop<GaleryV2[]>): void {
    if (e.previousIndex === e.currentIndex) return;
    const list = [...this.items()];
    moveItemInArray(list, e.previousIndex, e.currentIndex);
    this.items.set(list);
    this.dirty.set(true);
  }

  async saveOrder(): Promise<void> {
    this.saving.set(true);
    try {
      await this.api.reorderGalery(this.items().map((g) => g.id));
      this.msg.success('Urutan galeri disimpan');
      this.dirty.set(false);
    } catch {
      /* pesan dari interceptor */
    } finally {
      this.saving.set(false);
    }
  }

  onDragOver(e: DragEvent): void {
    if (!e.dataTransfer?.types.includes('Files')) return;
    e.preventDefault();
    this.over.set(true);
  }

  dropFiles(e: DragEvent): void {
    if (!e.dataTransfer?.files.length) return;
    e.preventDefault();
    this.over.set(false);
    void this.send(Array.from(e.dataTransfer.files));
  }

  upload(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    void this.send(files);
  }

  private async send(files: File[]): Promise<void> {
    files = files.filter((f) => /^(image|video)\//.test(f.type) || /\.(heic|heif)$/i.test(f.name));
    if (!files.length) return;
    if (files.length > 10) return void this.msg.warning('Maksimal 10 file sekali unggah');
    if (files.length > this.left()) return void this.msg.warning(`Sisa tempat galeri ${this.left()} item. Hapus item lama dulu.`);
    const big = files.find((f) => f.size > (f.type.startsWith('video') ? 100 : 20) * 1024 * 1024);
    if (big) return void this.msg.warning(`${big.name} terlalu besar (foto maks 20 MB, video maks 100 MB)`);
    if (this.dirty()) await this.saveOrder();
    this.uploading.set(true);
    try {
      await this.api.uploadGalery(files);
      this.msg.success(`${files.length} file ditambahkan`);
      await this.load();
    } catch (e) {
      this.msg.error(errMsg(e));
    } finally {
      this.uploading.set(false);
    }
  }

  async remove(g: GaleryV2): Promise<void> {
    try {
      await this.api.deleteGaleryV2(g.id);
      this.msg.success('Dihapus dari galeri');
      await this.load();
    } catch {
      /* pesan dari interceptor */
    }
  }
}
