// url=<A1_FILE>?node-id=24-689
// source=projects/ng-aquila/src/tabs/tab.ts
// component=NxTabComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import type { ResultSection } from 'figma';
import figma from 'figma';

const instance = figma.selectedInstance;

function escape(text: string) {
  return text.replace(/"/g, '&quot;');
}
// Text in an Angular template must not start interpolation, block syntax or a tag.
const textEntities: { [key: string]: string } = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '@': '&#64;',
  '{': '&#123;',
  '}': '&#125;',
};
function escapeText(text: string) {
  return text.replace(/[&<>@{}]/g, (char) => textEntities[char]);
}

const label = instance.getString('Label Text').trim();
// Which tab is open is set with `selectedIndex` on the tab group, so the group reads it from the props.
const selected = instance.getEnum('Selected', { True: true, False: false }) === true;
// Hover and Active are interaction states.
const disabled =
  instance.getEnum('State', { Resting: false, Hover: false, Active: false, Disabled: true }) ===
  true;
const closable = instance.getBoolean('Closeable');

// Icon names are read from the icon template, like the plain button does.
const iconSwap = instance.getBoolean('Icon') ? instance.getInstanceSwap('Icon Name') : undefined;
const iconTemplate =
  iconSwap && iconSwap.type === 'INSTANCE' ? iconSwap.executeTemplate() : undefined;
const iconProp = iconTemplate?.metadata?.props?.name;
const showIcon = instance.getBoolean('Icon');
const iconName = typeof iconProp === 'string' ? iconProp : undefined;

const showIndicator = instance.getBoolean('Indicator');
const [indicatorPart] = showIndicator
  ? instance.findLayers((n) => n.type === 'INSTANCE' && n.name.startsWith('Indicator Count'), {
      traverseInstances: true,
    })
  : [];
// The icon and indicator templates start at column 0, so their lines move into the label template.
function indentInLabel(example: ResultSection[], transform = (code: string) => code) {
  return example.map((section) =>
    section.type === 'CODE'
      ? { ...section, code: transform(section.code).replace(/\n/g, '\n    ') }
      : section,
  );
}
// The indicator template does not know it sits in a tab label, so `position` is added to it.
function indicatorInLabel(example: ResultSection[]) {
  return indentInLabel(example, (code) =>
    code.replace('<nx-indicator', '<nx-indicator position="top-end"'),
  );
}
const iconTag = (name: string) =>
  `<nx-icon name="${escape(name)}" size="s" aria-hidden="true"></nx-icon>`;
// An icon template without a code name writes its own comment, so only the tag is added after it.
const iconExplainsItself = !!iconTemplate && 'name' in (iconTemplate.metadata?.props ?? {});
const icon = iconName
  ? figma.html`\n    ${iconTag(iconName)}`
  : iconTemplate && iconExplainsItself
    ? figma.html`\n    ${indentInLabel(iconTemplate.example)}\n    ${iconTag('…')}`
    : figma.html`\n    <!-- The icon name is not available. Use ${iconTag('…')} -->${
        iconTemplate ? figma.html`\n    ${indentInLabel(iconTemplate.example)}` : ''
      }`;
const indicator =
  indicatorPart?.type === 'INSTANCE'
    ? figma.html`\n    ${indicatorInLabel(indicatorPart.executeTemplate().example)}`
    : '\n    <!-- Could not find the indicator in Figma. -->';

// An icon or an indicator needs a label template. `label` stays, the close button and its announcement read it.
const hasLabelTemplate = showIcon || showIndicator;
const attributes = ` label="${escape(label)}"${closable ? ' closable' : ''}${disabled ? ' disabled' : ''}`;
const labelTemplate = hasLabelTemplate
  ? figma.html`\n  <ng-template nxTabLabel>${
      showIcon ? icon : ''
    }\n    ${escapeText(label)}${showIndicator ? indicator : ''}\n  </ng-template>`
  : '';

export default {
  example: figma.html`<nx-tab${attributes}>${labelTemplate}
  <!-- content of the tab -->
</nx-tab>`,
  // One name per line: the tab group shows the imports of every tab, and only identical lines are merged.
  // The indicator template brings its own import.
  imports: [
    "import { NxTabComponent } from '@allianz/ng-aquila/tabs';",
    ...(hasLabelTemplate ? ["import { NxTabLabelDirective } from '@allianz/ng-aquila/tabs';"] : []),
    ...(showIcon ? ["import { NxIconComponent } from '@allianz/ng-aquila/icon';"] : []),
  ],
  id: 'nx-tab',
  metadata: { nestable: true, props: { selected } },
};
