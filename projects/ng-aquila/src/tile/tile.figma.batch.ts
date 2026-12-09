// source=projects/ng-aquila/src/tile/tile.component.ts
// component=NxTileComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import figma from 'figma';

const { selectionMode, selectedProperty, id } = figma.batch;
const instance = figma.selectedInstance;

function escape(text: string) {
  return text.replace(/"/g, '&quot;');
}

const label = escape(instance.getString('Label Text'));
const hint = instance.getBoolean('Hint') ? escape(instance.getString('Hint Text')) : undefined;
const hasIcon = instance.getEnum('Icon', { True: true, False: false });
// Figma's Layout Context is how the tiles sit in the group; tileLayout is how one tile lays out its content.
const groupLayout = instance.getEnum('Layout Context', {
  Horizontal: ' tileLayout="vertical"',
  Vertical: ' tileLayout="horizontal" [maxColumns]="1"',
});
const selected = instance.getEnum(selectedProperty, { True: true, False: false });
// Signal is the error state. Hover, Active and Focus are interaction states.
const state = instance.getEnum('State', {
  Resting: undefined,
  'Resting Signal': 'error',
  Hover: undefined,
  'Hover Signal': 'error',
  Active: undefined,
  'Active Signal': 'error',
  Disabled: 'disabled',
  'Read-Only': 'readonly',
});

const iconSwap = hasIcon ? instance.getInstanceSwap('Icon Name') : undefined;
const iconTemplate =
  iconSwap && iconSwap.type === 'INSTANCE' ? iconSwap.executeTemplate() : undefined;
const iconName = iconTemplate?.metadata?.props?.name;
const iconAttribute = hasIcon ? ` icon="${typeof iconName === 'string' ? iconName : '…'}"` : '';
// The icon template writes its own comment for icons without a code name. For icons without a
// template, Figma's placeholder is the only hint which icon was picked.
const iconNote =
  !hasIcon || typeof iconName === 'string'
    ? ''
    : iconTemplate && 'name' in (iconTemplate.metadata?.props ?? {})
      ? figma.html`${iconTemplate.example}\n`
      : figma.html`<!-- The icon name is not available. Set icon="…". -->\n${
          iconTemplate ? figma.html`${iconTemplate.example}\n` : ''
        }`;

// The selection mode and the layout belong to the group, and the group value holds the selection.
const groupAttributes = `selectionMode="${selectionMode}"${groupLayout}`;
const groupNote = `<!-- Place tiles in one <nx-tile-group ${groupAttributes}> and give each a value.${
  selected ? ' Select this tile with the group value.' : ''
} -->\n`;
const errorNote =
  state === 'error'
    ? '<!-- The error state comes from the Angular forms API. It shows when the group control is invalid and touched or the form is submitted. -->\n'
    : '';

function render(stateAttribute: string) {
  return `<nx-tile label="${label}"${hint !== undefined ? ` hint="${hint}"` : ''}${iconAttribute} value="${label}"${stateAttribute}></nx-tile>`;
}
const stateAttribute = state === 'disabled' || state === 'readonly' ? ` [${state}]="true"` : '';

export default {
  example: figma.html`${groupNote}${errorNote}${iconNote}${render(stateAttribute)}`,
  imports: ["import { NxTileComponent, NxTileGroupComponent } from '@allianz/ng-aquila/tile';"],
  id,
  // The group renders its tiles from these props, so the group note is not repeated per tile.
  metadata: {
    nestable: true,
    props: { kind: 'tile', example: render(stateAttribute), lockedExample: render('') },
  },
};
