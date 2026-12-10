import { Environment } from '@delon/theme';

export const environment = {
  production: false,
  useHash: false,
  /** Alamat website publik (untuk tombol "Lihat website" dan pratinjau). */
  siteUrl: 'http://localhost:4321',
  api: {
    baseUrl: 'http://localhost:9100/',
    refreshTokenEnabled: false,
    refreshTokenType: 're-request',
  },
} as Environment & { siteUrl: string };
