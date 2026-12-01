// url=<A1_FILE>?node-id=3056-5344
// source=projects/ng-aquila/src/radio-toggle/radio-toggle-button.component.ts
// component=NxRadioToggleButtonComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import figma from 'figma';

const instance = figma.selectedInstance;

function escape(text: string) {
  return text.replace(/"/g, '&quot;');
}
// In element text, `<` opens a tag, `{` `}` start interpolation and `@` starts block syntax.
const textEntities: { [key: string]: string } = {
  '<': '&lt;',
  '>': '&gt;',
  '{': '&#123;',
  '}': '&#125;',
  '@': '&#64;',
};
function escapeText(text: string) {
  return text.replace(/[<>@{}]/g, (char) => textEntities[char]);
}

const label = instance.getString('Label').trim();
const icon = instance.getEnum('Icon', { None: undefined, Before: 'before', Only: 'only' });
const selected = instance.getEnum('Selected', { True: true, False: false });
const isSmall = instance.getEnum('Size', { S: true, M: false });
const state = instance.getEnum('State', {
  Resting: undefined,
  'Resting Signal': undefined,
  Hover: undefined,
  'Hover Signal': undefined,
  Active: undefined,
  'Active Signal': undefined,
  Disabled: 'disabled',
  'Read-Only': 'readonly',
});

const iconSwap = icon ? instance.getInstanceSwap('Icon Name') : undefined;
const iconProp =
  iconSwap?.type === 'INSTANCE' ? iconSwap.executeTemplate().metadata?.props?.name : undefined;
const iconName = typeof iconProp === 'string' ? iconProp : '…';

const attributes = `value="${escape(label)}"${selected ? ' [selected]="true"' : ''}`;
const ariaLabel = icon === 'only' ? ` ariaLabel="${escape(label)}"` : '';
const iconLine = icon ? `\n  <nx-icon name="${iconName}" aria-hidden="true"></nx-icon>` : '';
const content =
  icon === 'only'
    ? `${iconLine}\n`
    : icon
      ? `${iconLine}\n  ${escapeText(label)}\n`
      : escapeText(label);

function render(stateAttribute: string | undefined, indent: string) {
  const body = content.replace(/\n/g, `\n${indent}`);
  return `<nx-radio-toggle-button ${attributes}${stateAttribute ? ` ${stateAttribute}` : ''}${ariaLabel}>${body}</nx-radio-toggle-button>`;
}

export default {
  // The group sets the size, so only the standalone snippet carries this hint.
  example: figma.html`${isSmall ? '<!-- Size S is set on the group: <nx-radio-toggle size="s"> -->\n' : ''}${render(state, '')}`,
  imports: [
    "import { NxRadioToggleButtonComponent } from '@allianz/ng-aquila/radio-toggle';",
    ...(icon ? ["import { NxIconComponent } from '@allianz/ng-aquila/icon';"] : []),
  ],
  id: 'nx-radio-toggle-button',
  // The group renders its items from these props, so it can indent them and drop the item state
  // when the whole group is disabled or read-only.
  metadata: {
    nestable: true,
    props: {
      kind: 'radio-toggle-button',
      hasIcon: !!icon,
      lockedExample: render(undefined, '  '),
      example: render(state, '  '),
    },
  },
};
