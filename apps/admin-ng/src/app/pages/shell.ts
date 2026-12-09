import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../core/auth.service';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatSidenavModule, MatToolbarModule, MatListModule, MatIconModule, MatButtonModule],
  template: `
    <mat-sidenav-container class="container">
      <mat-sidenav #nav [mode]="mobile() ? 'over' : 'side'" [opened]="!mobile()" class="nav">
        <div class="brand"><img src="logo.png" alt="" /> <span>Admin Remora</span></div>
        <mat-nav-list>
          <a mat-list-item routerLink="/halaman" routerLinkActive #h="routerLinkActive" [activated]="h.isActive" (click)="mobile() && nav.close()">
            <mat-icon matListItemIcon>article</mat-icon><span matListItemTitle>Halaman</span>
          </a>
          <a mat-list-item routerLink="/pengaturan" routerLinkActive #s="routerLinkActive" [activated]="s.isActive" (click)="mobile() && nav.close()">
            <mat-icon matListItemIcon>tune</mat-icon><span matListItemTitle>Pengaturan situs</span>
          </a>
          <a mat-list-item [href]="siteUrl" target="_blank" rel="noopener">
            <mat-icon matListItemIcon>open_in_new</mat-icon><span matListItemTitle>Lihat website</span>
          </a>
        </mat-nav-list>
      </mat-sidenav>
      <mat-sidenav-content>
        <mat-toolbar class="bar">
          @if (mobile()) { <button mat-icon-button (click)="nav.toggle()" aria-label="Menu"><mat-icon>menu</mat-icon></button> }
          <span class="spacer"></span>
          <button mat-button (click)="auth.logout()"><mat-icon>logout</mat-icon> Keluar</button>
        </mat-toolbar>
        <div class="content"><router-outlet /></div>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: `
    .container { height: 100vh; }
    .nav { width: 240px; border-right: 1px solid var(--mat-sys-outline-variant); }
    .brand { display: flex; align-items: center; gap: 10px; padding: 16px; font: var(--mat-sys-title-medium); }
    .brand img { height: 32px; }
    .bar { position: sticky; top: 0; z-index: 2; background: var(--mat-sys-surface); border-bottom: 1px solid var(--mat-sys-outline-variant); }
    .spacer { flex: 1; }
    .content { padding: 24px; max-width: 1200px; margin: 0 auto; }
    @media (max-width: 600px) { .content { padding: 16px; } }
  `,
})
export class Shell {
  auth = inject(AuthService);
  siteUrl = environment.siteUrl;
  mobile = toSignal(inject(BreakpointObserver).observe('(max-width: 900px)').pipe(map((r) => r.matches)), { initialValue: false });
}
