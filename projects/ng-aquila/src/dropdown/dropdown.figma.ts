// url=<A1_FILE>?node-id=5-4098
// source=projects/ng-aquila/src/dropdown/dropdown.ts
// component=NxDropdownComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import type { InstanceHandle } from 'figma';
import figma from 'figma';

const instance = figma.selectedInstance;

// `findInstance` misses parts inside container frames (Hint, Plain Message), `findLayers` does not.
function findPart(
  root: InstanceHandle,
  name: string,
  traverseInstances = false,
): InstanceHandle | undefined {
  return root
    .findLayers((node) => node.type === 'INSTANCE' && node.name === name, { traverseInstances })
    .find((node): node is InstanceHandle => node.type === 'INSTANCE');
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
// Returned by dropdown-menu.figma.ts.
interface MenuProps {
  kind: 'dropdown-menu';
  multiSelect: boolean;
  attributes: string;
  note: string;
  forms: boolean;
}

const state = instance.getEnum('State', {
  Resting: undefined,
  'Resting Signal': 'signal',
  Opened: undefined,
  'Opened Signal': 'signal',
  Focus: undefined,
  'Focus Signal': 'signal',
  Disabled: 'disabled',
  'Read-Only': 'readonly',
});
// Size M is the default.
const size = instance.getEnum('Size', { S: 's', M: undefined });

// `nx-formfield` has its own label inputs, so the Label instance is read here instead of
// rendering its `nx-label` template.
const showLabel = instance.getBoolean('Label');
const showHint = instance.getBoolean('Hint');
const showMessage = state === 'signal' && instance.getBoolean('Message');
const labelPart = showLabel ? findPart(instance, 'Label') : undefined;
const hintPart = showHint ? findPart(instance, 'Hint') : undefined;
const messagePart = showMessage ? findPart(instance, 'Plain Message') : undefined;

const label = labelPart?.getString('Text').trim();
const optional = labelPart?.getBoolean('Optional')
  ? labelPart
      .getString('↪️ Optional')
      .trim()
      .replace(/^\((.*)\)$/, '$1')
  : undefined;
const hasInfo = labelPart?.getBoolean('Info Button') ?? false;
const hint = hintPart?.getString('Text').trim();
const messageText = messagePart?.findText('Message');
const message = messageText?.type === 'TEXT' ? messageText.textContent.trim() : undefined;
// Plain Message has no type of its own; its icon's Signal Type follows the Signal Type variable mode.
const signalIcon = messagePart
  ? findPart(messagePart, 'Functional Signal Filled Icon Presets ⚛️', true)
  : undefined;
const signal = signalIcon?.getEnum('Signal Type', {
  Critical: 'error',
  Positive: 'positive',
  Warning: 'warning',
  Info: 'info',
});
// An unreadable signal falls back to an error message, and is listed in `missingParts`.
const status = signal === 'error' ? undefined : signal;

const selectedText = instance.getBoolean('Option Selected')
  ? instance.getString('Selected Option Text').trim()
  : undefined;
const placeholder =
  !selectedText && instance.getBoolean('Placeholder')
    ? instance.getString('Placeholder Text').trim()
    : undefined;

// Only the opened variants draw the menu; the "2+" Overflow Indicator badge marks a closed multi select.
const menuPart = findPart(instance, 'Dropdown Menu');
const menuProps = menuPart?.hasCodeConnect()
  ? (menuPart.executeTemplate().metadata?.props as MenuProps | undefined)
  : undefined;
const menu = menuProps?.kind === 'dropdown-menu' ? menuProps : undefined;
// The menu decides when it is drawn, so its attributes always match the control.
const multiSelect = menu ? menu.multiSelect : instance.getBoolean('Overflow Indicator');

const missingParts = [
  ['Label', showLabel, labelPart],
  ['Hint', showHint, hintPart],
  ['Plain Message', showMessage, messagePart],
  ['the Signal Type of Plain Message', messagePart !== undefined, signal],
  ['Dropdown Menu', menuPart !== undefined, menu],
]
  .filter(([, shown, part]) => shown && !part)
  .map(([name]) => name);
const missingNote = `${
  missingParts.length
    ? `<!-- Could not find ${missingParts.join(', ')} in Figma. This snippet may be incomplete. -->\n`
    : ''
}${
  !showLabel && multiSelect
    ? '<!-- nx-multi-select takes its accessible name from the formfield label only -->\n'
    : ''
}`;

const formfieldAttributes = `${label !== undefined ? ` label="${escape(label)}"` : ''}${
  optional ? ` optionalLabel="${escape(optional)}"` : ''
}${size ? ` size="${size}"` : ''}${status ? ` status="${status}"` : ''}`;
const controlAttributes = `${!multiSelect && selectedText ? ` value="${escape(selectedText)}"` : ''}${
  placeholder ? ` placeholder="${escape(placeholder)}"` : ''
}${menu?.attributes ?? ''}${
  state === 'disabled'
    ? multiSelect
      ? ' [disabled]="true"'
      : ' disabled'
    : state === 'readonly'
      ? ' readonly'
      : ''
}${showLabel || multiSelect ? '' : ' ariaLabelledBy="…"'}`;

const optionsBinding = '\n    [options]="options"';
const optionsNote = menu?.note
  ? ''
  : `<!-- In the component class:\noptions: ${multiSelect ? 'string[]' : '{ label: string; value: string }[]'} = [];\n-->\n`;
const control = multiSelect
  ? `<nx-multi-select${controlAttributes}${optionsBinding}\n  ></nx-multi-select>`
  : `<nx-dropdown${controlAttributes}${optionsBinding}\n  ></nx-dropdown>`;

const info = hasInfo ? `\n  <nx-info-icon nxLabelInfo><!-- info text --></nx-info-icon>` : '';
const hintLine = showHint
  ? `\n  <span nxFormfieldHint>${hint ? escapeText(hint) : '…'}</span>`
  : '';
const messageContent = message ? escapeText(message) : '…';
const messageLine = !showMessage
  ? ''
  : status
    ? `\n  <span nxFormfieldStatusMessage>${messageContent}</span>`
    : `\n  <nx-error nxFormfieldError>${messageContent}</nx-error>`;
const showError = showMessage && !status;

const formfieldImports = [
  'NxFormfieldComponent',
  ...(hintLine ? ['NxFormfieldHintDirective'] : []),
  ...(showError ? ['NxFormfieldErrorDirective'] : []),
];
const baseImports = [
  ...(hasInfo ? ['NxLabelInfoDirective'] : []),
  ...(showError ? ['NxErrorComponent'] : []),
];

export default {
  example: figma.html`${missingNote}${optionsNote}${menu?.note ?? ''}<nx-formfield${formfieldAttributes}>
  ${control}${info}${hintLine}${messageLine}
</nx-formfield>`,
  imports: [
    `import { ${formfieldImports.join(', ')} } from '@allianz/ng-aquila/formfield';`,
    multiSelect
      ? "import { NxMultiSelectComponent } from '@allianz/ng-aquila/dropdown';"
      : "import { NxDropdownComponent } from '@allianz/ng-aquila/dropdown';",
    ...(menu?.forms ? ["import { FormsModule } from '@angular/forms';"] : []),
    ...(baseImports.length
      ? [`import { ${baseImports.join(', ')} } from '@allianz/ng-aquila/base';`]
      : []),
    ...(hasInfo ? ["import { NxInfoIconComponent } from '@allianz/ng-aquila/info-icon';"] : []),
  ],
  id: 'nx-dropdown',
  metadata: { nestable: true },
};
