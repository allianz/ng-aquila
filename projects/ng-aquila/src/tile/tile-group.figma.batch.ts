// source=projects/ng-aquila/src/tile/tile-group.component.ts
// component=NxTileGroupComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import type { InstanceHandle, ResultSection } from 'figma';
import figma from 'figma';

const { selectionMode, id } = figma.batch;
const instance = figma.selectedInstance;

function asInstance(node: ReturnType<InstanceHandle['findInstance']> | undefined) {
  return node?.type === 'INSTANCE' ? node : undefined;
}

// Figma's Layout is how the tiles sit in the group; tileLayout is how one tile lays out its content.
const groupLayout = instance.getEnum('Layout', {
  Horizontal: ' tileLayout="vertical"',
  Vertical: ' tileLayout="horizontal" [maxColumns]="1"',
});

const group = asInstance(instance.findInstance('Form Group Pattern 📦'));
const state = group?.getEnum('State', {
  Resting: undefined,
  'Resting Signal': undefined,
  Disabled: 'disabled',
  'Read-Only': 'readonly',
});

const showLabel = group?.getBoolean('Label') ?? false;
const showHint = group?.getBoolean('Hint') ?? false;
// `Message` is on by default, but "Plain Message" exists only in the Resting Signal variant.
const showMessage = group?.getString('State') === 'Resting Signal' && group.getBoolean('Message');
const label = showLabel ? asInstance(group?.findInstance('Label')) : undefined;
const hintPart = showHint ? asInstance(group?.findInstance('Hint')) : undefined;
const messagePart = showMessage ? asInstance(group?.findInstance('Plain Message')) : undefined;
const hasInfo = label?.getBoolean('Info Button') ?? false;
const hint = hintPart?.getString('Text');
const message = messagePart?.getString('Text');
// Plain Message has no type of its own; its icon's Signal Type follows the Signal Type variable mode.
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
// The group only projects nx-error, so a message of another type goes after the group.
const showOtherMessage = !!message && !!status && !!messagePart;
// The nested message template brings its own import; the fallback below needs one written here.
const messageFallback = showOtherMessage && !messagePart.hasCodeConnect();
const otherMessage = !showOtherMessage
  ? ''
  : messageFallback
    ? `\n<nx-message context="${status}" [contained]="false">${message}</nx-message>`
    : figma.html`\n${messagePart.executeTemplate().example}`;

function renderLabel(labelInstance: InstanceHandle) {
  return labelInstance.hasCodeConnect()
    ? figma.html`\n  ${labelInstance.executeTemplate().example}`
    : figma.html`\n  <!-- The Label has no Code Connect template. -->`;
}

// The tile template starts at column 0, so its lines move into the group.
function indent(example: string | ResultSection[]) {
  return typeof example === 'string'
    ? example.replace(/\n/g, '\n  ')
    : example.map((section) =>
        section.type === 'CODE'
          ? { ...section, code: section.code.replace(/\n/g, '\n  ') }
          : section,
      );
}

interface TileProps {
  kind: 'tile';
  example: string;
}

const slot = group?.getSlot('Content Slot');
// The tile's own example carries notes for a standalone tile, so the bare tile from its props is used.
const tiles = (slot?.connectedInstances ?? []).map((node) => {
  const { example, metadata } = node.executeTemplate();
  const props = metadata?.props as TileProps | undefined;
  return indent(props?.kind === 'tile' ? props.example : example);
});
const content = tiles.length
  ? tiles.reduce<unknown>((html, tile) => figma.html`${html}\n  ${tile}`, figma.html``)
  : figma.html`\n  <!-- Could not find the tiles in Figma. Add one nx-tile per option. -->\n  ${slot}`;

// The label template has no `hint`, because Figma keeps the hint next to the label.
const hintNote = hint ? `<!-- Set hint="${hint}" on the nx-label. -->\n` : '';

const attributes = `selectionMode="${selectionMode}"${groupLayout}${state ? ` [${state}]="true"` : ''}`;

const baseImports = [
  ...(label ? ['NxLabelComponent'] : []),
  ...(hasInfo ? ['NxLabelInfoDirective'] : []),
  ...(showError ? ['NxErrorComponent'] : []),
];

export default {
  example: figma.html`${missingNote}${hintNote}<nx-tile-group ${attributes}>${label ? renderLabel(label) : ''}${content}${showError ? `\n  <nx-error>${message}</nx-error>` : ''}
</nx-tile-group>${otherMessage}`,
  imports: [
    "import { NxTileComponent, NxTileGroupComponent } from '@allianz/ng-aquila/tile';",
    ...(baseImports.length
      ? [`import { ${baseImports.join(', ')} } from '@allianz/ng-aquila/base';`]
      : []),
    ...(hasInfo ? ["import { NxInfoIconComponent } from '@allianz/ng-aquila/info-icon';"] : []),
    ...(messageFallback
      ? ["import { NxMessageComponent } from '@allianz/ng-aquila/message';"]
      : []),
  ],
  id,
  metadata: { nestable: true },
};
