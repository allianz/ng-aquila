import { NxButtonModule } from '@allianz/ng-aquila/button';
import { NxContextMenuModule } from '@allianz/ng-aquila/context-menu';
import { NxIconModule } from '@allianz/ng-aquila/icon';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  model,
} from '@angular/core';

import { Theme, ThemeSwitcherService } from './theme-switcher.service';

@Component({
  selector: 'nxv-theme-switch',
  templateUrl: 'theme-switcher.component.html',
  styleUrls: ['theme-switcher.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxButtonModule, NxContextMenuModule, NxIconModule],
})
export class NxvThemeSwitcherComponent {
  _themeSwitchIsOpened = false;

  readonly themes = input<Theme[]>([]);
  /** Whether the switch sits on a dark (inverse) surface. */
  readonly inverse = input(false, { transform: booleanAttribute });

  readonly selectedTheme = model.required<Theme>();
  readonly selectedGridType = model<'default' | 'functional'>('default');
  readonly focusAlwaysVisible = model(false);

  private readonly _themeSwitcherService = inject(ThemeSwitcherService);
  readonly isThemeLoading = this._themeSwitcherService.isThemeLoading;

  select(theme: Theme) {
    this.selectedTheme.set(theme);
  }

  selectGridType(gridType: 'default' | 'functional') {
    this.selectedGridType.set(gridType);
  }

  toggleFocusAlwaysVisible() {
    this.focusAlwaysVisible.update((alwaysVisible) => !alwaysVisible);
  }
}
