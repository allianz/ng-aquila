// url=<A1_FILE>?node-id=24-728
// source=projects/ng-aquila/src/tabs/tab-group.ts
// component=NxTabGroupComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import type { ResultSection } from 'figma';
import figma from 'figma';

const instance = figma.selectedInstance;

// `getSlot()` only returns a marker, so the tab items are read from the slot content and each one runs
// the tab template. The Overflow variant only shows scroll hints, which the code adds by itself.
const items = instance.findLayers((n) => n.type === 'INSTANCE' && n.name.startsWith('Tab Item'), {
  traverseInstances: true,
});
// An unpublished or older tab template returns no props. The tab keeps its place, so `selectedIndex` still counts it.
const results = items.map((item) => {
  const tab = item.type === 'INSTANCE' ? item.executeTemplate() : undefined;
  return tab?.metadata?.props ? tab : undefined;
});
const tabs = results.filter((tab): tab is NonNullable<typeof tab> => !!tab);

// The tab template starts at column 0, so its lines move into the group.
function indent(example: ResultSection[]) {
  return example.map((section) =>
    section.type === 'CODE' ? { ...section, code: section.code.replace(/\n/g, '\n  ') } : section,
  );
}

const selectedIndex = results.findIndex((tab) => tab?.metadata?.props?.selected === true);
const tabsExample = results
  .map((tab) => (tab ? indent(tab.example) : figma.html`<!-- Could not read this tab. -->`))
  .reduce<unknown>(
    (all, example, index) => (index ? figma.html`${all}\n  ${example}` : example),
    '',
  );

const note = !items.length
  ? '<!-- Could not find the tab items in Figma. This snippet may be incomplete. -->\n'
  : tabs.length < items.length
    ? `<!-- Could not read ${items.length - tabs.length} of ${items.length} tabs. This snippet may be incomplete. -->\n`
    : '';

export default {
  example: tabs.length
    ? figma.html`${note}<nx-tab-group${selectedIndex > 0 ? ` selectedIndex="${selectedIndex}"` : ''}>
  ${tabsExample}
</nx-tab-group>`
    : figma.html`${note}<nx-tab-group>
  ${instance.getSlot('Tab Container')}
</nx-tab-group>`,
  imports: ["import { NxTabGroupComponent } from '@allianz/ng-aquila/tabs';"],
  id: 'nx-tab-group',
  metadata: { nestable: true },
};
