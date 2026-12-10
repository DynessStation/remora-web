import { Environment } from '@delon/theme';

export const environment = {
  production: true,
  useHash: false,
  siteUrl: 'https://www.remora.co.id',
  api: {
    baseUrl: 'https://webapi.remora.co.id/',
    refreshTokenEnabled: false,
    refreshTokenType: 're-request',
  },
} as Environment & { siteUrl: string };
