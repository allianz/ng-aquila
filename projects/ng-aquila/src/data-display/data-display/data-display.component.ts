import { ALLIANZ_ONE, AllianzOneOptions } from '@allianz/ng-aquila/config/allianz-one/token';
import { coerceNumberProperty, NumberInput } from '@angular/cdk/coercion';
import {
  ChangeDetectionStrategy,
  Component,
  Inject,
  inject,
  Input,
  input,
  Optional,
} from '@angular/core';

import {
  DATA_DISPLAY_DEFAULT_OPTIONS,
  DataDisplayDefaultOptions,
  NxDataDisplayOrientation,
  NxDataDisplaySize,
} from '../data-display.models';
import { NxDataDisplayLabelComponent } from '../data-display-label/data-display-label.component';

/**
 * Data display component.
 */
@Component({
  selector: 'nx-data-display',
  templateUrl: './data-display.component.html',
  styleUrls: ['./data-display.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.is-horizontal]': 'orientation === "horizontal"',
    '[class.is-horizontal-columns]': 'orientation === "horizontal-columns"',
    '[class.is-small]': 'size === "small" || size === "s"',
    '[class.is-medium]': 'size === "medium" || size === "m"',
    '[class.is-large]': 'size === "large"',
    '[class.nx-data-display__label-columns-3]': 'labelColumns === 3',
    '[class.nx-data-display__label-columns-4]': 'labelColumns === 4',
    '[class.nx-data-display__label-columns-8]': 'labelColumns === 8',
    '[class.nx-data-display__label-columns-9]': 'labelColumns === 9',
  },
  imports: [NxDataDisplayLabelComponent],
})
export class NxDataDisplayComponent {
  /**
   * Label describing the data.
   */
  readonly label = input<string | null>();

  /**
   * Column span of the label text based on a 12 column system, when in `orientation="horizontal-columns"` layout.
   *
   * Accepted values: `3, 4, 6, 8, 9`.
   *
   * Default: `6`.
   */
  @Input() set labelColumns(value: NumberInput) {
    this.#labelColumns = coerceNumberProperty(value);
  }
  get labelColumns(): number {
    return this.#labelColumns ?? 6;
  }
  #labelColumns?: number;

  /**
   * Size of the data display.
   *
   * Default: `'m'` for A1, `'large'` for non-A1.
   */
  @Input() set size(value: NxDataDisplaySize | null | undefined) {
    this.#size = value;
  }
  get size(): NxDataDisplaySize {
    return (
      this.#size || this._defaultOptions?.size || (this._allianzOne?.enabled?.() ? 'm' : 'large')
    );
  }
  #size?: NxDataDisplaySize | null;
  private readonly _allianzOne = inject<AllianzOneOptions | null>(ALLIANZ_ONE, { optional: true });

  /**
   * Layout orientation of the label and value.
   *
   * - 'vertical': label and value are vertically stacked.
   * - 'horizontal': label and value are on the same line.
   * - 'horizontal-columns': label and value are on the same line in a fixed position.
   *
   * Default: `'vertical'`.
   */
  @Input() set orientation(value: NxDataDisplayOrientation | null | undefined) {
    this.#orientation = value;
  }
  get orientation(): NxDataDisplayOrientation {
    return this.#orientation ?? 'vertical';
  }
  #orientation?: NxDataDisplayOrientation | null;

  constructor(
    @Optional()
    @Inject(DATA_DISPLAY_DEFAULT_OPTIONS)
    private readonly _defaultOptions: DataDisplayDefaultOptions | null,
  ) {}
}
