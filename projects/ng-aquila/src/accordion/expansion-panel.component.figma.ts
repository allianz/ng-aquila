// url=<A1_FILE>?node-id=67735-60963
// source=projects/ng-aquila/src/accordion/expansion-panel.ts
// component=NxExpansionPanelComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import type { ResultSection } from 'figma';
import figma from 'figma';

import { escapeText } from '../shared/escape-text.figma-helpers';

const instance = figma.selectedInstance;

const headline = escapeText(instance.getString('Headline').trim());
// Large is the code default. The accordion sets the size for its panels, a single panel needs its own.
const size = instance.getEnum('Size', { M: 'm', L: undefined });
const expanded = instance.getEnum('Opened', { True: true, False: false }) === true;
// Hover and Active are interaction states.
const disabled =
  instance.getEnum('State', { Resting: false, Hover: false, Active: false, Disabled: true }) ===
  true;

// Icon names are read from the icon template, like the plain button does.
const showIcon = instance.getBoolean('Icon');
const iconSwap = showIcon ? instance.getInstanceSwap('Icon Name') : undefined;
const iconTemplate =
  iconSwap && iconSwap.type === 'INSTANCE' ? iconSwap.executeTemplate() : undefined;
const iconProp = iconTemplate?.metadata?.props?.name;
const iconName = typeof iconProp === 'string' ? iconProp : undefined;
const icon = iconName
  ? `<nx-icon name="${iconName}" size="s" aria-hidden="true"></nx-icon>\n      `
  : '<!-- The icon name is not available. Use <nx-icon name="…" size="s" aria-hidden="true"></nx-icon> -->\n      ';

// The slot has no property of its own, so its layers are read. Text becomes a paragraph, and
// components run their own templates.
const overridden = instance.findLayers((n) =>
  n.__containingSlotName__ !== undefined
    ? n.type === 'INSTANCE' || n.type === 'TEXT'
    : n.type === 'TEXT' && n.name !== 'Title',
);
// Unchanged default content of the slot belongs to the component, so it is only found inside it.
const slotLayers = overridden.length
  ? overridden
  : instance.findLayers(
      (n) => n.type === 'TEXT' && n.name !== 'Title' && n.__containingSlotName__ !== undefined,
      { traverseInstances: true },
    );

// The templates of the content start at column 0, so their lines move into the panel.
function indent(example: ResultSection[]) {
  return example.map((section) =>
    section.type === 'CODE' ? { ...section, code: section.code.replace(/\n/g, '\n  ') } : section,
  );
}

const content = slotLayers
  .map((layer) => {
    if (layer.type === 'TEXT') {
      return figma.html`<p nxCopytext="normal">${escapeText(layer.textContent.trim())}</p>`;
    }
    if (layer.type !== 'INSTANCE') {
      return figma.html`<!-- A layer in the panel could not be read. -->`;
    }
    // A wrapper without a template, like an action, runs the first component inside that has one.
    const [inner] = layer.hasCodeConnect()
      ? [layer]
      : layer
          .findLayers((n) => n.type === 'INSTANCE' && n.hasCodeConnect(), {
            traverseInstances: true,
          })
          .slice(0, 1);
    if (inner?.type !== 'INSTANCE') {
      return figma.html`<!-- ${layer.name} has no Code Connect yet. -->`;
    }
    const example = inner.executeTemplate().example;
    return example?.length
      ? indent(example)
      : figma.html`<!-- ${layer.name} could not be read. -->`;
  })
  .reduce<unknown>(
    (all, part, index) => (index ? figma.html`${all}\n  ${part}` : part),
    '<!-- content of the panel -->',
  );
const hasText = slotLayers.some((layer) => layer.type === 'TEXT');

export default {
  example: figma.html`<nx-expansion-panel${size ? ` size="${size}"` : ''}${expanded ? ' [expanded]="true"' : ''}${disabled ? ' disabled' : ''}>
  <nx-expansion-panel-header>
    <nx-expansion-panel-title>
      ${showIcon ? icon : ''}${headline}
    </nx-expansion-panel-title>
  </nx-expansion-panel-header>
  ${content}
</nx-expansion-panel>`,
  imports: [
    "import { NxAccordionDirective, NxExpansionPanelComponent, NxExpansionPanelHeaderComponent, NxExpansionPanelTitleDirective } from '@allianz/ng-aquila/accordion';",
    ...(hasText ? ["import { NxCopytextComponent } from '@allianz/ng-aquila/copytext';"] : []),
    ...(showIcon ? ["import { NxIconComponent } from '@allianz/ng-aquila/icon';"] : []),
  ],
  id: 'nx-expansion-panel',
  metadata: { nestable: true },
};
