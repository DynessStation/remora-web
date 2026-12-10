import { EnvironmentProviders, Injectable, Provider, inject, provideAppInitializer } from '@angular/core';
import { ACLService } from '@delon/acl';
import { DA_SERVICE_TOKEN } from '@delon/auth';
import { Menu, MenuService, SettingsService, TitleService } from '@delon/theme';
import { environment } from '@env/environment';

export function provideStartup(): Array<Provider | EnvironmentProviders> {
  return [StartupService, provideAppInitializer(() => inject(StartupService).load())];
}

/** Menu sidebar admin. Urutan grup mengikuti alur kerja sehari-hari. */
export const MENUS: Menu[] = [
  {
    text: 'Utama',
    group: true,
    children: [{ text: 'Dashboard', link: '/dashboard', icon: { type: 'icon', value: 'dashboard' } }],
  },
  {
    text: 'Website',
    group: true,
    children: [
      { text: 'Halaman', link: '/halaman', icon: { type: 'icon', value: 'file-text' } },
      { text: 'Pengaturan situs', link: '/pengaturan', icon: { type: 'icon', value: 'setting' }, acl: 'admin' },
      { text: 'Running text', link: '/running-text', icon: { type: 'icon', value: 'notification' } },
    ],
  },
  {
    text: 'Katalog',
    group: true,
    children: [
      { text: 'Produk', link: '/produk', icon: { type: 'icon', value: 'shopping' } },
      { text: 'Kategori produk', link: '/kategori', icon: { type: 'icon', value: 'tags' } },
    ],
  },
  {
    text: 'Konten',
    group: true,
    children: [
      { text: 'Artikel', link: '/artikel', icon: { type: 'icon', value: 'read' } },
      { text: 'Galeri', link: '/galeri', icon: { type: 'icon', value: 'picture' } },
    ],
  },
  {
    text: 'Pelanggan',
    group: true,
    acl: 'admin',
    children: [
      { key: 'chat', text: 'Chat pengunjung', link: '/chat', icon: { type: 'icon', value: 'message' }, badge: 0, badgeDot: false },
      { key: 'mitra', text: 'Permintaan mitra', link: '/mitra', icon: { type: 'icon', value: 'team' }, badge: 0, badgeDot: false },
      { key: 'email', text: 'Email info@', link: '/email', icon: { type: 'icon', value: 'mail' }, badge: 0, badgeDot: false },
    ],
  },
  {
    text: 'Sistem',
    group: true,
    acl: 'superadmin',
    children: [{ text: 'Akun admin', link: '/akun', icon: { type: 'icon', value: 'user' } }],
  },
  {
    text: 'Lainnya',
    group: true,
    children: [
      {
        text: 'Lihat website',
        externalLink: environment['siteUrl'],
        target: '_blank',
        icon: { type: 'icon', value: 'global' },
      },
    ],
  },
];

export const ROLE_LABEL: Record<string, string> = { superadmin: 'Super admin', admin: 'Admin', editor: 'Editor konten' };
const ROLE_SET: Record<string, string[]> = {
  superadmin: ['editor', 'admin', 'superadmin'],
  admin: ['editor', 'admin'],
  editor: ['editor'],
};

@Injectable()
export class StartupService {
  private menuService = inject(MenuService);
  private settingService = inject(SettingsService);
  private tokenService = inject(DA_SERVICE_TOKEN);
  private aclService = inject(ACLService);
  private titleService = inject(TitleService);

  load(): void {
    // Admin versi sebelumnya menyimpan token mentah (bukan JSON) di kunci ini; bersihkan supaya tidak bikin macet.
    try {
      localStorage.removeItem('remora_admin_token');
    } catch {
      /* localStorage tidak tersedia */
    }
    this.settingService.setApp({
      name: 'Admin Remora',
      description: 'PT Remora Era Mandiri',
      year: new Date().getFullYear(),
    });
    this.setUser();
    this.menuService.add(MENUS);
    this.titleService.suffix = 'Admin Remora';
    this.titleService.default = 'Admin Remora';
  }

  /** Nama & hak akses disimpan saat login; menu ikut hak akses (ACL ng-alain). */
  setUser(): void {
    let t: Record<string, unknown> | null = null;
    try {
      t = this.tokenService.get() as Record<string, unknown> | null;
    } catch {
      this.tokenService.clear();
    }
    const role = (t?.['role'] as string) || 'editor';
    this.settingService.setUser({
      name: (t?.['name'] as string) || (t?.['username'] as string) || 'Admin',
      email: ROLE_LABEL[role] || 'Admin',
      avatar: './assets/logo.png',
      role,
    });
    this.aclService.setFull(false);
    this.aclService.setRole(ROLE_SET[role] || ['editor']);
    this.menuService.resume();
  }
}
