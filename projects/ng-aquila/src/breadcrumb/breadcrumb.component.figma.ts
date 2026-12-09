// url=<A1_FILE>?node-id=24684-9018
// source=projects/ng-aquila/src/breadcrumb/breadcrumb.component.ts
// component=NxBreadcrumbComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import type { ResultSection } from 'figma';
import figma from 'figma';

import { escapeText } from '../shared/escape-text.figma-helpers';

const instance = figma.selectedInstance;

// Secondary is the code default.
const type = instance.getEnum('Color Role', { Primary: 'primary', Secondary: undefined });
// Without 2+ levels the slot is hidden, which only leaves the first item and the current page.
const showSlot = instance.getBoolean('2+ Levels');

// Moves the lines of a nested snippet, which starts at column 0, to the indentation of its place.
function indentExample(example: ResultSection[], indent: string) {
  return example.map((section) =>
    section.type === 'CODE'
      ? { ...section, code: section.code.replace(/\n/g, `\n${indent}`) }
      : section,
  );
}

// The items run their own templates, and the text layer is the current page. Layers in the slot are
// left out when the slot is hidden.
const layers = instance
  .findLayers(
    (n) => (n.type === 'INSTANCE' && n.name.startsWith('Breadcrumb Item')) || n.type === 'TEXT',
  )
  .filter((layer) => showSlot || layer.__containingSlotName__ === undefined);

const content = layers.map((layer) => {
  if (layer.type === 'TEXT') {
    return `<li>\n      <a nxBreadcrumbItem [attr.href]="null">${escapeText(layer.textContent.trim())}</a>\n    </li>`;
  }
  if (layer.type !== 'INSTANCE') {
    return '<!-- A layer in the breadcrumb could not be read. -->';
  }
  if (!layer.hasCodeConnect()) {
    return `<!-- ${layer.name} has no Code Connect yet. -->`;
  }
  const example = layer.executeTemplate().example;
  return example?.length
    ? indentExample(example, '    ')
    : `<!-- ${layer.name} could not be read. -->`;
});

const list = content.length
  ? content.reduce<unknown>(
      (all, part, index) => (index ? figma.html`${all}\n    ${part}` : part),
      '',
    )
  : '<!-- Could not find the items in Figma. -->';

export default {
  example: figma.html`<nav aria-label="Breadcrumb">
  <ol nxBreadcrumb${type ? ` type="${type}"` : ''}>
    ${list}
  </ol>
</nav>`,
  // The same line as the items, so that it is shown once.
  imports: [
    "import { NxBreadcrumbComponent, NxBreadcrumbItemComponent } from '@allianz/ng-aquila/breadcrumb';",
  ],
  id: 'nx-breadcrumb',
  metadata: { nestable: true },
};
