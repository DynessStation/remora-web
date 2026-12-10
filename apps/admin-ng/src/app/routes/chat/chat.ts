import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminApi, ChatMessage, ChatThread, PartnerBadgeService } from '@core';
import { SHARED_IMPORTS } from '@shared';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSegmentedModule } from 'ng-zorro-antd/segmented';

/** Chat dengan pengunjung website. Daftar & pesan diperbarui otomatis (polling). */
@Component({
  selector: 'app-chat',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...SHARED_IMPORTS, FormsModule, DatePipe, NzSegmentedModule],
  template: `
    <page-header [title]="'Chat pengunjung'" [content]="phContent">
      <ng-template #phContent>Balas pertanyaan pengunjung website langsung dari sini. Pesan baru muncul otomatis.</ng-template>
    </page-header>
    <div class="chat-wrap" [class.has-open]="!!current()">
      <nz-card class="chat-list" [nzBodyStyle]="{ padding: '0' }">
        <div class="p-sm">
          <nz-segmented [nzOptions]="filters" [ngModel]="filter()" (ngModelChange)="setFilter($event)" nzBlock />
        </div>
        @if (!threads().length) {
          <nz-empty class="py-lg" [nzNotFoundContent]="filter() === 'aktif' ? 'Belum ada chat masuk' : 'Belum ada chat diarsipkan'" />
        }
        @for (t of threads(); track t._id) {
          <div class="thread" [class.on]="current()?._id === t._id" (click)="open(t)">
            <nz-avatar [nzText]="t.name.charAt(0).toUpperCase()" nzSize="small" />
            <div class="thread-body">
              <div class="d-flex">
                <b class="text-truncate flex-1">{{ t.name }}</b>
                <small class="text-grey ml-sm">{{ t.last_at | date: 'd MMM HH:mm' }}</small>
              </div>
              <div class="d-flex">
                <span class="text-truncate flex-1 text-grey">{{ t.last_from === 'admin' ? 'Anda: ' : '' }}{{ t.last }}</span>
                @if (t.unread) {
                  <nz-badge [nzCount]="t.unread" />
                }
              </div>
            </div>
          </div>
        }
      </nz-card>

      <nz-card class="chat-main" [nzBodyStyle]="{ padding: '0', height: '100%', display: 'flex', flexDirection: 'column' }">
        @if (current(); as t) {
          <div class="chat-head">
            <button nz-button nzType="text" class="back" (click)="current.set(null)"><i nz-icon nzType="arrow-left"></i></button>
            <div class="flex-1" style="min-width: 0">
              <b>{{ t.name }}</b>
              <div class="text-grey text-truncate" style="font-size: 12px">
                @if (t.contact) {
                  {{ t.contact }} ·
                }
                mulai {{ t.created_at | date: 'd MMM y HH:mm' }}
                @if (t.page) {
                  · dari {{ t.page }}
                }
              </div>
            </div>
            @if (waLink(t); as wa) {
              <a nz-button nzSize="small" [href]="wa" target="_blank" rel="noopener" class="mr-sm"><i nz-icon nzType="whats-app"></i> WA</a>
            }
            <button nz-button nzSize="small" (click)="archive(t)">{{ t.archived ? 'Aktifkan' : 'Arsipkan' }}</button>
          </div>
          <div class="msgs" #box>
            @for (m of messages(); track m.id) {
              <div class="msg" [class.me]="m.from === 'admin'">
                <div class="bubble">{{ m.body }}</div>
                <small>{{ m.from === 'admin' ? (m.admin || 'Admin') + ' · ' : '' }}{{ m.at | date: 'd MMM HH:mm' }}</small>
              </div>
            }
          </div>
          <form class="composer" (ngSubmit)="send()">
            <textarea nz-input [(ngModel)]="draft" name="draft" rows="2" maxlength="2000" placeholder="Tulis balasan… (Enter kirim, Shift+Enter baris baru)" (keydown.enter)="enter($any($event))"></textarea>
            <button nz-button nzType="primary" [nzLoading]="sending()" [disabled]="!draft.trim()">Kirim</button>
          </form>
        } @else {
          <nz-empty class="m-auto" nzNotFoundContent="Pilih percakapan di sebelah kiri" />
        }
      </nz-card>
    </div>
  `,
  styles: `
    .chat-wrap { display: grid; grid-template-columns: 320px 1fr; gap: 16px; height: calc(100vh - 210px); min-height: 420px; }
    .chat-list { overflow-y: auto; }
    .chat-main { overflow: hidden; }
    .thread { display: flex; gap: 10px; padding: 10px 14px; cursor: pointer; border-top: 1px solid #f0f0f0; align-items: center; }
    .thread:hover { background: #fafafa; }
    .thread.on { background: #fff1f0; }
    .thread-body { flex: 1; min-width: 0; }
    .flex-1 { flex: 1; min-width: 0; }
    .chat-head { display: flex; align-items: center; gap: 8px; padding: 10px 14px; border-bottom: 1px solid #f0f0f0; }
    .back { display: none; }
    .msgs { flex: 1; overflow-y: auto; padding: 16px; background: #f7f8fa; display: flex; flex-direction: column; gap: 10px; }
    .msg { max-width: 75%; align-self: flex-start; }
    .msg.me { align-self: flex-end; text-align: right; }
    .bubble { display: inline-block; padding: 8px 12px; border-radius: 12px; background: #fff; white-space: pre-wrap; word-break: break-word; text-align: left; box-shadow: 0 1px 2px rgba(0,0,0,.06); }
    .msg.me .bubble { background: #d81324; color: #fff; }
    .msg small { display: block; color: #999; font-size: 11px; margin-top: 2px; }
    .composer { display: flex; gap: 8px; padding: 10px; border-top: 1px solid #f0f0f0; align-items: flex-end; }
    @media (max-width: 767px) {
      .chat-wrap { grid-template-columns: 1fr; height: calc(100vh - 170px); }
      .chat-wrap.has-open .chat-list { display: none; }
      .chat-wrap:not(.has-open) .chat-main { display: none; }
      .back { display: inline-block; }
    }
  `,
})
export class ChatPage {
  private api = inject(AdminApi);
  private msg = inject(NzMessageService);
  private badge = inject(PartnerBadgeService);
  private box = viewChild<ElementRef<HTMLDivElement>>('box');

  filters = [
    { label: 'Aktif', value: 'aktif' },
    { label: 'Arsip', value: 'arsip' },
  ];
  filter = signal<'aktif' | 'arsip'>('aktif');
  threads = signal<ChatThread[]>([]);
  current = signal<ChatThread | null>(null);
  messages = signal<ChatMessage[]>([]);
  sending = signal(false);
  draft = '';
  private lastId = computed(() => this.messages().at(-1)?.id ?? 0);

  constructor() {
    void this.loadThreads();
    const t = setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      void this.loadThreads();
      if (this.current()) void this.poll();
    }, 5000);
    inject(DestroyRef).onDestroy(() => clearInterval(t));
  }

  setFilter(f: 'aktif' | 'arsip'): void {
    this.filter.set(f);
    this.current.set(null);
    void this.loadThreads();
  }

  async loadThreads(): Promise<void> {
    try {
      const list = await this.api.chats(this.filter());
      this.threads.set(list);
      const cur = this.current();
      if (cur) {
        const fresh = list.find((x) => x._id === cur._id);
        if (fresh) this.current.set({ ...fresh, unread: 0 });
      }
    } catch {
      /* dicoba lagi */
    }
  }

  async open(t: ChatThread): Promise<void> {
    this.current.set(t);
    this.messages.set([]);
    this.messages.set(await this.api.chatMessages(t._id));
    this.threads.update((l) => l.map((x) => (x._id === t._id ? { ...x, unread: 0 } : x)));
    this.scroll();
    void this.badge.checkChat().then(() => this.badge.updateTitle());
  }

  private async poll(): Promise<void> {
    const cur = this.current();
    if (!cur) return;
    try {
      const more = await this.api.chatMessages(cur._id, this.lastId());
      if (more.length && this.current()?._id === cur._id) {
        this.messages.update((m) => [...m, ...more.filter((x) => !m.some((y) => y.id === x.id))]);
        this.scroll();
        void this.badge.checkChat().then(() => this.badge.updateTitle());
      }
    } catch {
      /* dicoba lagi */
    }
  }

  enter(e: KeyboardEvent): void {
    if (e.shiftKey) return;
    e.preventDefault();
    void this.send();
  }

  async send(): Promise<void> {
    const cur = this.current();
    const body = this.draft.trim();
    if (!cur || !body || this.sending()) return;
    this.sending.set(true);
    try {
      const r = await this.api.chatReply(cur._id, body);
      if (r.status !== 99) {
        this.msg.error(r.pesan || 'Gagal mengirim');
        return;
      }
      this.draft = '';
      await this.poll();
      void this.loadThreads();
    } finally {
      this.sending.set(false);
    }
  }

  async archive(t: ChatThread): Promise<void> {
    await this.api.chatMark(t._id, t.archived ? 'unarchive' : 'archive');
    this.msg.success(t.archived ? 'Chat diaktifkan lagi' : 'Chat diarsipkan');
    this.current.set(null);
    void this.loadThreads();
  }

  waLink(t: ChatThread): string | null {
    const digits = (t.contact || '').replace(/\D/g, '');
    if (digits.length < 9 || /@/.test(t.contact || '')) return null;
    return `https://wa.me/${digits.replace(/^0/, '62')}`;
  }

  private scroll(): void {
    setTimeout(() => {
      const el = this.box()?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    });
  }
}
