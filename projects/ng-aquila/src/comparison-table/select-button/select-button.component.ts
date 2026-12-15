import { NxButtonBase } from '@allianz/ng-aquila/button';
import { NxFocusAlwaysVisible } from '@allianz/ng-aquila/config/focus';
import { NxIconModule } from '@allianz/ng-aquila/icon';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  Input,
  OnDestroy,
} from '@angular/core';

import { NxComparisonTableCell } from '../cell/cell.component';

@Component({
  selector: 'button[nxComparisonTableSelectButton]',
  templateUrl: './select-button.component.html',
  styleUrls: ['../../button/button.scss', './select-button.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[disabled]': '_cell._isCellDisabled()',
    class: 'nx-comparison-table__select-button',
    '(click)': '_selectCell()',
    '[attr.aria-pressed]': '_cell._isSelected()',
    '[class.is-a1]': '_isA1()',
    '[class.nx-button]': 'true',
  },
  imports: [NxIconModule],
  hostDirectives: [NxFocusAlwaysVisible],
})
export class NxComparisonTableSelectButton extends NxButtonBase implements OnDestroy {
  protected readonly _cell = inject(NxComparisonTableCell);

  /** Sets the label that is displayed when the column is selected. Default: 'Selected'. */
  @Input() set selectedLabel(value: string) {
    this._selectedLabel = value;
  }
  get selectedLabel(): string {
    return this._selectedLabel;
  }
  private _selectedLabel = 'Selected';

  /** Sets the label that is displayed when the column is not selected. Default: 'Select'. */
  @Input() set unselectedLabel(value: string) {
    this._unselectedLabel = value;
  }
  get unselectedLabel(): string {
    return this._unselectedLabel;
  }
  private _unselectedLabel = 'Select';

  /** Sets the classNames (style, size and negative) of the unselected button. Default: 'secondary small'. */
  @Input() set unselectedClassNames(value: string) {
    if (value !== this._unselectedClassNames) {
      this._unselectedClassNames = value;
      this._setClassNames();
    }
  }
  get unselectedClassNames(): string {
    return this._unselectedClassNames;
  }
  private _unselectedClassNames = 'secondary small';

  /** Sets the classNames (style, size and negative) of the selected button. Default: 'primary small'. */
  @Input() set selectedClassNames(value: string) {
    if (value !== this._selectedClassNames) {
      this._selectedClassNames = value;
      this._setClassNames();
    }
  }
  get selectedClassNames(): string {
    return this._selectedClassNames;
  }
  private _selectedClassNames = 'primary small';

  protected readonly _iconFilled = computed(() => (this._isA1() ? 'false' : 'true'));

  /**
   * @deprecated No longer used.
   * @deletion-target 23.0.0
   */
  protected iconFilled = this._iconFilled;

  /**
   * @deprecated No longer used.
   * @deletion-target 23.0.0
   */
  protected iconOutlined = this._iconFilled;

  // eslint-disable-next-line @angular-eslint/prefer-inject
  constructor(...args: unknown[]);
  constructor() {
    super();

    effect(() => {
      this._setClassNames();
    });
  }

  /**
   * @deprecated No longer used.
   * @deletion-target 23.0.0
   */
  ngOnDestroy(): void {}

  private _setClassNames() {
    this.classNames = this._cell._isSelected()
      ? this.selectedClassNames
      : this.unselectedClassNames;
  }

  _selectCell() {
    this._cell._selectCell();
  }

  _getButtonLabel() {
    return this._cell._isSelected() ? this._selectedLabel : this._unselectedLabel;
  }
}
