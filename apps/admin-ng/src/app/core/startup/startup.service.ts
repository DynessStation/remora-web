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
      { text: 'Pengaturan situs', link: '/pengaturan', icon: { type: 'icon', value: 'setting' } },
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
      { text: 'Berita', link: '/berita', icon: { type: 'icon', value: 'read' } },
      { text: 'Galeri', link: '/galeri', icon: { type: 'icon', value: 'picture' } },
    ],
  },
  {
    text: 'Mitra',
    group: true,
    children: [{ text: 'Permintaan mitra', link: '/mitra', icon: { type: 'icon', value: 'team' } }],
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
    this.aclService.setFull(true);
    this.menuService.add(MENUS);
    this.titleService.suffix = 'Admin Remora';
    this.titleService.default = 'Admin Remora';
  }

  /** Nama pengguna disimpan saat login; avatar memakai logo. */
  setUser(): void {
    let username = '';
    try {
      username = (this.tokenService.get()?.['username'] as string) || '';
    } catch {
      this.tokenService.clear();
    }
    this.settingService.setUser({
      name: username || 'Admin',
      email: 'Administrator',
      avatar: './assets/logo.png',
    });
  }
}
