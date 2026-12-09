import { Routes } from '@angular/router';
import { authGuard } from './core/auth';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./pages/login').then((m) => m.LoginPage), title: 'Masuk | Admin Remora' },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/shell').then((m) => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'halaman' },
      { path: 'halaman', loadComponent: () => import('./pages/page-list').then((m) => m.PageList), title: 'Halaman | Admin Remora' },
      { path: 'halaman/:id', loadComponent: () => import('./pages/page-editor').then((m) => m.PageEditor), title: 'Edit halaman | Admin Remora' },
      { path: 'pengaturan', loadComponent: () => import('./pages/settings').then((m) => m.SettingsPage), title: 'Pengaturan situs | Admin Remora' },
    ],
  },
  { path: '**', redirectTo: '' },
];
