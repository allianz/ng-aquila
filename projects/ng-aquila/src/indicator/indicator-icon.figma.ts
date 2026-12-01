// url=<A1_FILE>?node-id=66178-60039
// source=projects/ng-aquila/src/indicator/indicator.component.ts
// component=NxIndicatorComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import figma from 'figma';

const instance = figma.selectedInstance;

const size = instance.getEnum('Size', {
  S: 's',
  M: undefined,
  L: 'l',
  '800': '800',
  '1000': '1000',
  '1200': '1200',
  '1400': '1400',
  '1600': '1600',
  '1800': '1800',
  '2000': '2000',
});
const sizeNote = size === 'l' ? '<!-- Size "L" is not available in code yet -->\n' : '';
// Figma sets the color with the Signal Type variable mode, which templates cannot read.
const typeNote =
  '<!-- Set type="warning | positive | info" if the Signal Type variable mode is not Critical. -->\n';

// The indicator sizes a projected icon itself, so only the name is read from the icon template.
const iconSwap = instance.getInstanceSwap('Icon Name');
const iconName =
  iconSwap?.type === 'INSTANCE' ? iconSwap.executeTemplate().metadata?.props?.name : undefined;
const icon =
  typeof iconName === 'string'
    ? `<nx-icon name="${iconName}" aria-hidden="true"></nx-icon>`
    : '<!-- The icon name is not available. -->\n  <nx-icon name="…" aria-hidden="true"></nx-icon>';

export default {
  example: figma.html`${typeNote}${sizeNote}<nx-indicator${size && size !== 'l' ? ` size="${size}"` : ''}>
  ${icon}
</nx-indicator>`,
  imports: [
    "import { NxIndicatorComponent } from '@allianz/ng-aquila/indicator';",
    "import { NxIconComponent } from '@allianz/ng-aquila/icon';",
  ],
  id: 'nx-indicator-icon',
  metadata: { nestable: true, props: { icon } },
};
