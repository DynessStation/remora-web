import { Component, DestroyRef, inject } from '@angular/core';
import { PartnerBadgeService } from '@core';
import { RouterOutlet } from '@angular/router';
import { SettingsService } from '@delon/theme';
import { LayoutDefaultModule, LayoutDefaultOptions } from '@delon/theme/layout-default';
import { environment } from '@env/environment';
import { NzAvatarModule } from 'ng-zorro-antd/avatar';
import { NzDropdownModule } from 'ng-zorro-antd/dropdown';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMenuModule } from 'ng-zorro-antd/menu';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';

import { HeaderFullScreen } from './widgets/fullscreen';
import { HeaderUser } from './widgets/user';

@Component({
  selector: 'layout-basic',
  template: `
    <layout-default [options]="options" [asideUser]="asideUserTpl" [content]="contentTpl" [customError]="null">
      <layout-default-header-item direction="left">
        <a layout-default-header-item-trigger [href]="siteUrl" target="_blank" rel="noopener" nz-tooltip nzTooltipTitle="Lihat website">
          <nz-icon nzType="global" />
        </a>
      </layout-default-header-item>
      <layout-default-header-item direction="right" hidden="mobile">
        <div layout-default-header-item-trigger><header-fullscreen /></div>
      </layout-default-header-item>
      <layout-default-header-item direction="right">
        <header-user />
      </layout-default-header-item>
      <ng-template #asideUserTpl>
        <div class="alain-default__aside-user">
          <nz-avatar class="alain-default__aside-user-avatar" [nzSrc]="user.avatar" />
          <div class="alain-default__aside-user-info">
            <strong>{{ user.name }}</strong>
            <p class="mb0">{{ user.email }}</p>
          </div>
        </div>
      </ng-template>
      <ng-template #contentTpl>
        <router-outlet />
      </ng-template>
    </layout-default>
  `,
  imports: [RouterOutlet, LayoutDefaultModule, NzIconModule, NzMenuModule, NzDropdownModule, NzAvatarModule, NzTooltipModule, HeaderFullScreen, HeaderUser],
})
export class LayoutBasic {
  readonly user = inject(SettingsService).user;
  protected siteUrl = environment['siteUrl'];
  protected options: LayoutDefaultOptions = {
    logoExpanded: `./assets/logo-full.svg`,
    logoCollapsed: `./assets/logo.png`,
    logoLink: '/dashboard',
  };

  constructor() {
    inject(PartnerBadgeService).start(inject(DestroyRef));
  }
}
