import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { AdminApi, MailAddr, MailBrief, MailFolder, MailFull, PartnerBadgeService } from '@core';
import { SHARED_IMPORTS } from '@shared';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { NzUploadFile, NzUploadModule } from 'ng-zorro-antd/upload';

interface Compose {
  to: string;
  cc: string;
  bcc: string;
  subject: string;
  text: string;
  mode?: 'reply' | 'forward';
  ref?: { folder: string; uid: number };
  quote?: string;
}

/** Kotak surat info@remora.co.id (Hostinger Mail API). Hapus = pindah ke Sampah, tidak ada hapus permanen. */
@Component({
  selector: 'app-email',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...SHARED_IMPORTS, FormsModule, DatePipe, NzModalModule, NzPaginationModule, NzUploadModule],
  template: `
    <page-header [title]="'Email ' + address()" [content]="phContent" [action]="phAction">
      <ng-template #phContent>Baca dan balas email perusahaan langsung dari admin, tanpa perlu buka webmail.</ng-template>
      <ng-template #phAction>
        <button nz-button nzType="primary" (click)="compose()"><i nz-icon nzType="edit"></i> Tulis email</button>
      </ng-template>
    </page-header>
    <div class="mail" [class.reading]="!!open()">
      <nz-card class="folders" [nzBodyStyle]="{ padding: '8px 0' }">
        @for (f of folders(); track f.path) {
          <div class="folder" [class.on]="folder() === f.path" (click)="pick(f.path)">
            <i nz-icon [nzType]="icon(f.special)"></i>
            <span class="flex-1">{{ f.name }}</span>
            @if (f.unread) {
              <nz-badge [nzCount]="f.unread" />
            } @else {
              <small class="text-grey">{{ f.total }}</small>
            }
          </div>
        }
      </nz-card>

      <nz-card class="list" [nzBodyStyle]="{ padding: '0' }">
        <div class="p-sm d-flex" style="gap: 8px">
          <nz-input-wrapper class="flex-1">
            <i nz-icon nzInputPrefix nzType="search"></i>
            <input nz-input placeholder="Cari email…" [(ngModel)]="q" (keyup.enter)="search()" />
          </nz-input-wrapper>
          <button nz-button (click)="load()" nz-tooltip nzTooltipTitle="Muat ulang"><i nz-icon nzType="reload"></i></button>
        </div>
        <nz-spin [nzSpinning]="loading()">
          @if (!items().length && !loading()) {
            <nz-empty class="py-lg" nzNotFoundContent="Tidak ada email" />
          }
          @for (m of items(); track m.uid) {
            <div class="row-mail" [class.unseen]="m.unseen" [class.on]="open()?.uid === m.uid" (click)="read(m)">
              <div class="d-flex">
                <span class="flex-1 text-truncate who">{{ isSent() ? 'Ke: ' + names(m.to) : who(m.from) }}</span>
                <small class="text-grey">{{ m.date | date: dateFmt(m.date) }}</small>
              </div>
              <div class="d-flex" style="gap: 6px">
                <span class="flex-1 text-truncate subj">{{ m.subject }}</span>
                @if (m.attachments) {
                  <i nz-icon nzType="paper-clip" class="text-grey"></i>
                }
                @if (m.answered) {
                  <i nz-icon nzType="rollback" class="text-grey" nz-tooltip nzTooltipTitle="Sudah dibalas"></i>
                }
                @if (m.flagged) {
                  <i nz-icon nzType="star" nzTheme="fill" style="color: #faad14"></i>
                }
              </div>
            </div>
          }
        </nz-spin>
        @if (total() > size) {
          <div class="p-sm text-center">
            <nz-pagination nzSimple [nzPageIndex]="page()" [nzPageSize]="size" [nzTotal]="total()" (nzPageIndexChange)="go($event)" />
          </div>
        }
      </nz-card>

      <nz-card class="reader" [nzBodyStyle]="{ padding: '0', height: '100%', display: 'flex', flexDirection: 'column' }">
        @if (open(); as m) {
          <div class="r-head">
            <div class="d-flex" style="gap: 6px; flex-wrap: wrap">
              <button nz-button nzType="text" class="back" (click)="open.set(null)"><i nz-icon nzType="arrow-left"></i></button>
              <button nz-button nzSize="small" nzType="primary" (click)="reply(m, false)"><i nz-icon nzType="rollback"></i> Balas</button>
              <button nz-button nzSize="small" (click)="reply(m, true)">Balas semua</button>
              <button nz-button nzSize="small" (click)="forward(m)"><i nz-icon nzType="arrow-right"></i> Teruskan</button>
              <button nz-button nzSize="small" (click)="star(m)"><i nz-icon nzType="star" [nzTheme]="m.flagged ? 'fill' : 'outline'"></i></button>
              <button nz-button nzSize="small" (click)="unread(m)">Tandai belum dibaca</button>
              @if (!isTrash()) {
                <button nz-button nzSize="small" nzDanger (click)="trash(m)"><i nz-icon nzType="delete"></i> Sampah</button>
              } @else {
                <button nz-button nzSize="small" (click)="restore(m)">Kembalikan ke kotak masuk</button>
              }
            </div>
            <h3 class="mt-md mb-xs">{{ m.subject }}</h3>
            <div><b>{{ who(m.from) }}</b> <span class="text-grey">&lt;{{ m.from?.address }}&gt;</span></div>
            <div class="text-grey" style="font-size: 12px">
              Ke: {{ names(m.to) }}
              @if (m.cc.length) {
                · Cc: {{ names(m.cc) }}
              }
              · {{ m.date | date: 'd MMM y, HH:mm' }}
            </div>
            @if (attachments(m).length) {
              <div class="mt-sm d-flex" style="gap: 6px; flex-wrap: wrap">
                @for (a of attachments(m); track a.id) {
                  <button nz-button nzSize="small" (click)="download(m, a.id, a.name)"><i nz-icon nzType="paper-clip"></i> {{ a.name }} ({{ kb(a.size) }})</button>
                }
              </div>
            }
          </div>
          @if (m.html) {
            <iframe class="r-body" sandbox="allow-popups allow-popups-to-escape-sandbox" [attr.srcdoc]="frame()" title="Isi email"></iframe>
          } @else {
            <pre class="r-text">{{ m.text }}</pre>
          }
        } @else {
          <nz-empty class="m-auto" nzNotFoundContent="Pilih email untuk dibaca" />
        }
      </nz-card>
    </div>

    <nz-modal [nzVisible]="!!draft()" [nzTitle]="draftTitle()" nzWidth="720px" (nzOnCancel)="draft.set(null)" [nzFooter]="footer">
      <ng-container *nzModalContent>
        @if (draft(); as d) {
          <div class="compose">
            <label>Kepada</label>
            <input nz-input [(ngModel)]="d.to" placeholder="nama@contoh.com, pisahkan dengan koma" />
            @if (showCc()) {
              <label>Cc</label>
              <input nz-input [(ngModel)]="d.cc" />
              <label>Bcc</label>
              <input nz-input [(ngModel)]="d.bcc" />
            } @else {
              <span></span><a (click)="showCc.set(true)">+ Cc / Bcc</a>
            }
            <label>Subjek</label>
            <input nz-input [(ngModel)]="d.subject" />
          </div>
          <textarea nz-input class="mt-sm" rows="12" [(ngModel)]="d.text" placeholder="Tulis pesan…"></textarea>
          @if (d.quote) {
            <div class="text-grey mt-xs" style="font-size: 12px">Pesan asli akan disertakan di bawah balasan.</div>
          }
          <nz-upload class="mt-sm d-block" [(nzFileList)]="files" [nzBeforeUpload]="keep" nzMultiple>
            <button nz-button nzSize="small"><i nz-icon nzType="paper-clip"></i> Lampirkan file</button>
          </nz-upload>
          <div class="text-grey mt-xs" style="font-size: 12px">Dikirim dari info&#64;remora.co.id · maks 10 file, 20 MB per file.</div>
        }
      </ng-container>
      <ng-template #footer>
        <button nz-button (click)="draft.set(null)">Batal</button>
        <button nz-button nzType="primary" [nzLoading]="sending()" (click)="send()"><i nz-icon nzType="send"></i> Kirim</button>
      </ng-template>
    </nz-modal>
  `,
  styles: `
    .mail { display: grid; grid-template-columns: 190px 340px 1fr; gap: 12px; height: calc(100vh - 210px); min-height: 460px; }
    .folders, .list { overflow-y: auto; }
    .reader { overflow: hidden; }
    .folder { display: flex; align-items: center; gap: 10px; padding: 8px 16px; cursor: pointer; }
    .folder:hover { background: #fafafa; }
    .folder.on { background: #fff1f0; color: #d81324; font-weight: 500; }
    .flex-1 { flex: 1; min-width: 0; }
    .row-mail { padding: 9px 14px; border-top: 1px solid #f0f0f0; cursor: pointer; }
    .row-mail:hover { background: #fafafa; }
    .row-mail.on { background: #fff1f0; }
    .row-mail .subj { color: #666; font-size: 13px; }
    .row-mail.unseen .who, .row-mail.unseen .subj { font-weight: 600; color: #000; }
    .r-head { padding: 12px 16px; border-bottom: 1px solid #f0f0f0; }
    .r-body { flex: 1; border: 0; width: 100%; background: #fff; }
    .r-text { flex: 1; overflow: auto; padding: 16px; white-space: pre-wrap; font-family: inherit; margin: 0; }
    .back { display: none; }
    .compose { display: grid; grid-template-columns: 70px 1fr; gap: 8px; align-items: center; }
    @media (max-width: 1199px) { .mail { grid-template-columns: 300px 1fr; } .folders { display: none; } }
    @media (max-width: 767px) {
      .mail { grid-template-columns: 1fr; height: calc(100vh - 170px); }
      .mail.reading .list { display: none; }
      .mail:not(.reading) .reader { display: none; }
      .back { display: inline-block; }
    }
  `,
})
export class EmailPage {
  private api = inject(AdminApi);
  private msg = inject(NzMessageService);
  private badge = inject(PartnerBadgeService);
  private sanitizer = inject(DomSanitizer);

  address = signal('info@remora.co.id');
  folders = signal<MailFolder[]>([]);
  folder = signal('INBOX');
  items = signal<MailBrief[]>([]);
  total = signal(0);
  page = signal(1);
  size = 30;
  q = '';
  loading = signal(false);
  open = signal<MailFull | null>(null);
  draft = signal<Compose | null>(null);
  showCc = signal(false);
  sending = signal(false);
  files: NzUploadFile[] = [];

  isSent = computed(() => this.special(this.folder()) === '\\Sent');
  isTrash = computed(() => this.special(this.folder()) === '\\Trash');
  draftTitle = computed(() => (this.draft()?.mode === 'reply' ? 'Balas email' : this.draft()?.mode === 'forward' ? 'Teruskan email' : 'Tulis email'));
  frame = computed<SafeHtml>(() => {
    const m = this.open();
    if (!m) return '';
    // Isi email ditampilkan dalam iframe sandbox (tanpa script), link dibuka di tab baru.
    const doc = `<!doctype html><html><head><meta charset="utf-8"><base target="_blank">
      <meta http-equiv="Content-Security-Policy" content="script-src 'none'; object-src 'none'; frame-src 'none'">
      <style>body{font-family:Arial,sans-serif;font-size:14px;margin:16px;color:#222;word-wrap:break-word}img{max-width:100%;height:auto}</style>
      </head><body>${m.html}</body></html>`;
    return this.sanitizer.bypassSecurityTrustHtml(doc);
  });

  constructor() {
    void this.init();
    const t = setInterval(() => {
      if (document.visibilityState === 'visible' && this.page() === 1 && !this.q) void this.refreshQuiet();
    }, 60_000);
    inject(DestroyRef).onDestroy(() => clearInterval(t));
  }

  private async init(): Promise<void> {
    await this.loadFolders();
    await this.load();
  }

  // Dari halaman lain (mis. Mitra): /email?to=..&subject=..&body=..
  private prefill = (() => {
    const qp = inject(ActivatedRoute).snapshot.queryParamMap;
    if (qp.get('to')) {
      setTimeout(() =>
        this.compose({ to: qp.get('to') || '', cc: '', bcc: '', subject: qp.get('subject') || '', text: qp.get('body') || '' }),
      );
    }
    return true;
  })();

  special(path: string): string | null {
    return this.folders().find((f) => f.path === path)?.special ?? null;
  }
  icon(special: string | null): string {
    return { '\\Inbox': 'inbox', '\\Sent': 'send', '\\Drafts': 'file-text', '\\Junk': 'warning', '\\Trash': 'delete' }[special || ''] || 'folder';
  }

  async loadFolders(): Promise<void> {
    try {
      const r = await this.api.mailFolders();
      this.address.set(r.address);
      this.folders.set(r.data);
    } catch {
      /* pesan error sudah ditampilkan interceptor */
    }
  }

  async load(): Promise<void> {
    this.loading.set(true);
    try {
      const r = await this.api.mailList(this.folder(), this.page(), this.q.trim());
      this.items.set(r.data);
      this.total.set(r.total);
    } finally {
      this.loading.set(false);
    }
  }

  private async refreshQuiet(): Promise<void> {
    try {
      const r = await this.api.mailList(this.folder(), 1, '');
      this.items.set(r.data);
      this.total.set(r.total);
      void this.loadFolders();
    } catch {
      /* diam */
    }
  }

  pick(path: string): void {
    this.folder.set(path);
    this.page.set(1);
    this.q = '';
    this.open.set(null);
    void this.load();
  }
  search(): void {
    this.page.set(1);
    void this.load();
  }
  go(p: number): void {
    this.page.set(p);
    void this.load();
  }

  async read(m: MailBrief): Promise<void> {
    const full = await this.api.mailGet(this.folder(), m.uid);
    this.open.set(full);
    if (m.unseen) {
      this.items.update((l) => l.map((x) => (x.uid === m.uid ? { ...x, unseen: false } : x)));
      this.folders.update((l) => l.map((f) => (f.path === this.folder() ? { ...f, unread: Math.max(0, f.unread - 1) } : f)));
      void this.badge.checkMail();
    }
  }

  attachments(m: MailFull) {
    return m.files.filter((f) => !f.inline);
  }

  async download(m: MailFull, id: string, name: string): Promise<void> {
    const blob = await this.api.mailAttachment(this.folder(), m.uid, id, name);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  async star(m: MailFull): Promise<void> {
    await this.api.mailFlag(this.folder(), m.uid, { flagged: !m.flagged });
    this.open.set({ ...m, flagged: !m.flagged });
    this.items.update((l) => l.map((x) => (x.uid === m.uid ? { ...x, flagged: !m.flagged } : x)));
  }

  async unread(m: MailFull): Promise<void> {
    await this.api.mailFlag(this.folder(), m.uid, { read: false });
    this.items.update((l) => l.map((x) => (x.uid === m.uid ? { ...x, unseen: true } : x)));
    this.open.set(null);
    void this.loadFolders();
    void this.badge.checkMail();
  }

  async trash(m: MailFull): Promise<void> {
    const target = this.folders().find((f) => f.special === '\\Trash')?.path || 'INBOX.Trash';
    await this.api.mailMove(this.folder(), m.uid, target);
    this.msg.success('Dipindah ke Sampah');
    this.afterMove(m.uid);
  }

  async restore(m: MailFull): Promise<void> {
    await this.api.mailMove(this.folder(), m.uid, 'INBOX');
    this.msg.success('Dikembalikan ke Kotak masuk');
    this.afterMove(m.uid);
  }

  private afterMove(uid: number): void {
    this.open.set(null);
    this.items.update((l) => l.filter((x) => x.uid !== uid));
    this.total.update((n) => n - 1);
    void this.loadFolders();
  }

  who(a: MailAddr | null): string {
    return a ? a.name || a.address : '(tanpa pengirim)';
  }
  names(list: MailAddr[]): string {
    return list.map((a) => a.name || a.address).join(', ');
  }
  kb(n: number): string {
    return n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
  }
  dateFmt(d: string): string {
    return new Date(d).toDateString() === new Date().toDateString() ? 'HH:mm' : 'd MMM';
  }

  compose(c?: Compose): void {
    this.files = [];
    this.showCc.set(!!(c?.cc || c?.bcc));
    this.draft.set(c ?? { to: '', cc: '', bcc: '', subject: '', text: '' });
  }

  private quote(m: MailFull): string {
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const head = `<p>Pada ${new Date(m.date).toLocaleString('id-ID')}, ${esc(this.who(m.from))} &lt;${esc(m.from?.address || '')}&gt; menulis:</p>`;
    return head + (m.html || `<pre style="white-space:pre-wrap">${esc(m.text)}</pre>`);
  }

  reply(m: MailFull, all: boolean): void {
    const me = this.address().toLowerCase();
    const cc = all ? [...m.to, ...m.cc].map((a) => a.address).filter((a) => a.toLowerCase() !== me && a !== m.from?.address) : [];
    this.compose({
      to: this.isSent() ? m.to.map((a) => a.address).join(', ') : m.from?.address || '',
      cc: cc.join(', '),
      bcc: '',
      subject: /^re:/i.test(m.subject) ? m.subject : `Re: ${m.subject}`,
      text: '',
      mode: 'reply',
      ref: { folder: this.folder(), uid: m.uid },
      quote: this.quote(m),
    });
  }

  forward(m: MailFull): void {
    this.compose({
      to: '',
      cc: '',
      bcc: '',
      subject: /^fwd?:/i.test(m.subject) ? m.subject : `Fwd: ${m.subject}`,
      text: '',
      mode: 'forward',
      ref: { folder: this.folder(), uid: m.uid },
      quote: this.quote(m),
    });
  }

  keep = (f: NzUploadFile): boolean => {
    if ((f.size || 0) > 20 * 1024 * 1024) {
      this.msg.warning(`${f.name} lebih dari 20 MB`);
      return false;
    }
    if (this.files.length >= 10) {
      this.msg.warning('Maksimal 10 lampiran');
      return false;
    }
    this.files = [...this.files, f];
    return false;
  };

  async send(): Promise<void> {
    const d = this.draft();
    if (!d) return;
    if (!d.to.trim() && !d.cc.trim() && !d.bcc.trim()) {
      this.msg.warning('Isi penerima dulu');
      return;
    }
    const fd = new FormData();
    fd.append('to', d.to);
    fd.append('cc', d.cc);
    fd.append('bcc', d.bcc);
    fd.append('subject', d.subject);
    fd.append('text', d.text);
    if (d.ref) {
      fd.append('mode', d.mode || 'reply');
      fd.append('reply_folder', d.ref.folder);
      fd.append('reply_uid', String(d.ref.uid));
    }
    if (d.quote) fd.append('quote_html', d.quote);
    for (const f of this.files) fd.append('files', f as unknown as File, f.name);
    this.sending.set(true);
    try {
      const r = await this.api.mailSend(fd);
      if (r.status !== 99) {
        this.msg.error(r.pesan || 'Gagal mengirim');
        return;
      }
      this.msg.success('Email terkirim');
      this.draft.set(null);
      if (d.ref && this.open()?.uid === d.ref.uid) {
        this.items.update((l) => l.map((x) => (x.uid === d.ref!.uid ? { ...x, answered: d.mode !== 'forward' } : x)));
      }
      void this.loadFolders();
    } finally {
      this.sending.set(false);
    }
  }
}
