import { ChangeDetectionStrategy, Component, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router, RouterOutlet } from '@angular/router';
import { Subject } from 'rxjs';
import { map, takeUntil } from 'rxjs/operators';

import { Manifest } from '../../core/manifest';
import { ManifestService } from '../../service/manifest.service';
import { NxvFooterComponent } from '../component-documentation/footer/footer.component';

@Component({
  selector: 'nxv-guides',
  templateUrl: 'guides.component.html',
  styleUrls: ['guides.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterOutlet, NxvFooterComponent],
})
export class NxvGuidesComponent implements OnDestroy {
  private readonly _destroyed = new Subject<void>();

  constructor(
    manifestService: ManifestService,
    private readonly router: Router,
    private readonly route: ActivatedRoute,
  ) {
    manifestService.manifest
      .pipe(
        map((manifest: Manifest) => manifest.guides),
        takeUntil(this._destroyed),
      )
      .subscribe((guides) => {
        const hasChildRoute = this.route.snapshot.firstChild;

        if (guides.length && !hasChildRoute) {
          const first =
            guides.find((g) => g.category === 'get-started' && g.order === 1) ?? guides[0];
          this.router.navigate([first.id], { relativeTo: this.route, replaceUrl: true });
        }
      });
  }

  ngOnDestroy(): void {
    this._destroyed.next();
    this._destroyed.complete();
  }
}
