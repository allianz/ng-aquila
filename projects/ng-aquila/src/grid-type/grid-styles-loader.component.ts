import type { LoadableStyle } from '@allianz/ng-aquila/utils/style-loader';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  ViewEncapsulation,
} from '@angular/core';

import { NX_GRID_TYPE } from './grid-type.token';

// Only rendered for the functional grid: an unmatched `:has()` rule is re-checked on every DOM change.
@Component({
  selector: 'nx-grid-functional-styles',
  template: '',
  styles: [
    `
      /* The functional appearance swaps for grid spacing token */
      :root:has(nx-grid-styles-loader.nx-grid--functional),
      :host:has(nx-grid-styles-loader.nx-grid--functional) {
        /* outer inset of the container: media-query, container-query grids */
        --layout-inset-mobile: var(--layout-inset-mobile-functional);
        --layout-inset-base: var(--layout-inset-base-functional);
        --layout-inset-container-mobile: var(--layout-inset-container-mobile-functional);
        --layout-inset-container-base: var(--layout-inset-container-base-functional);
        --layout-inset-container-large: var(--layout-inset-container-large-functional);

        /* Gutter between columns */
        --grid-gutter-width-mobile: var(--grid-gutter-width-mobile-functional);
        --grid-gutter-width-base: var(--grid-gutter-width-base-functional);
        --grid-gutter-width-large: var(--grid-gutter-width-large-functional);
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
class NxGridFunctionalStylesComponent {}

@Component({
  selector: 'nx-grid-styles-loader',
  standalone: true,
  template: `
    @if (_functionalGrid()) {
      <nx-grid-functional-styles />
    }
  `,
  imports: [NxGridFunctionalStylesComponent],
  host: {
    '[class.nx-grid--functional]': '_functionalGrid()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class GridStylesLoaderComponent implements LoadableStyle {
  readonly addHtmlElement = true;

  private readonly _gridType = inject(NX_GRID_TYPE);
  protected readonly _functionalGrid = computed(() => this._gridType() === 'functional');
}
