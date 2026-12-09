// url=<A1_FILE>?node-id=67735-61295
// source=projects/ng-aquila/src/accordion/accordion.ts
// component=NxAccordionDirective
/// <reference types="@figma/code-connect/figma-types-no-require" />
import type { ResultSection } from 'figma';
import figma from 'figma';

const instance = figma.selectedInstance;

// Large is the code default.
const size = instance.getEnum('Accordion Size', { M: 'm', L: undefined });

const isItem = (n: { type: string; name: string }) =>
  n.type === 'INSTANCE' && n.name.startsWith('Accordion Item');
const allItems = instance.findLayers(isItem, { traverseInstances: true });
// An accordion inside a panel writes its own items, so only the items of this accordion are kept.
const nestedIds = new Set(
  allItems.flatMap((item) =>
    item.type === 'INSTANCE'
      ? item
          .findLayers(isItem, { traverseInstances: true })
          .filter((inner) => inner.type === 'INSTANCE' && inner.id !== item.id)
          .map((inner) => (inner.type === 'INSTANCE' ? inner.id : ''))
      : [],
  ),
);
const items = allItems.filter((item) => item.type !== 'INSTANCE' || !nestedIds.has(item.id));

// The panel template starts at column 0, so its lines move into the accordion. A panel of the same size
// as the accordion leaves out its own size.
function indent(example: ResultSection[]) {
  return example.map((section) => {
    if (section.type !== 'CODE') {
      return section;
    }
    const code = size
      ? section.code.replace(`<nx-expansion-panel size="${size}"`, '<nx-expansion-panel')
      : section.code;
    return { ...section, code: code.replace(/\n/g, '\n  ') };
  });
}

const panels = items
  .map((item) => {
    if (item.type !== 'INSTANCE') {
      return figma.html`<!-- A layer in the accordion could not be read. -->`;
    }
    if (!item.hasCodeConnect()) {
      return figma.html`<!-- ${item.name} has no Code Connect yet. -->`;
    }
    const example = item.executeTemplate().example;
    return example?.length ? indent(example) : figma.html`<!-- ${item.name} could not be read. -->`;
  })
  .reduce<unknown>((all, panel, index) => (index ? figma.html`${all}\n  ${panel}` : panel), '');

// The "Show more" button of the Overflow variant is not part of the accordion in code, so it follows
// the accordion as a button of its own. It runs the first template found at or inside the Expand layer.
const [expand] = instance.getBoolean('Overflow')
  ? instance.findLayers((n) => n.type === 'INSTANCE' && n.name.startsWith('Expand'))
  : [];
const [expandButton] =
  expand?.type !== 'INSTANCE'
    ? []
    : expand.hasCodeConnect()
      ? [expand]
      : expand.findLayers((n) => n.type === 'INSTANCE' && n.hasCodeConnect(), {
          traverseInstances: true,
        });
const expandExample =
  expandButton?.type === 'INSTANCE' ? expandButton.executeTemplate().example : undefined;
const showMore = !expand
  ? ''
  : expandExample?.length
    ? figma.html`\n<!-- Add the function of the button yourself, for example to show more items. -->\n${expandExample}`
    : figma.html`\n<!-- The "Show more" button has no Code Connect yet. -->`;

export default {
  example: items.length
    ? figma.html`<nx-accordion${size ? ` size="${size}"` : ''}>
  ${panels}
</nx-accordion>${showMore}`
    : figma.html`<nx-accordion${size ? ` size="${size}"` : ''}>
  <!-- Could not find the items in Figma. -->
</nx-accordion>${showMore}`,
  imports: [
    "import { NxAccordionDirective, NxExpansionPanelComponent, NxExpansionPanelHeaderComponent, NxExpansionPanelTitleDirective } from '@allianz/ng-aquila/accordion';",
  ],
  id: 'nx-accordion',
  metadata: { nestable: true },
};
