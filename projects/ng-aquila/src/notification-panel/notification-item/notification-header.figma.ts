// url=<A1_FILE>?node-id=29919-7789
// source=projects/ng-aquila/src/notification-panel/notification-item/notification-item-slots.ts
// component=NxNotificationItemHeaderDirective
/// <reference types="@figma/code-connect/figma-types-no-require" />
import figma from 'figma';

const instance = figma.selectedInstance;

export default {
  example: figma.html`<nx-notification-header>
  <h3 nxCopytext="medium" class="nx-font-weight-semibold">${instance.getString('Title Text')}</h3>
</nx-notification-header>`,
  imports: [
    "import { NxNotificationItemHeaderDirective } from '@allianz/ng-aquila/notification-panel';",
    "import { NxCopytextComponent } from '@allianz/ng-aquila/copytext';",
  ],
  id: 'nx-notification-header',
  metadata: { nestable: true },
};
