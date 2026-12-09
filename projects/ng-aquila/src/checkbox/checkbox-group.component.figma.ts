// url=<A1_FILE>?node-id=71451-21265
// source=projects/ng-aquila/src/checkbox/checkbox.component.ts
// component=NxCheckboxGroupComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import type { InstanceHandle } from 'figma';
import figma from 'figma';

const instance = figma.selectedInstance;

function asInstance(node: ReturnType<InstanceHandle['findInstance']> | undefined) {
  return node?.type === 'INSTANCE' ? node : undefined;
}

// The group has no properties of its own beyond `Layout`, everything lives on the form group pattern.
const group = asInstance(instance.findInstance('Form Group Pattern 📦'));

const state = group?.getEnum('State', {
  Resting: undefined,
  'Resting Signal': undefined,
  Disabled: 'disabled',
  'Read-Only': 'readonly',
});

const groupLocked = state === 'disabled' || state === 'readonly';

const showLabel = group?.getBoolean('Label') ?? false;
const showHint = showLabel && (group?.getBoolean('Hint') ?? false);
// `Message` is on by default, but "Plain Message" exists only in the Resting Signal variant.
const showMessage = group?.getString('State') === 'Resting Signal' && group.getBoolean('Message');
const label = showLabel ? asInstance(group?.findInstance('Label')) : undefined;
const hintPart = showHint ? asInstance(group?.findInstance('Hint')) : undefined;
const messagePart = showMessage ? asInstance(group?.findInstance('Plain Message')) : undefined;
const hasInfo = label?.getBoolean('Info Button') ?? false;
const hint = hintPart?.getString('Text').trim();
const message = messagePart?.getString('Text');
// Plain Message has no type of its own; its icon's Signal Type follows the Signal Type variable mode.
// Only a critical message is an error.
const [signalIcon] =
  messagePart?.findLayers(
    (node) => node.type === 'INSTANCE' && node.name === 'Functional Signal Filled Icon Presets ⚛️',
    { traverseInstances: true },
  ) ?? [];
const status =
  signalIcon?.type === 'INSTANCE'
    ? signalIcon.getEnum('Signal Type', {
        Critical: undefined,
        Positive: 'positive',
        Warning: 'warning',
        Info: 'info',
      })
    : undefined;
const showError = !!message && !status;

const missingParts = [
  ['Form Group Pattern 📦', true, group],
  ['Label', showLabel, label],
  ['Hint', showHint, hintPart],
  ['Plain Message', showMessage, messagePart],
]
  .filter(([, shown, part]) => shown && !part)
  .map(([name]) => name);
const missingNote = missingParts.length
  ? `<!-- Could not find ${missingParts.join(', ')} in Figma. This snippet may be incomplete. -->\n`
  : '';
// A message that is not an error has no place in `nx-checkbox-group`, so it follows the group.
const messageExample = messagePart && status ? messagePart.executeTemplate().example : undefined;
const messageTemplate = messageExample?.length ? figma.html`\n${messageExample}` : '';
const layoutNote =
  instance.getString('Layout') === 'Horizontal'
    ? '<!-- Layout "Horizontal" has no input, lay out the checkboxes with CSS (see the layout example) -->\n'
    : '';

// The group passes `disabled` / `readonly` down, so neither the label nor the checkboxes repeat it.
function renderLabel(labelInstance: InstanceHandle): string {
  const text = labelInstance.getString('Text');
  const optional = labelInstance.getBoolean('Optional')
    ? labelInstance.getString('↪️ Optional').replace(/^\(|\)$/g, '')
    : '';
  const attributes = `${optional ? ` optionalLabel="${optional}"` : ''}${hint ? ` hint="${hint}"` : ''}`;
  const content = hasInfo
    ? `\n    ${text}\n    <nx-info-icon nxLabelInfo><!-- help text --></nx-info-icon>\n  `
    : text;
  return `\n  <nx-label${attributes}>${content}</nx-label>`;
}

const checkboxes = (
  group?.findLayers((node) => node.type === 'INSTANCE' && node.name === 'Checkbox') ?? []
).filter((node): node is InstanceHandle => node.type === 'INSTANCE');

function renderCheckbox(checkbox: InstanceHandle) {
  if (!checkbox.hasCodeConnect()) {
    return figma.html`
  <!-- The Checkbox has no Code Connect template. -->`;
  }
  const template = checkbox.executeTemplate();
  const withoutState = template.metadata?.props?.exampleWithoutState;
  return groupLocked && typeof withoutState === 'string'
    ? figma.html`
  ${withoutState}`
    : figma.html`
  ${template.example}`;
}
const checkboxList = checkboxes.reduce(
  (list, checkbox) => figma.html`${list}${renderCheckbox(checkbox)}`,
  figma.html``,
);

const baseImports = [
  ...(label ? ['NxLabelComponent'] : []),
  ...(hasInfo ? ['NxLabelInfoDirective'] : []),
  ...(showError ? ['NxErrorComponent'] : []),
];

export default {
  example: figma.html`${missingNote}${layoutNote}<nx-checkbox-group${state ? ` ${state}` : ''}>${
    label ? renderLabel(label) : ''
  }${checkboxList}${showError ? `\n  <nx-error>${message}</nx-error>` : ''}
</nx-checkbox-group>${messageTemplate}`,
  imports: [
    "import { NxCheckboxGroupComponent, NxCheckboxComponent } from '@allianz/ng-aquila/checkbox';",
    ...(baseImports.length
      ? [`import { ${baseImports.join(', ')} } from '@allianz/ng-aquila/base';`]
      : []),
    ...(hasInfo ? ["import { NxInfoIconComponent } from '@allianz/ng-aquila/info-icon';"] : []),
    ...(messageTemplate
      ? ["import { NxMessageComponent } from '@allianz/ng-aquila/message';"]
      : []),
  ],
  id: 'nx-checkbox-group',
  metadata: { nestable: true },
};
