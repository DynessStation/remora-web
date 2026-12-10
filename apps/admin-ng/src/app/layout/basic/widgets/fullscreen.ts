import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';
import screenfull from 'screenfull';

@Component({
  selector: 'header-fullscreen',
  template: `<nz-icon [nzType]="status() ? 'fullscreen-exit' : 'fullscreen'" nz-tooltip [nzTooltipTitle]="status() ? 'Keluar layar penuh' : 'Layar penuh'" />`,
  host: { '(window:resize)': 'status.set(isFull())', '(click)': 'toggle()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NzIconModule, NzTooltipModule],
})
export class HeaderFullScreen {
  protected status = signal(false);
  protected isFull = () => screenfull.isFullscreen;
  protected toggle(): void {
    if (screenfull.isEnabled) screenfull.toggle();
  }
}
