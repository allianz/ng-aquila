// url=<A1_FILE>?node-id=28345-2106
// source=projects/ng-aquila/src/sidebar/sidebar.component.ts
// component=NxSidebarComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import type { InstanceHandle, ResultSection } from 'figma';
import figma from 'figma';

import { escapeText } from '../shared/escape-text.figma-helpers';

const instance = figma.selectedInstance;

const collapsed = instance.getEnum('Collapsed', { True: true, False: false }) === true;
const showFooter = instance.getBoolean('Footer');
const showFooterSlot = showFooter && instance.getBoolean('Footer Slot');
const collapsible = showFooter && instance.getBoolean('Collapsible');

// Moves the lines of a nested snippet, which starts at column 0, to the indentation of its slot.
function indentExample(example: ResultSection[], indent: string) {
  return example.map((section) =>
    section.type === 'CODE'
      ? { ...section, code: section.code.replace(/\n/g, `\n${indent}`) }
      : section,
  );
}

function slotItems(slotName: string) {
  return instance.findLayers((n) => n.__containingSlotName__?.startsWith(slotName) === true);
}
type Layer = ReturnType<typeof slotItems>[number];

function joinLines(parts: unknown[], indent: string) {
  return parts.reduce<unknown>(
    (all, part, index) => (index ? figma.html`${all}\n${indent}${part}` : part),
    '',
  );
}

// Every instance in a slot runs its own template when it has Code Connect, a text layer becomes a
// `span`, and anything else leaves a comment.
function renderLayer(layer: Layer, indent: string) {
  if (layer.type === 'INSTANCE') {
    if (!layer.hasCodeConnect()) {
      return `<!-- ${layer.name} has no Code Connect yet. -->`;
    }
    const example = templateOf(layer)?.example;
    return example ? indentExample(example, indent) : `<!-- ${layer.name} could not be read. -->`;
  }
  return layer.type === 'TEXT'
    ? `<span>${escapeText(layer.textContent)}</span>`
    : '<!-- A layer in this slot could not be read. -->';
}

// `getSlot()` only returns a marker, so an empty result falls back to it.
function slotContent(slotName: string, indent: string) {
  const layers = slotItems(slotName);
  return layers.length
    ? joinLines(
        layers.map((layer) => renderLayer(layer, indent)),
        indent,
      )
    : instance.getSlot(slotName);
}

// A template runs once per layer. The sidebar tells its parts apart by the `kind` they export.
const results = new Map<Layer, ReturnType<InstanceHandle['executeTemplate']>>();
function templateOf(layer: Layer) {
  if (layer.type !== 'INSTANCE' || !layer.hasCodeConnect()) {
    return undefined;
  }
  let result = results.get(layer);
  if (!result) {
    result = layer.executeTemplate();
    results.set(layer, result);
  }
  return result;
}
function propsOf(layer: Layer) {
  return templateOf(layer)?.metadata?.props as { [key: string]: unknown } | undefined;
}

// What the item template exports. Sub items are indented and expandable items have sub items, which
// the code builds from the data of an `nx-tree`, not from the markup.
interface ItemProps {
  kind: 'sidebar-item';
  label: string;
  iconName?: string;
  selected: boolean;
  expandable: boolean;
  expanded: boolean;
  level: number;
  indicator?: string;
  iconMissing: boolean;
  sublevelMissing: boolean;
}
function itemProps(layer: Layer) {
  const props = propsOf(layer);
  return props?.kind === 'sidebar-item' ? (props as unknown as ItemProps) : undefined;
}

interface TreeNode {
  props: ItemProps;
  children: TreeNode[];
}
function quote(text: string) {
  return text.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}
function treeData(items: ItemProps[]) {
  const roots: TreeNode[] = [];
  for (const props of items) {
    const node = { props, children: [] };
    if (props.level > 0 && roots.length) {
      roots[roots.length - 1].children.push(node);
    } else {
      roots.push(node);
    }
  }
  const text = (node: TreeNode): string => {
    const {
      label,
      iconName,
      iconMissing,
      selected,
      expandable,
      sublevelMissing,
      expanded,
      indicator,
    } = node.props;
    // An empty `children` array is not expandable, so a placeholder child stands in for the real ones.
    const children = node.children.length
      ? `, children: [${node.children.map(text).join(', ')}]`
      : expandable || sublevelMissing
        ? ", children: [{ label: '…' }]"
        : '';
    // An icon that is on but has no name gets a placeholder, which the developer replaces.
    const icon = iconName ? `, icon: '${iconName}'` : iconMissing ? ", icon: '…'" : '';
    return `{ label: '${quote(label)}'${icon}${selected ? ', selected: true' : ''}${indicator !== undefined ? `, indicator: '${quote(indicator)}'` : ''}${expanded ? ', expanded: true' : ''}${children} }`;
  };
  return `[${roots.map(text).join(', ')}]`;
}

let usesTree = false;
let usesIndicator = false;
let treeCount = 0;
function treeMarkup(items: ItemProps[], indent: string) {
  usesTree = true;
  // Every tree needs its own data source and tree control, or they would show the same data.
  treeCount += 1;
  const suffix = treeCount > 1 ? String(treeCount) : '';
  const withIndicator = items.some(({ indicator }) => indicator !== undefined);
  usesIndicator ||= withIndicator;
  // The indicator is only part of the node definitions when an item has one.
  const indicatorLines = withIndicator
    ? [
        '      @if (node.indicator !== undefined) {',
        '        <nx-indicator>{{ node.indicator }}</nx-indicator>',
        '      }',
      ]
    : [];
  const lines = [
    `<!-- Tree data: ${treeData(items)}. Set up the data source, the tree control and hasChild for it.${
      items.some(({ expanded }) => expanded)
        ? ' Nodes with expanded: true are open in Figma, open them with treeControl.expand(node).'
        : ''
    } -->`,
    `<nx-tree [dataSource]="dataSource${suffix}" [treeControl]="treeControl${suffix}">`,
    '  <nx-tree-node *nxTreeNodeDef="let node">',
    '    <button nxAction nxTreeNodePadding nxTreeNodeActionItem type="button" [selected]="node.selected">',
    '      @if (node.icon) {',
    '        <nx-icon nxActionIcon [name]="node.icon" aria-hidden="true"></nx-icon>',
    '      }',
    '      {{ node.label }}',
    ...indicatorLines,
    '    </button>',
    '  </nx-tree-node>',
    '  <nx-tree-node *nxTreeNodeDef="let node; when: hasChild">',
    `    <button nxAction nxTreeNodeToggle nxTreeNodeActionItem nxTreeNodePadding expandable [expanded]="treeControl${suffix}.isExpanded(node)" [selected]="node.selected" type="button">`,
    '      @if (node.icon) {',
    '        <nx-icon nxActionIcon [name]="node.icon" aria-hidden="true"></nx-icon>',
    '      }',
    '      {{ node.label }}',
    ...indicatorLines,
    '    </button>',
    '  </nx-tree-node>',
    '</nx-tree>',
  ];
  return lines.join(`\n${indent}`);
}

// A run of items becomes a tree as soon as one of them has sub items or is a sub item.
function renderLayers(layers: Layer[], indent: string) {
  const out: unknown[] = [];
  let run: { layer: Layer; props: ItemProps }[] = [];
  const flush = () => {
    if (run.length && run.some(({ props }) => props.expandable || props.level > 0)) {
      out.push(
        treeMarkup(
          run.map(({ props }) => props),
          indent,
        ),
      );
    } else {
      run.forEach(({ layer }) => out.push(renderLayer(layer, indent)));
    }
    run = [];
  };
  for (const layer of layers) {
    const props = itemProps(layer);
    if (props) {
      run.push({ layer, props });
    } else {
      flush();
      out.push(renderLayer(layer, indent));
    }
  }
  flush();
  return out;
}

// In Figma a section header is a sibling of the items below it, in code the group wraps them. So the
// items after a header go into an `nx-sidebar-group` until the next header or divider.
let usesGroup = false;
function navigationContent(indent: string) {
  const layers = slotItems('Navigation Slot');
  if (!layers.length) {
    return instance.getSlot('Navigation Slot');
  }
  const out: unknown[] = [];
  let pending: Layer[] = [];
  let group: { label: string; layers: Layer[] } | undefined;
  const closeGroup = () => {
    if (!group) {
      return;
    }
    const label = group.label.replace(/"/g, '&quot;');
    const children = renderLayers(group.layers, `${indent}  `);
    out.push(
      children.length
        ? figma.html`<nx-sidebar-group label="${label}">\n${indent}  ${joinLines(children, `${indent}  `)}\n${indent}</nx-sidebar-group>`
        : `<nx-sidebar-group label="${label}"></nx-sidebar-group>`,
    );
    group = undefined;
  };
  const flushPending = () => {
    out.push(...renderLayers(pending, indent));
    pending = [];
  };
  for (const layer of layers) {
    const props = propsOf(layer);
    if (props?.kind === 'sidebar-section-header') {
      closeGroup();
      flushPending();
      usesGroup = true;
      group = { label: String(props.label ?? ''), layers: [] };
      continue;
    }
    if (props?.kind === 'sidebar-section-divider') {
      closeGroup();
    }
    (group ? group.layers : pending).push(layer);
  }
  closeGroup();
  flushPending();
  return joinLines(out, indent);
}
const navigation = navigationContent('  ');

// `open` is not an input: the sidebar is closed with its `close()` method, as in the docs.
const collapsedNote = collapsed
  ? '<!-- A collapsed sidebar is set with the close() method of the sidebar, not with an attribute. -->\n'
  : '';

const footer = showFooter
  ? figma.html`
  <nx-sidebar-footer>${
    showFooterSlot
      ? figma.html`
    ${slotContent('Footer Slot Content', '    ')}`
      : ''
  }${
    collapsible
      ? `
    <button nxSidebarToggle aria-label="Toggle sidebar" type="button"></button>`
      : ''
  }
  </nx-sidebar-footer>`
  : '';

export default {
  example: figma.html`${collapsedNote}<nx-sidebar>
  ${navigation}${footer}
</nx-sidebar>`,
  imports: [
    `import { ${[
      'NxSidebarComponent',
      ...(usesGroup ? ['NxSidebarGroupComponent'] : []),
      ...(showFooter ? ['NxSidebarFooterComponent'] : []),
      ...(collapsible ? ['NxSidebarToggleComponent'] : []),
    ].join(', ')} } from '@allianz/ng-aquila/sidebar';`,
    // The items of a tree are not run through their templates, so their imports are added here.
    ...(usesTree
      ? [
          "import { NxActionComponent, NxActionIconDirective } from '@allianz/ng-aquila/action';",
          "import { NxIconComponent } from '@allianz/ng-aquila/icon';",
          ...(usesIndicator
            ? ["import { NxIndicatorComponent } from '@allianz/ng-aquila/indicator';"]
            : []),
          "import { NxTreeComponent, NxTreeNodeComponent, NxTreeNodeDefDirective, NxTreeNodePaddingDirective, NxTreeNodeActionItem, NxTreeNodeToggleDirective } from '@allianz/ng-aquila/tree';",
        ]
      : []),
  ],
  id: 'nx-sidebar',
  metadata: { nestable: true },
};
