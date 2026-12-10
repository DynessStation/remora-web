import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { DA_SERVICE_TOKEN } from '@delon/auth';

@Component({
  selector: 'layout-passport',
  template: `
    <div class="container">
      <div class="wrap">
        <div class="top">
          <div class="head">
            <img class="logo" src="./assets/logo.png" alt="Remora" />
            <span class="title">Admin Remora</span>
          </div>
          <div class="desc">Kelola website PT Remora Era Mandiri</div>
        </div>
        <router-outlet />
        <div class="foot">© {{ year }} PT Remora Era Mandiri</div>
      </div>
    </div>
  `,
  styleUrls: ['./passport.less'],
  imports: [RouterOutlet],
})
export class LayoutPassport {
  protected year = new Date().getFullYear();
  constructor() {
    inject(DA_SERVICE_TOKEN).clear();
  }
}
