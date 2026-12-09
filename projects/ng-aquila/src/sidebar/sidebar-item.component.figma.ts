// url=<A1_FILE>?node-id=71232-80627
// source=projects/ng-aquila/src/action/action.component.ts
// component=NxActionComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import type { InstanceHandle, ResultSection } from 'figma';
import figma from 'figma';

import { escapeText } from '../shared/escape-text.figma-helpers';

const instance = figma.selectedInstance;

function findPart(namePrefix: string) {
  const [found] = instance.findLayers(
    (node) => node.type === 'INSTANCE' && node.name.startsWith(namePrefix),
    { traverseInstances: true },
  );
  return found?.type === 'INSTANCE' ? (found as InstanceHandle) : undefined;
}

const label = instance.getString('Label Text').trim();
const selected = instance.getEnum('Selected', { True: true, False: false }) === true;

// Icon names are read from the icon template, like the plain button does.
const showIcon = instance.getBoolean('Icon');
const iconSwap = showIcon
  ? findPart('Side Navigation Icon')?.getInstanceSwap('Icon Name')
  : undefined;
const iconProp =
  iconSwap && iconSwap.type === 'INSTANCE' ? iconSwap.executeTemplate().metadata?.props?.name : '';
const iconName = typeof iconProp === 'string' && iconProp ? iconProp : undefined;
const icon = !showIcon
  ? ''
  : iconName
    ? `\n  <nx-icon nxActionIcon name="${iconName}" aria-hidden="true"></nx-icon>`
    : '\n  <!-- The icon name is not available. Use <nx-icon nxActionIcon name="…" aria-hidden="true"></nx-icon> -->';

// "Placeholder" only keeps the space of the arrow, so it is neither expandable nor expanded.
const showSublevel = instance.getBoolean('Sublevel Indicator');
const submenuPart = showSublevel ? findPart('Side Navigation Submenu Indicator') : undefined;
const submenu = submenuPart?.getEnum('Type', {
  Closed: 'closed',
  Opened: 'opened',
  Placeholder: 'placeholder',
});
const sublevelNote =
  showSublevel && !submenu
    ? '<!-- Could not find the sublevel indicator in Figma. Add expandable if the item has sublevels. -->\n'
    : '';
const expandable = submenu === 'closed' || submenu === 'opened';
const expanded = submenu === 'opened';
// A sub item is indented. The sidebar template reads this to build its tree.
const level = submenuPart?.getBoolean('Sublevel Indentation') ? 1 : 0;

// The indicator runs its own template (count or countless), and its lines move into the button.
const indicatorPart = instance.getBoolean('Indicator') ? findPart('Indicator Count') : undefined;
function indicatorInItem(example: ResultSection[]) {
  return example.map((section) =>
    section.type === 'CODE' ? { ...section, code: section.code.replace(/\n/g, '\n  ') } : section,
  );
}
// For a tree, the text of the indicator travels in the data: empty for a countless one, `…` when the
// indicator is on but cannot be read.
const overflow =
  indicatorPart?.getEnum('2+ Characters', { True: true, False: false }) === true &&
  indicatorPart.getBoolean('Overflow Suffix');
const indicatorText = !instance.getBoolean('Indicator')
  ? undefined
  : !indicatorPart
    ? '…'
    : indicatorPart.name.startsWith('Indicator Countless')
      ? ''
      : `${indicatorPart.getString('Text').trim()}${overflow ? '+' : ''}`;
const indicator = !instance.getBoolean('Indicator')
  ? ''
  : indicatorPart
    ? figma.html`\n  ${indicatorInItem(indicatorPart.executeTemplate().example)}`
    : '\n  <!-- Could not find the indicator in Figma. -->';

// Hover, Active and Focus are interaction states. Collapsed only follows the state of the sidebar.
export default {
  example: figma.html`${sublevelNote}<button nxAction type="button"${selected ? ' selected' : ''}${
    expandable ? ' expandable' : ''
  }${expanded ? ' expanded' : ''}>${icon}
  ${escapeText(label)}${indicator}
</button>`,
  // The same line for every item, so that the sidebar shows it only once when it lists several items.
  imports: [
    "import { NxActionComponent, NxActionIconDirective } from '@allianz/ng-aquila/action';",
    ...(showIcon ? ["import { NxIconComponent } from '@allianz/ng-aquila/icon';"] : []),
  ],
  id: 'nx-sidebar-item',
  // `kind` lets the sidebar tell an item from other templates, and the rest is what a tree is built from.
  metadata: {
    nestable: true,
    props: {
      kind: 'sidebar-item',
      label,
      iconName,
      selected,
      expandable,
      expanded,
      level,
      indicator: indicatorText,
      iconMissing: showIcon && !iconName,
      sublevelMissing: showSublevel && !submenu,
    },
  },
};
