import { ChangeDetectionStrategy, Component, inject, OnDestroy } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { ComponentService } from '../../service/component.service';
import { NxvFooterComponent } from './footer/footer.component';

@Component({
  selector: 'nxv-documentation',
  templateUrl: 'documentation-page.component.html',
  styleUrls: ['./documentation-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, NxvFooterComponent],
})
export class NxvDocumentationComponent implements OnDestroy {
  private readonly _componentService = inject(ComponentService);

  ngOnDestroy(): void {
    this._componentService.current.next(null);
  }
}
