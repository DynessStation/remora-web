import { Routes } from '@angular/router';
import { startPageGuard } from '@core';
import { aclCanActivate } from '@delon/acl';
import { authJWTCanActivate, authJWTCanActivateChild } from '@delon/auth';

import { DashboardComponent } from './dashboard/dashboard.component';
import { LayoutBasic } from '../layout';

export const routes: Routes = [
  {
    path: '',
    component: LayoutBasic,
    canActivate: [startPageGuard, authJWTCanActivate],
    canActivateChild: [authJWTCanActivateChild],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: DashboardComponent, data: { title: 'Dashboard' } },
      {
        path: 'halaman',
        children: [
          { path: '', loadComponent: () => import('./halaman/page-list').then((m) => m.PageList), data: { title: 'Halaman' } },
          { path: ':id', loadComponent: () => import('./halaman/page-editor').then((m) => m.PageEditor), data: { title: 'Edit halaman' } },
        ],
      },
      { path: 'pengaturan', loadComponent: () => import('./pengaturan/settings').then((m) => m.SettingsPage), canActivate: [aclCanActivate], data: { title: 'Pengaturan situs', guard: 'admin', guard_url: '/exception/403' } },
      { path: 'running-text', loadComponent: () => import('./running-text/running-text').then((m) => m.RunningTextPage), data: { title: 'Running text' } },
      { path: 'produk', loadComponent: () => import('./produk/produk').then((m) => m.ProdukPage), data: { title: 'Produk' } },
      { path: 'kategori', loadComponent: () => import('./kategori/kategori').then((m) => m.KategoriPage), data: { title: 'Kategori produk' } },
      {
        path: 'artikel',
        children: [
          { path: '', loadComponent: () => import('./artikel/artikel-list').then((m) => m.ArtikelList), data: { title: 'Artikel' } },
          { path: 'baru', loadComponent: () => import('./artikel/artikel-edit').then((m) => m.ArtikelEdit), data: { title: 'Tulis artikel' } },
          { path: ':id', loadComponent: () => import('./artikel/artikel-edit').then((m) => m.ArtikelEdit), data: { title: 'Ubah artikel' } },
        ],
      },
      { path: 'berita', redirectTo: 'artikel', pathMatch: 'prefix' },
      { path: 'akun', loadComponent: () => import('./akun/akun').then((m) => m.AkunPage), canActivate: [aclCanActivate], data: { title: 'Akun admin', guard: 'superadmin', guard_url: '/exception/403' } },
      { path: 'galeri', loadComponent: () => import('./galeri/galeri').then((m) => m.GaleriPage), data: { title: 'Galeri' } },
      { path: 'email', loadComponent: () => import('./email/email').then((m) => m.EmailPage), canActivate: [aclCanActivate], data: { title: 'Email', guard: 'admin', guard_url: '/exception/403' } },
      { path: 'chat', loadComponent: () => import('./chat/chat').then((m) => m.ChatPage), canActivate: [aclCanActivate], data: { title: 'Chat pengunjung', guard: 'admin', guard_url: '/exception/403' } },
      { path: 'mitra', loadComponent: () => import('./mitra/mitra').then((m) => m.MitraPage), canActivate: [aclCanActivate], data: { title: 'Permintaan mitra', guard: 'admin', guard_url: '/exception/403' } },
      { path: 'exception', loadChildren: () => import('./exception/routes').then((m) => m.routes) },
    ],
  },
  { path: '', loadChildren: () => import('./passport/routes').then((m) => m.routes) },
  { path: '**', redirectTo: 'exception/404' },
];
