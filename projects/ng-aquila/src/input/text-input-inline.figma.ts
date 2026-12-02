// url=<A1_FILE>?node-id=70265-66250
// source=projects/ng-aquila/src/input/input.directive.ts
// component=NxInputDirective
/// <reference types="@figma/code-connect/figma-types-no-require" />
import type { InstanceHandle } from 'figma';
import figma from 'figma';

const instance = figma.selectedInstance;

function findPart(root: InstanceHandle, name: string, traverseInstances = false) {
  const [found] = root.findLayers((node) => node.type === 'INSTANCE' && node.name === name, {
    traverseInstances,
  });
  return found?.type === 'INSTANCE' ? (found as InstanceHandle) : undefined;
}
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
// Icons are read by name from their own template, like the plain button does.
function iconName(part: InstanceHandle | undefined, swapProperty: string) {
  const swap = part?.getInstanceSwap(swapProperty);
  const name = swap?.type === 'INSTANCE' ? swap.executeTemplate().metadata?.props?.name : undefined;
  return typeof name === 'string' ? name : '…';
}

const state = instance.getEnum('State', {
  Resting: undefined,
  'Resting Signal': 'signal',
  Focus: undefined,
  'Focus Signal': 'signal',
  Disabled: 'disabled',
  'Read-Only': 'readonly',
});
// Size M is the default.
const size = instance.getEnum('Size', { S: 's', M: undefined });

// An inline formfield hides its messages visually, so the Signal states show a signal button.
// Its icon preset carries the signal type, like in the signal button template.
const showSignal = state === 'signal' && instance.getBoolean('Message');
const signalButton = showSignal ? findPart(instance, 'Signal Button') : undefined;
const signalIcon = signalButton
  ? findPart(signalButton, 'Functional Signal Filled Icon Presets ⚛️', true)
  : undefined;
const context = signalIcon?.getEnum('Signal Type', {
  Critical: 'critical',
  Positive: 'positive',
  Warning: 'warning',
  Info: 'info',
});
const status = context === 'critical' ? undefined : context;

const value = instance.getBoolean('Filled') ? instance.getString('Filled Text').trim() : '';
const placeholder =
  !value && instance.getBoolean('Placeholder')
    ? instance.getString('Placeholder Text').trim()
    : undefined;

const showPrefixIcon = instance.getBoolean('Prefix Icon');
const showCountryCode = instance.getBoolean('Prefix Country Code');
const showPrefixUnit = instance.getBoolean('Prefix Unit');
const showPostfixUnit = instance.getBoolean('Postfix Unit');
const showPostfixButton = instance.getBoolean('Postfix Button');
// `Menu` is on by default but only drawn in the Focus states.
const showMenu = instance.getString('State').startsWith('Focus') && instance.getBoolean('Menu');
const prefixIconPart = showPrefixIcon ? findPart(instance, 'Prefix Icon') : undefined;
const postfixButtonPart = showPostfixButton ? findPart(instance, 'Postfix Button') : undefined;

const missingParts = [
  ['Prefix Icon', showPrefixIcon, prefixIconPart],
  ['Signal Button', showSignal, signalButton],
  ['Postfix Button', showPostfixButton, postfixButtonPart],
]
  .filter(([, shown, part]) => shown && !part)
  .map(([name]) => name);
const notes = [
  ...(missingParts.length
    ? [`Could not find ${missingParts.join(', ')} in Figma. This snippet may be incomplete.`]
    : []),
  ...(showSignal && !context
    ? [
        'Could not find the signal type in Figma. Set context="positive | critical | warning | info" and add the matching status or nx-error.',
      ]
    : []),
  ...(showCountryCode ? ['For the country code prefix, use nx-phone-input instead'] : []),
  ...(showMenu ? ['For the menu, connect an nx-autocomplete with [nxAutocomplete]'] : []),
]
  .map((note) => `<!-- ${note} -->\n`)
  .join('');

// `inline` hides the label visually, but the input still needs it as its accessible name.
const formfieldAttributes = ` label="…" inline${size ? ` size="${size}"` : ''}${
  status ? ` status="${status}"` : ''
}`;
const inputAttributes = `${value ? ` value="${escape(value)}"` : ''}${
  placeholder ? ` placeholder="${escape(placeholder)}"` : ''
}${state === 'disabled' || state === 'readonly' ? ` ${state}` : ''}`;

const prefix = `${
  showPrefixIcon
    ? `\n  <nx-icon nxFormfieldPrefix name="${iconName(prefixIconPart, 'Icon Name')}" aria-hidden="true"></nx-icon>`
    : ''
}${showPrefixUnit ? `\n  <span nxFormfieldPrefix>${escapeText(instance.getString('Prefix Unit Text'))}</span>` : ''}`;
const signalButtonLine = showSignal
  ? `\n  <nx-signal-button nxFormfieldSuffix${context ? ` context="${context}"` : ''}${
      size ? ` size="${size}"` : ''
    } aria-label="…">\n    <!-- Popover content -->\n  </nx-signal-button>`
  : '';
const suffix = `${
  showPostfixUnit
    ? `\n  <span nxFormfieldSuffix>${escapeText(instance.getString('Postfix Unit Text'))}</span>`
    : ''
}${signalButtonLine}${
  showPostfixButton
    ? `\n  <button nxPlainButton nxFormfieldSuffix type="button" aria-label="…">\n    <nx-icon name="${iconName(postfixButtonPart, 'Icon Name')}" aria-hidden="true"></nx-icon>\n  </button>`
    : ''
}`;
// The inline Figma component draws no message text, only the signal button.
const messageLine = !showSignal
  ? ''
  : status
    ? `\n  <span nxFormfieldStatusMessage>…</span>`
    : context === 'critical'
      ? `\n  <nx-error nxFormfieldError>…</nx-error>`
      : '';
const showError = showSignal && context === 'critical';

const formfieldImports = [
  'NxFormfieldComponent',
  ...(prefix ? ['NxFormfieldPrefixDirective'] : []),
  ...(suffix ? ['NxFormfieldSuffixDirective'] : []),
  ...(showError ? ['NxFormfieldErrorDirective'] : []),
];

export default {
  example: figma.html`${notes}<nx-formfield${formfieldAttributes}>${prefix}
  <input nxInput${inputAttributes} />${suffix}${messageLine}
</nx-formfield>`,
  imports: [
    `import { ${formfieldImports.join(', ')} } from '@allianz/ng-aquila/formfield';`,
    "import { NxInputDirective } from '@allianz/ng-aquila/input';",
    ...(showError ? ["import { NxErrorComponent } from '@allianz/ng-aquila/base';"] : []),
    ...(showPrefixIcon || showPostfixButton
      ? ["import { NxIconComponent } from '@allianz/ng-aquila/icon';"]
      : []),
    ...(showPostfixButton
      ? ["import { NxPlainButtonComponent } from '@allianz/ng-aquila/button';"]
      : []),
    ...(showSignal
      ? ["import { NxSignalButtonComponent } from '@allianz/ng-aquila/signal-button';"]
      : []),
  ],
  id: 'nx-text-input-inline',
  metadata: { nestable: true },
};
