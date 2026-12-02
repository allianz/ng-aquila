// source=projects/ng-aquila/src/dropdown/dropdown.ts
// component=NxDropdownComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import type { InstanceHandle } from 'figma';
import figma from 'figma';

// One entry per Figma component in dropdown.figma.batch.json. Dropdown Inline has no Label, Hint or
// Message, and draws a Signal Button instead of the message, because `inline` hides messages visually.
const { id, inline } = figma.batch as { id: string; inline?: boolean };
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
const opened = instance.getEnum('State', { Opened: true, 'Opened Signal': true }) ?? false;
// Size M is the default.
const size = instance.getEnum('Size', { S: 's', M: undefined });

// `nx-formfield` has its own label inputs, so the Label instance is read here instead of
// rendering its `nx-label` template.
const showLabel = !inline && instance.getBoolean('Label');
const showHint = !inline && instance.getBoolean('Hint');
const showMessage = !inline && state === 'signal' && instance.getBoolean('Message');
const labelPart = showLabel ? findPart(instance, 'Label') : undefined;
const hintPart = showHint ? findPart(instance, 'Hint') : undefined;
const messagePart = showMessage ? findPart(instance, 'Plain Message') : undefined;
const signalButton = inline && state === 'signal' ? findPart(instance, 'Signal Button') : undefined;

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
// Neither Plain Message nor Signal Button has a type of its own; their icon's Signal Type follows
// the Signal Type variable mode.
const signalIconHost = messagePart ?? signalButton;
const signalIcon = signalIconHost
  ? findPart(signalIconHost, 'Functional Signal Filled Icon Presets ⚛️', true)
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
  ['Signal Button', inline && state === 'signal', signalButton],
  ['the Signal Type of Signal Button', signalButton !== undefined, signal],
  ['Dropdown Menu', opened || menuPart !== undefined, menu],
]
  .filter(([, shown, part]) => shown && !part)
  .map(([name]) => name);
const missingNote = `${
  missingParts.length
    ? `<!-- Could not find ${missingParts.join(', ')} in Figma. This snippet may be incomplete. -->\n`
    : ''
}${
  !inline && !showLabel && multiSelect
    ? '<!-- nx-multi-select takes its accessible name from the formfield label only -->\n'
    : ''
}`;

// Figma draws no label on the inline field, but `inline` only hides it visually and the control
// still needs it as its accessible name.
const formfieldAttributes = `${
  inline ? ' label="…" inline' : label !== undefined ? ` label="${escape(label)}"` : ''
}${optional ? ` optionalLabel="${escape(optional)}"` : ''}${size ? ` size="${size}"` : ''}${
  status ? ` status="${status}"` : ''
}`;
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
}${inline || showLabel || multiSelect ? '' : ' ariaLabelledBy="…"'}`;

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
const signalButtonLine = signalButton
  ? `\n  <nx-signal-button nxFormfieldSuffix${signal ? ` context="${signal === 'error' ? 'critical' : signal}"` : ''}${
      size ? ` size="${size}"` : ''
    } aria-label="…">\n    <!-- Popover content -->\n  </nx-signal-button>`
  : '';
const showSignalMessage = showMessage || signalButton !== undefined;
const hiddenMessage = (when: string) =>
  `\n    <!-- Message text. inline hides it visually, but the control still references it with aria-describedby${when} -->\n  `;
const messageContent = (when: string) =>
  inline ? hiddenMessage(when) : message ? escapeText(message) : '…';
const messageLine = !showSignalMessage
  ? ''
  : inline && !signal
    ? `\n  <!-- Set context="positive | critical | warning | info" on the signal button. critical: <nx-error nxFormfieldError>…</nx-error>, otherwise status on nx-formfield and <span nxFormfieldStatusMessage>…</span> -->`
    : status
      ? `\n  <span nxFormfieldStatusMessage>${messageContent('')}</span>`
      : `\n  <nx-error nxFormfieldError>${messageContent(' while it is invalid')}</nx-error>`;
const showError = showSignalMessage && !status && !(inline && !signal);

const formfieldImports = [
  'NxFormfieldComponent',
  ...(hintLine ? ['NxFormfieldHintDirective'] : []),
  ...(signalButtonLine ? ['NxFormfieldSuffixDirective'] : []),
  ...(showError ? ['NxFormfieldErrorDirective'] : []),
];
const baseImports = [
  ...(hasInfo ? ['NxLabelInfoDirective'] : []),
  ...(showError ? ['NxErrorComponent'] : []),
];

export default {
  example: figma.html`${missingNote}${optionsNote}${menu?.note ?? ''}<nx-formfield${formfieldAttributes}>
  ${control}${info}${hintLine}${signalButtonLine}${messageLine}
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
    ...(signalButtonLine
      ? ["import { NxSignalButtonComponent } from '@allianz/ng-aquila/signal-button';"]
      : []),
  ],
  id,
  metadata: { nestable: true },
};
