// url=<A1_FILE>?node-id=3056-5435
// source=projects/ng-aquila/src/radio-toggle/radio-toggle.component.ts
// component=NxRadioToggleComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import type { ResultSection } from 'figma';
import figma from 'figma';

const instance = figma.selectedInstance;

const groupState = instance.getEnum('State', {
  Resting: undefined,
  'Resting Signal': 'signal',
  Disabled: 'disabled',
  'Read-Only': 'readonly',
});
const groupLocked = groupState === 'disabled' || groupState === 'readonly';
// Size M is the default.
const size = instance.getEnum('Size', { S: 's', M: undefined });

interface ButtonProps {
  kind: 'radio-toggle-button';
  hasIcon: boolean;
  example: string;
  lockedExample: string;
}

const slot = instance.getSlot('Slot');
let hasIcons = false;
const buttons: (string | ResultSection[])[] = (slot?.connectedInstances ?? []).map((node) => {
  const { example, metadata } = node.executeTemplate();
  const props = metadata?.props as ButtonProps | undefined;
  if (props?.kind !== 'radio-toggle-button') {
    return example;
  }
  hasIcons ||= props.hasIcon;
  return groupLocked ? props.lockedExample : props.example;
});
const content = buttons.length
  ? buttons.reduce((html, button) => figma.html`${html}\n  ${button}`, figma.html``)
  : figma.html`\n  ${slot}`;

const notes = [
  ...(buttons.length
    ? []
    : ['Could not find the items in Figma. Add one nx-radio-toggle-button per option.']),
  ...(groupState === 'signal'
    ? ['The error look comes from an invalid form control. Project the message as nx-error.']
    : []),
]
  .map((note) => `<!-- ${note} -->\n`)
  .join('');

const groupAttributes = `${size ? ` size="${size}"` : ''}${groupLocked ? ` ${groupState}` : ''} ariaLabel="…"`;
const errorLine = groupState === 'signal' ? '\n  <nx-error>…</nx-error>' : '';

export default {
  example: figma.html`${notes}<nx-radio-toggle${groupAttributes}>${content}${errorLine}
</nx-radio-toggle>`,
  imports: [
    "import { NxRadioToggleComponent, NxRadioToggleButtonComponent } from '@allianz/ng-aquila/radio-toggle';",
    ...(hasIcons ? ["import { NxIconComponent } from '@allianz/ng-aquila/icon';"] : []),
    ...(errorLine ? ["import { NxErrorComponent } from '@allianz/ng-aquila/base';"] : []),
  ],
  id: 'nx-radio-toggle',
  metadata: { nestable: true },
};
