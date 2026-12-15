import { NxLabelComponent } from '@allianz/ng-aquila/base';
import {
  NxButtonComponent,
  NxIconButtonComponent,
} from '@allianz/ng-aquila/button';
import { NxCheckboxComponent } from '@allianz/ng-aquila/checkbox';
import {
  NX_FOCUS_OPTIONS,
  NxFocusOptions,
} from '@allianz/ng-aquila/config/focus';
import { NxIconComponent } from '@allianz/ng-aquila/icon';
import { NxLinkComponent } from '@allianz/ng-aquila/link';
import {
  NxRadioComponent,
  NxRadioGroupComponent,
} from '@allianz/ng-aquila/radio-button';
import { NxSwitcherComponent } from '@allianz/ng-aquila/switcher';
import {
  NxToggleButtonComponent,
  NxToggleButtonGroupComponent,
} from '@allianz/ng-aquila/toggle-button';
import { Component, inject, signal } from '@angular/core';

/**
 * @title Focus always visible
 */
@Component({
  selector: 'focus-always-visible-example',
  templateUrl: './focus-always-visible-example.html',
  styleUrls: ['./focus-always-visible-example.css'],
  imports: [
    NxButtonComponent,
    NxCheckboxComponent,
    NxIconButtonComponent,
    NxIconComponent,
    NxLabelComponent,
    NxLinkComponent,
    NxRadioComponent,
    NxRadioGroupComponent,
    NxSwitcherComponent,
    NxToggleButtonComponent,
    NxToggleButtonGroupComponent,
  ],
  // Scoped to this example so it can be toggled here; apps use provideNxFocusOptions() instead.
  providers: [
    {
      provide: NX_FOCUS_OPTIONS,
      useFactory: (): NxFocusOptions => ({
        alwaysVisible: inject(FocusAlwaysVisibleExampleComponent).alwaysVisible,
      }),
    },
  ],
})
export class FocusAlwaysVisibleExampleComponent {
  readonly alwaysVisible = signal(true);
  readonly interval = signal('monthly');
}
