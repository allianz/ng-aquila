import { NxFormfieldComponent } from '@allianz/ng-aquila/formfield';
import { ChangeDetectionStrategy, Component, HostBinding, input } from '@angular/core';

/**
 * Suffix for seasonal licence plate inputs.
 */
@Component({
  selector: 'nx-licence-plate-season-suffix',
  template: `
    <span>{{ _format(startMonth()) }}</span>
    <div class="nx-licence-plate-season-suffix__divider"></div>
    <span>{{ _format(endMonth()) }}</span>
  `,
  styleUrls: ['licence-plate-season-suffix.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
})
export class NxLicencePlateSeasonSuffixComponent {
  /**
   * Start month of the licence plate.
   */
  readonly startMonth = input(1);

  /**
   * End month of the licence plate.
   */
  readonly endMonth = input(1);

  @HostBinding('class.is-disabled') get _disabled(): boolean {
    return this._formField._control?.disabled;
  }

  @HostBinding('class.has-outline') get _hasOutline(): boolean {
    return this._formField.appearance === 'outline';
  }

  constructor(private readonly _formField: NxFormfieldComponent) {}

  _format(value: number): string {
    if (typeof value !== 'number') {
      return '';
    }
    return value >= 10 ? value.toString() : '0' + value;
  }
}
