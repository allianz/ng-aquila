// url=<A1_FILE>?node-id=28096-17208
// source=projects/ng-aquila/src/notification-panel/panel/notification-panel.component.ts
// component=NxNotificationPanelComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import type { InstanceHandle, ResultSection } from 'figma';
import figma from 'figma';

const instance = figma.selectedInstance;

function findNested(root: InstanceHandle, namePrefix: string): InstanceHandle | undefined {
  const [found] = root.findLayers(
    (node) => node.type === 'INSTANCE' && node.name.startsWith(namePrefix),
    { traverseInstances: true },
  );
  return found?.type === 'INSTANCE' ? found : undefined;
}

function findConnected(root: InstanceHandle, id: string): InstanceHandle | undefined {
  const [found] = root.findConnectedInstances((node) => node.codeConnectId() === id, {
    traverseInstances: true,
  });
  return found?.type === 'INSTANCE' ? found : undefined;
}

function textOf(name: string, fallback: string) {
  const text = instance.findText(name);
  return text.type === 'TEXT' ? text.textContent : fallback;
}

const empty = instance.getEnum('Empty', { True: true, False: false }) ?? false;

const hasHeader = !empty && instance.getBoolean('Header');
const header = hasHeader ? findNested(instance, 'Notification Panel Header') : undefined;
const button =
  header && header.getBoolean('Controls') && header.getBoolean('↪️ Mark all as read')
    ? findConnected(header, 'nx-plain-button')
    : undefined;

function renderHeader() {
  if (!header) {
    return figma.html`
    <!-- Could not find Notification Panel Header ⚛️ -->`;
  }
  return figma.html`
    <nx-notification-header>
      <h3 nxCopytext="medium" class="nx-font-weight-semibold">${header.getString('Title Text')}</h3>${
        button
          ? figma.html`
      ${button.executeTemplate().example}`
          : ''
      }
    </nx-notification-header>`;
}

function renderEmptyState() {
  const icon = findConnected(instance, 'nx-icon-illustrative-contained');
  return figma.html`
    <!-- Layout styles: see the notification-panel-empty documentation example -->
    <div role="status" tabindex="-1" cdkFocusInitial aria-labelledby="empty-title" aria-describedby="empty-text">
      ${icon ? icon.executeTemplate().example : figma.html`<!-- Could not find Illustrative Icon Contained -->`}
      <div>
        <h3 id="empty-title" nxHeadline size="m">${textOf('Title', "You're up to date")}</h3>
        <p id="empty-text" nxBodyText type="secondary" class="nx-margin-0">${textOf('Message', 'No new notifications right now')}</p>
      </div>
    </div>`;
}

const slot = empty ? undefined : instance.getSlot('Slot');
// `getSlot()` only returns a marker, so each item and group header in the slot runs its own template instead.
const slotIds = ['nx-notification-panel-item', 'nx-notification-header'];
const itemExamples = (slot?.connectedInstances ?? [])
  .filter((node) => slotIds.includes(node.codeConnectId() ?? ''))
  .map((node) => node.executeTemplate().example);

// The slot templates start at column 0, so their lines move into the panel.
function indent(example: ResultSection[]) {
  return example.map((section) =>
    section.type === 'CODE' ? { ...section, code: section.code.replace(/\n/g, '\n    ') } : section,
  );
}

const items = itemExamples.length
  ? itemExamples.reduce<unknown>(
      (all, example, index) =>
        index ? figma.html`${all}\n    ${indent(example)}` : indent(example),
      '',
    )
  : slot;

// Nested templates do not bring their imports along, so they are read from the slot code.
const itemCode = itemExamples
  .flat()
  .map((section) => (section.type === 'CODE' ? section.code : ''))
  .join('');
const itemsHaveHeader = itemCode.includes('<nx-notification-header');
const itemDirectives = [
  ['nxNotificationPanelItem', 'NxNotificationPanelItemComponent'],
  ['<nx-notification-item-metadata', 'NxNotificationItemMetadataDirective'],
  ['<nx-notification-item-content', 'NxNotificationItemContentDirective'],
  ['<nx-notification-item-actions', 'NxNotificationItemActionsDirective'],
]
  .filter(([selector]) => itemCode.includes(selector))
  .map(([, name]) => name);
const itemsNeedIcon = itemCode.includes('<nx-icon');
const itemsNeedButton = itemCode.includes('nxPlainButton');

export default {
  example: figma.html`<!-- Open it with [nxNotificationPanelTriggerFor]="notificationPanel" on the trigger button -->
<ng-template #notificationPanel>
  <nx-notification-panel>${hasHeader ? renderHeader() : ''}${
    empty
      ? renderEmptyState()
      : figma.html`
    ${items ?? ''}`
  }
  </nx-notification-panel>
</ng-template>`,
  imports: [
    `import { ${[
      'NxNotificationPanelComponent',
      'NxNotificationPanelTriggerDirective',
      ...(header || itemsHaveHeader ? ['NxNotificationItemHeaderDirective'] : []),
      ...itemDirectives,
    ].join(', ')} } from '@allianz/ng-aquila/notification-panel';`,
    ...(header || itemsHaveHeader
      ? ["import { NxCopytextComponent } from '@allianz/ng-aquila/copytext';"]
      : []),
    ...(button || itemsNeedButton
      ? ["import { NxPlainButtonComponent } from '@allianz/ng-aquila/button';"]
      : []),
    ...(empty || itemsNeedIcon
      ? ["import { NxIconComponent } from '@allianz/ng-aquila/icon';"]
      : []),
    ...(empty
      ? [
          "import { NxHeadlineComponent } from '@allianz/ng-aquila/headline';",
          "import { NxBodyTextComponent } from '@allianz/ng-aquila/text';",
        ]
      : []),
  ],
  id: 'nx-notification-panel',
};
