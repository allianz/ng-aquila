/// <reference types="@figma/code-connect/figma-types-no-require" />
import figma from 'figma';

import { type FigmaImport, importStatements } from './imports.figma-helpers';

// One entry per control part in table-cell-control.figma.batch.json. The header part toggles all
// rows and the body part one row; checked and expanded are runtime state, bound like in the examples.
const { id, toggleTarget, toggleLabel } = figma.batch as {
  id: string;
  toggleTarget: string;
  toggleLabel: string;
};
const instance = figma.selectedInstance;

const checkbox = (label: string) => ({
  code: `<nx-checkbox ariaLabel="${label}"></nx-checkbox>`,
  imports: [['NxCheckboxComponent', '@allianz/ng-aquila/checkbox']] as FigmaImport[],
});
const toggle = {
  code: `<nx-toggle-button [target]="${toggleTarget}" ariaLabel="${toggleLabel}"></nx-toggle-button>`,
  imports: [['NxToggleButtonComponent', '@allianz/ng-aquila/table']] as FigmaImport[],
};
const none = { code: '', imports: [] as FigmaImport[] };
const control =
  instance.getEnum('Type', {
    'Select All': checkbox('Toggle selection of all rows'),
    'Multi Select': checkbox('Toggle row selection'),
    'Single Select': {
      code: '<nx-radio ariaLabel="Select row"></nx-radio>',
      imports: [['NxRadioComponent', '@allianz/ng-aquila/radio-button']] as FigmaImport[],
    },
    Expandable: toggle,
    Expanded: toggle,
    Placeholder: none,
  }) ?? none;

export default {
  example: figma.html`${control.code}`,
  imports: importStatements(control.imports),
  id,
  metadata: { nestable: true, props: { imports: control.imports } },
};
