import { Routes } from '@angular/router';

import { ExceptionComponent } from './exception.component';

export const routes: Routes = [
  { path: '403', component: ExceptionComponent, data: { type: 403, title: 'Tidak ada akses' } },
  { path: '404', component: ExceptionComponent, data: { type: 404, title: 'Tidak ditemukan' } },
  { path: '500', component: ExceptionComponent, data: { type: 500, title: 'Kesalahan server' } },
];
