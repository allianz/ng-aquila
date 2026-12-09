// url=<A1_FILE>?node-id=24684-9121
// source=projects/ng-aquila/src/breadcrumb/breadcrumb-item.component.ts
// component=NxBreadcrumbItemComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import figma from 'figma';

import { escapeText } from '../shared/escape-text.figma-helpers';

const instance = figma.selectedInstance;

const truncated = instance.getEnum('Truncation', { True: true, False: false }) === true;

const [link] = truncated
  ? []
  : instance.findLayers((n) => n.type === 'INSTANCE' && n.name.startsWith('Link'), {
      traverseInstances: true,
    });
const text = link?.type === 'INSTANCE' ? escapeText(link.getString('Text').trim()) : undefined;
const hasIcon =
  link?.type === 'INSTANCE' && (link.getBoolean('Icon Start') || link.getBoolean('Icon End'));

// The Color Role only follows the type of the breadcrumb, which the breadcrumb template sets.
const notes = [
  ...(truncated
    ? ['Add an nx-context-menu #menu with the hidden pages.']
    : text === undefined
      ? ['Could not find the link in Figma. This snippet may be incomplete.']
      : []),
  ...(hasIcon ? ['An icon in a breadcrumb item is not available in code yet.'] : []),
]
  .map((note) => `<!-- ${note} -->\n`)
  .join('');

export default {
  example: truncated
    ? figma.html`${notes}<li>
  <button nxBreadcrumbItem [nxContextMenuTriggerFor]="menu" aria-label="Show hidden breadcrumbs">
    ...
  </button>
</li>`
    : figma.html`${notes}<li>
  <a nxBreadcrumbItem href="#">${text ?? '…'}</a>
</li>`,
  // The same line in every item, because the breadcrumb shows the imports of all of them once.
  imports: [
    "import { NxBreadcrumbComponent, NxBreadcrumbItemComponent } from '@allianz/ng-aquila/breadcrumb';",
    ...(truncated
      ? ["import { NxContextMenuTriggerDirective } from '@allianz/ng-aquila/context-menu';"]
      : []),
  ],
  id: 'nx-breadcrumb-item',
  metadata: { nestable: true },
};
