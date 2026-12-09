// url=<A1_FILE>?node-id=70839-65988
// source=projects/ng-aquila/src/header/header.component.ts
// component=NxHeaderNavigationItemDirective
/// <reference types="@figma/code-connect/figma-types-no-require" />
import figma from 'figma';

import { escapeText } from '../shared/escape-text.figma-helpers';

const instance = figma.selectedInstance;

const label = escapeText(instance.getString('Label Text').trim());
const showIcon = instance.getBoolean('Icon');
const iconSwap = showIcon ? instance.getInstanceSwap('Icon Name') : undefined;
const iconName =
  iconSwap?.type === 'INSTANCE' ? iconSwap.executeTemplate().metadata?.props?.name : undefined;
const icon = showIcon
  ? `\n    <nx-icon name="${typeof iconName === 'string' ? iconName : '…'}" aria-hidden="true"></nx-icon>`
  : '';

// `Selected` is the router's job: `routerLinkActive` sets `is-active` on the current page's link.
export default {
  example: figma.html`<nx-header-navigation-item>
  <a routerLink="…" routerLinkActive="is-active" nxHeaderLink>${icon}${icon ? `\n    ${label}\n  ` : label}</a>
</nx-header-navigation-item>`,
  imports: [
    "import { NxHeaderLinkComponent, NxHeaderNavigationItemDirective } from '@allianz/ng-aquila/header';",
    "import { RouterLink, RouterLinkActive } from '@angular/router';",
    ...(showIcon ? ["import { NxIconComponent } from '@allianz/ng-aquila/icon';"] : []),
  ],
  id: 'nx-header-navigation-item',
  metadata: { nestable: true },
};
