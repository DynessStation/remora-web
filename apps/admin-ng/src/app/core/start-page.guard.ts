import { CanActivateFn } from '@angular/router';

/** Halaman awal setelah login: dashboard (diatur di routes). */
export const startPageGuard: CanActivateFn = () => true;
