import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { registerLocaleData } from '@angular/common';
import { default as ngLang } from '@angular/common/locales/id';
import {
  ApplicationConfig,
  EnvironmentProviders,
  LOCALE_ID,
  provideBrowserGlobalErrorListeners,
  Provider,
  provideZonelessChangeDetection,
} from '@angular/core';
import {
  provideRouter,
  withComponentInputBinding,
  withViewTransitions,
  withInMemoryScrolling,
  withHashLocation,
  RouterFeatures,
} from '@angular/router';
import { defaultInterceptor, provideStartup } from '@core';
import { provideCellWidgets } from '@delon/abc/cell';
import { provideSTWidgets } from '@delon/abc/st';
import { authJWTInterceptor, provideAuth, withLocalStorage } from '@delon/auth';
import { provideSFConfig } from '@delon/form';
import { AlainProvideLang, provideAlain, id_ID as delonLang } from '@delon/theme';
import { AlainConfig } from '@delon/util/config';
import { environment } from '@env/environment';
import { CELL_WIDGETS, ST_WIDGETS, SF_WIDGETS } from '@shared';
import { id as dateLang } from 'date-fns/locale';
import { NzConfig, provideNzConfig } from 'ng-zorro-antd/core/config';
import { NZ_DATE_LOCALE, id_ID as zorroLang } from 'ng-zorro-antd/i18n';
import { provideQuillConfig } from 'ngx-quill/config';

import { routes } from './routes/routes';
import { ICONS } from '../style-icons';
import { ICONS_AUTO } from '../style-icons-auto';

registerLocaleData(ngLang, 'id');

const defaultLang: AlainProvideLang = {
  abbr: 'id',
  ng: ngLang,
  zorro: zorroLang,
  date: dateLang,
  delon: delonLang,
};

const alainConfig: AlainConfig = {
  themePipe: { dateFormat: 'dd MMM yyyy, HH:mm' },
  auth: {
    login_url: '/passport/login',
    store_key: 'remora_admin_token',
    token_send_key: 'Authorization',
    token_send_template: 'Bearer ${token}',
    token_send_place: 'header',
    ignores: [/\/adminweb\/akun\/login/, /\/client\//, /assets\//],
  },
  st: {
    req: { reName: { pi: 'halaman', ps: 'totaltampil' } },
    res: { reName: { list: 'data', total: 'total' } },
    page: { showSize: true, pageSizes: [10, 20, 50], total: 'Total {{total}} data' },
    ps: 10,
    noResult: 'Belum ada data',
    // Data dari pengunjung (mis. form mitra) wajib tampil sebagai teks, bukan HTML.
    safeType: 'text',
  },
  pageHeader: { homeI18n: undefined, home: 'Beranda' },
};

const ngZorroConfig: NzConfig = {
  message: { nzTop: 72 },
  notification: { nzTop: 72 },
};

const routerFeatures: RouterFeatures[] = [
  withComponentInputBinding(),
  withViewTransitions(),
  withInMemoryScrolling({ scrollPositionRestoration: 'top' }),
];
if (environment.useHash) routerFeatures.push(withHashLocation());

const providers: Array<Provider | EnvironmentProviders> = [
  provideBrowserGlobalErrorListeners(),
  provideZonelessChangeDetection(),
  { provide: LOCALE_ID, useValue: 'id' },
  { provide: NZ_DATE_LOCALE, useValue: dateLang },
  provideHttpClient(withInterceptors([authJWTInterceptor, defaultInterceptor])),
  provideRouter(routes, ...routerFeatures),
  provideAlain({ config: alainConfig, defaultLang, icons: [...ICONS_AUTO, ...ICONS] }),
  provideNzConfig(ngZorroConfig),
  provideAuth(withLocalStorage()),
  provideCellWidgets(...CELL_WIDGETS),
  provideSTWidgets(...ST_WIDGETS),
  provideSFConfig({ widgets: [...SF_WIDGETS] }),
  provideQuillConfig({
    modules: {
      toolbar: [
        [{ header: [2, 3, 4, false] }],
        ['bold', 'italic', 'underline', 'strike'],
        [{ list: 'ordered' }, { list: 'bullet' }],
        [{ align: [] }],
        ['blockquote', 'link', 'image', 'video'],
        ['clean'],
      ],
    },
  }),
  provideStartup(),
];

export const appConfig: ApplicationConfig = { providers };
