// url=<A1_FILE>?node-id=70069-69949
// source=projects/ng-aquila/src/context-menu/context-menu.component.ts
// component=NxContextMenuComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import type { InstanceHandle, ResultSection, TemplateStringResult } from 'figma';
import figma from 'figma';

const instance = figma.selectedInstance;

function findParts(parent: InstanceHandle, namePrefix: string) {
  return parent
    .findLayers((node) => node.type === 'INSTANCE' && node.name.startsWith(namePrefix), {
      traverseInstances: true,
    })
    .filter((node): node is InstanceHandle => node.type === 'INSTANCE');
}
function escape(text: string) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
}
// Nested templates start at column 0, so their later lines move to the column they are placed at.
function indent(example: ResultSection[], by: string): ResultSection[] {
  return example.map((section) =>
    section.type === 'CODE'
      ? { ...section, code: section.code.replace(/\n/g, `\n${by}`) }
      : section,
  );
}
function join(parts: TemplateStringResult[], separator: string): TemplateStringResult {
  return parts.reduce(
    (all, part, index) => (index ? figma.html`${all}${separator}${part}` : part),
    figma.html``,
  );
}

const rowPrefixes = ['Context Menu Item', 'Context Menu Section Header', 'Context Menu Divider'];
const rows = instance
  .findLayers(
    (node) =>
      node.type === 'INSTANCE' && rowPrefixes.some((prefix) => node.name.startsWith(prefix)),
    { traverseInstances: true },
  )
  .filter((node): node is InstanceHandle => node.type === 'INSTANCE');
const items = rows.filter((row) => row.name.startsWith('Context Menu Item'));
const submenuCount = items.filter((item) => item.getString('Type') === 'Submenu Indicator').length;
const notes = new Set<string>();
let usesIcon = false;
let usesIndicator = false;
let submenuIndex = 0;

function selection(item: InstanceHandle, type: string) {
  if (type.includes('Checkbox')) {
    const [checkbox] = findParts(item, 'Checkbox');
    return {
      mode: 'multi',
      selected: checkbox?.getString('Checked') === 'True',
      found: !!checkbox,
    };
  }
  if (type.includes('Radio Button')) {
    const [radio] = findParts(item, 'Radio Button');
    return { mode: 'single', selected: radio?.getString('Selected') === 'True', found: !!radio };
  }
  return undefined;
}

function icon(item: InstanceHandle, by: string) {
  if (!item.getBoolean('Icon Capability') || !item.getBoolean('Icon')) {
    return undefined;
  }
  const swap = item.getInstanceSwap('↪️ Icon');
  const template = swap?.type === 'INSTANCE' ? swap.executeTemplate() : undefined;
  if (!template) {
    return figma.html`<!-- Could not find the icon in Figma. -->`;
  }
  usesIcon = true;
  // The icon template writes its own comment for icons without a code name; without a template, Figma shows its placeholder.
  const note =
    template.metadata?.props && 'name' in template.metadata.props
      ? ''
      : `<!-- The icon name is not available. Use <nx-icon name="…" aria-hidden="true"></nx-icon> -->\n${by}`;
  return figma.html`${note}${indent(template.example, by)}`;
}

// The indicator templates have no position or label, which the menu item needs.
function placeIndicator(example: ResultSection[]): ResultSection[] {
  return example.map((section) =>
    section.type === 'CODE'
      ? {
          ...section,
          code: section.code.replace(
            '<nx-indicator',
            '<nx-indicator position="top-end" aria-label="…"',
          ),
        }
      : section,
  );
}

function indicator(item: InstanceHandle, by: string) {
  if (!item.getBoolean('Indicator')) {
    return undefined;
  }
  const [atom] = findParts(item, 'Context Menu Indicator');
  const [part] = atom
    ? findParts(atom, 'Indicator Count').concat(findParts(atom, 'Indicator Countless'))
    : [];
  if (!part) {
    return figma.html`<!-- Could not find the indicator in Figma. -->`;
  }
  usesIndicator = true;
  return figma.html`${indent(placeIndicator(part.executeTemplate().example), by)}`;
}

function renderItem(item: InstanceHandle, pad: string) {
  const type = item.getString('Type');
  const label = escape(item.getString('Label').trim());
  if (type.includes('Lab')) {
    notes.add('Shortcuts and dragging are not available in code.');
  }
  const select = selection(item, type);
  if (select && !select.found) {
    notes.add('Could not find the checkbox or radio button of some items in Figma.');
  }
  let submenu = '';
  if (type === 'Submenu Indicator') {
    submenuIndex++;
    submenu = ` [nxContextMenuTriggerFor]="subMenu${submenuCount > 1 ? submenuIndex : ''}"`;
  }
  const attributes = `${select ? ` selectable="${select.mode}"` : ''}${
    select?.selected ? ' selected' : ''
  }${select?.mode === 'multi' ? ' disableCloseOnSelect' : ''}${submenu}${
    item.getString('State') === 'Disabled' ? ' disabled' : ''
  }`;
  const leading = icon(item, `${pad}  `);
  const badge = indicator(item, `${pad}    `);
  const content = badge
    ? figma.html`<span>
${pad}    ${label}
${pad}    ${badge}
${pad}  </span>`
    : label;
  return figma.html`<button nxContextMenuItem${attributes} type="button">${
    leading ? figma.html`\n${pad}  ${leading}` : ''
  }
${pad}  ${content}
${pad}</button>`;
}

type Group = { kind: 'group'; label: string; items: InstanceHandle[] };
type Block = { kind: 'item'; item: InstanceHandle } | { kind: 'divider' } | Group;

const hasDivider = rows.some((row) => row.name.startsWith('Context Menu Divider'));
// The checkbox items of the multi-selectable example sit in a group without a section header.
const checkboxesOnly =
  items.length > 0 &&
  rows.length === items.length &&
  items.every((item) => item.getString('Type').includes('Checkbox'));

// Figma lays the rows out flat. A section header, or a divider anywhere in the menu, makes each run of items up to the next header or divider a group.
const blocks: Block[] = [];
let openGroup: Group | undefined;
for (const row of rows) {
  if (row.name.startsWith('Context Menu Section Header')) {
    openGroup = { kind: 'group', label: row.getString('Label').trim(), items: [] };
    blocks.push(openGroup);
  } else if (row.name.startsWith('Context Menu Divider')) {
    openGroup = undefined;
    blocks.push({ kind: 'divider' });
  } else {
    if (!openGroup && (hasDivider || checkboxesOnly)) {
      openGroup = { kind: 'group', label: '', items: [] };
      blocks.push(openGroup);
    }
    if (openGroup) {
      openGroup.items.push(row);
    } else {
      blocks.push({ kind: 'item', item: row });
    }
  }
}

const usesGroup = blocks.some((block) => block.kind === 'group');

function renderBlock(block: Block): TemplateStringResult {
  if (block.kind === 'divider') {
    return figma.html`<nx-divider></nx-divider>`;
  }
  if (block.kind === 'item') {
    return renderItem(block.item, '  ');
  }
  const label = block.label ? ` label="${escape(block.label)}"` : '';
  if (!block.items.length) {
    return figma.html`<nx-context-menu-group${label}></nx-context-menu-group>`;
  }
  return figma.html`<nx-context-menu-group${label}>
    ${join(
      block.items.map((item) => renderItem(item, '    ')),
      '\n    ',
    )}
  </nx-context-menu-group>`;
}

const body = join(blocks.map(renderBlock), '\n  ');

if (!items.length) {
  notes.add(
    'Could not find Context Menu Item in Figma. Add <button nxContextMenuItem type="button">…</button>.',
  );
}
// The sub menu is a neighbouring Context Menu in Figma, outside this instance, so only its place in the code is shown.
const subMenus = Array.from(
  { length: submenuCount },
  (_, index) => `

<nx-context-menu #subMenu${submenuCount > 1 ? index + 1 : ''}="nxContextMenu">
  <!-- Items of the neighbouring Context Menu in Figma -->
  <button nxContextMenuItem type="button">…</button>
</nx-context-menu>`,
).join('');
const noteLines = [...notes].map((note) => `<!-- ${note} -->\n`).join('');

const contextMenuImports = [
  'NxContextMenuComponent',
  ...(usesGroup ? ['NxContextMenuGroupComponent'] : []),
  'NxContextMenuItemComponent',
  'NxContextMenuTriggerDirective',
];

export default {
  example: figma.html`${noteLines}<nx-context-menu #menu="nxContextMenu">
  ${body}
</nx-context-menu>${subMenus}

<!-- Add [nxContextMenuTriggerFor]="menu" to the element that opens the menu. -->`,
  imports: [
    `import { ${contextMenuImports.join(', ')} } from '@allianz/ng-aquila/context-menu';`,
    ...(usesIcon ? ["import { NxIconComponent } from '@allianz/ng-aquila/icon';"] : []),
    ...(usesIndicator
      ? ["import { NxIndicatorComponent } from '@allianz/ng-aquila/indicator';"]
      : []),
  ],
  id: 'nx-context-menu',
  metadata: { nestable: true },
};
