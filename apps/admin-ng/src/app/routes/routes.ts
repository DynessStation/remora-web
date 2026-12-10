import { Routes } from '@angular/router';
import { startPageGuard } from '@core';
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
      { path: 'pengaturan', loadComponent: () => import('./pengaturan/settings').then((m) => m.SettingsPage), data: { title: 'Pengaturan situs' } },
      { path: 'running-text', loadComponent: () => import('./running-text/running-text').then((m) => m.RunningTextPage), data: { title: 'Running text' } },
      { path: 'produk', loadComponent: () => import('./produk/produk').then((m) => m.ProdukPage), data: { title: 'Produk' } },
      { path: 'kategori', loadComponent: () => import('./kategori/kategori').then((m) => m.KategoriPage), data: { title: 'Kategori produk' } },
      {
        path: 'berita',
        children: [
          { path: '', loadComponent: () => import('./berita/berita-list').then((m) => m.BeritaList), data: { title: 'Berita' } },
          { path: 'baru', loadComponent: () => import('./berita/berita-edit').then((m) => m.BeritaEdit), data: { title: 'Tulis berita' } },
          { path: ':id', loadComponent: () => import('./berita/berita-edit').then((m) => m.BeritaEdit), data: { title: 'Ubah berita' } },
        ],
      },
      { path: 'galeri', loadComponent: () => import('./galeri/galeri').then((m) => m.GaleriPage), data: { title: 'Galeri' } },
      { path: 'mitra', loadComponent: () => import('./mitra/mitra').then((m) => m.MitraPage), data: { title: 'Permintaan mitra' } },
      { path: 'exception', loadChildren: () => import('./exception/routes').then((m) => m.routes) },
    ],
  },
  { path: '', loadChildren: () => import('./passport/routes').then((m) => m.routes) },
  { path: '**', redirectTo: 'exception/404' },
];
