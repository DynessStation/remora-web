import { HttpResponseBase } from '@angular/common/http';
import { Injector, runInInjectionContext } from '@angular/core';
import { toLogin as toLoginAuth } from '@delon/auth';
import { NzNotificationService } from 'ng-zorro-antd/notification';

export interface ReThrowHttpError {
  body: unknown;
  _throw: true;
}

export const CODEMESSAGE: Record<number, string> = {
  0: 'Tidak bisa terhubung ke server. Periksa koneksi internet.',
  400: 'Data yang dikirim tidak valid.',
  401: 'Sesi berakhir, silakan masuk lagi.',
  403: 'Anda tidak punya akses untuk tindakan ini.',
  404: 'Data tidak ditemukan.',
  413: 'File terlalu besar.',
  429: 'Terlalu banyak permintaan. Coba lagi sebentar lagi.',
  500: 'Terjadi kesalahan di server.',
  502: 'Server sedang tidak bisa dihubungi.',
  503: 'Server sedang sibuk atau dalam perawatan.',
  504: 'Server terlalu lama merespons.',
};

let lastLoginNotice = 0;
export function toLogin(injector: Injector): void {
  if (Date.now() - lastLoginNotice > 3000) {
    lastLoginNotice = Date.now();
    injector.get(NzNotificationService).warning('Sesi berakhir', 'Silakan masuk lagi.');
  }
  runInInjectionContext(injector, () => toLoginAuth());
}

/** Ambil pesan dari error HTTP atau error bisnis ({ pesan }). */
export function errMsg(e: unknown): string {
  const any = e as { error?: { pesan?: string }; pesan?: string; status?: number; message?: string };
  return any?.error?.pesan || any?.pesan || CODEMESSAGE[any?.status ?? -1] || any?.message || 'Terjadi kesalahan.';
}

export function checkStatus(injector: Injector, ev: HttpResponseBase & { error?: { pesan?: string } }): void {
  if ((ev.status >= 200 && ev.status < 300) || ev.status === 401) return;
  const text = ev.error?.pesan || CODEMESSAGE[ev.status] || `Kesalahan ${ev.status}`;
  injector.get(NzNotificationService).error('Gagal', text);
}
