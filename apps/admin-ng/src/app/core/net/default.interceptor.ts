import {
  HttpContextToken,
  HttpErrorResponse,
  HttpEvent,
  HttpHandlerFn,
  HttpInterceptorFn,
  HttpRequest,
  HttpResponse,
  HttpResponseBase,
} from '@angular/common/http';
import { Injector, inject } from '@angular/core';
import { IGNORE_BASE_URL } from '@delon/theme';
import { environment } from '@env/environment';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { Observable, catchError, mergeMap, of, throwError } from 'rxjs';

import { checkStatus, toLogin } from './helper';

/** Set true untuk request yang menangani pesan error sendiri (tanpa notifikasi otomatis). */
export const SILENT = new HttpContextToken<boolean>(() => false);

/**
 * API Remora selalu membalas `{ status: 99, ... }` bila berhasil.
 * Status lain (1, 2, ...) dengan HTTP 200 adalah penolakan bisnis yang membawa `pesan`.
 */
function handleData(injector: Injector, ev: HttpResponseBase, req: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
  const silent = req.context.get(SILENT);
  if (!silent) checkStatus(injector, ev);
  if (ev.status === 401) {
    toLogin(injector);
  }
  if (ev instanceof HttpResponse && ev.status === 200) {
    const body = ev.body as { status?: number; pesan?: string } | null;
    if (body && typeof body === 'object' && typeof body.status === 'number' && body.status !== 99) {
      if (!silent) injector.get(NzNotificationService).warning('Belum tersimpan', body.pesan || 'Permintaan ditolak server.');
      return throwError(() => body);
    }
  }
  if (ev instanceof HttpErrorResponse) return throwError(() => ev);
  return of(ev as HttpEvent<unknown>);
}

export const defaultInterceptor: HttpInterceptorFn = (req: HttpRequest<unknown>, next: HttpHandlerFn) => {
  let url = req.url;
  if (!req.context.get(IGNORE_BASE_URL) && !url.startsWith('https://') && !url.startsWith('http://') && !url.startsWith('./')) {
    const { baseUrl } = environment.api;
    url = baseUrl + (baseUrl.endsWith('/') && url.startsWith('/') ? url.substring(1) : url);
  }
  const newReq = req.clone({ url });
  const injector = inject(Injector);

  return next(newReq).pipe(
    mergeMap((ev) => (ev instanceof HttpResponseBase ? handleData(injector, ev, newReq) : of(ev))),
    catchError((err: unknown) => (err instanceof HttpErrorResponse ? handleData(injector, err, newReq) : throwError(() => err))),
  );
};
