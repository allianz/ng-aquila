// url=<A1_FILE>?node-id=28120-23824
// source=projects/ng-aquila/src/toolbar/toolbar.component.ts
// component=NxToolbarComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import type { ResultSection } from 'figma';
import figma from 'figma';

import { escapeText } from '../shared/escape-text.figma-helpers';

const instance = figma.selectedInstance;

const showStart = instance.getBoolean('Slot Start');
const showEnd = instance.getBoolean('Slot End');

// Moves the lines of a nested snippet, which starts at column 0, to the indentation of its slot.
function indentExample(example: ResultSection[], indent: string) {
  return example.map((section) =>
    section.type === 'CODE'
      ? { ...section, code: section.code.replace(/\n/g, `\n${indent}`) }
      : section,
  );
}

// `getSlot()` only returns a marker. Every instance in the slot runs its own template when it has
// Code Connect, or has one right inside it, a text layer becomes a `span`, and anything else leaves a
// comment.
function slotContent(slotName: string, indent: string) {
  const items = instance.findLayers((n) => n.__containingSlotName__?.startsWith(slotName) === true);
  if (!items.length) {
    return instance.getSlot(slotName);
  }
  return items
    .map((item) => {
      if (item.type === 'INSTANCE') {
        // A component without a template, like Expand, runs the component inside it that has one.
        const [source] = item.hasCodeConnect()
          ? [item]
          : item.findLayers((n) => n.type === 'INSTANCE' && n.hasCodeConnect());
        return source?.type === 'INSTANCE'
          ? indentExample(source.executeTemplate().example, indent)
          : `<!-- ${item.name} has no Code Connect yet. -->`;
      }
      return item.type === 'TEXT'
        ? `<span>${escapeText(item.textContent)}</span>`
        : '<!-- A layer in this slot could not be read. -->';
    })
    .reduce<unknown>(
      (all, content, index) => (index ? figma.html`${all}\n${indent}${content}` : content),
      '',
    );
}

// `nx-toolbar` only lays its content out in a row. The end content is grouped in a wrapper and pushed
// to the end by the developer, like in the docs examples, so the comment sits with the wrapper.
export default {
  example: figma.html`<nx-toolbar>${
    showStart
      ? figma.html`
  ${slotContent('Slot Start Content', '  ')}`
      : ''
  }${
    showEnd
      ? figma.html`
  <!-- nx-toolbar does not position its content. Style this wrapper to push the end content to the end, for example with display: flex, align-items: center, gap and margin-left: auto. -->
  <div>
    ${slotContent('Slot End Content', '    ')}
  </div>`
      : ''
  }
</nx-toolbar>`,
  imports: ["import { NxToolbarComponent } from '@allianz/ng-aquila/toolbar';"],
  id: 'nx-toolbar',
  metadata: { nestable: true },
};
