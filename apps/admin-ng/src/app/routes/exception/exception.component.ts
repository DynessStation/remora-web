import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ExceptionModule, ExceptionType } from '@delon/abc/exception';

@Component({
  selector: 'app-exception',
  template: `<exception [type]="type" style="min-height: 500px; height: 80%;" backRouterLink="/dashboard"><span>Kembali ke dashboard</span></exception>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ExceptionModule],
})
export class ExceptionComponent {
  private readonly route = inject(ActivatedRoute);
  get type(): ExceptionType {
    return this.route.snapshot.data['type'];
  }
}
