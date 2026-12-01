// url=<A1_FILE>?node-id=5-3826
// source=projects/ng-aquila/src/checkbox/checkbox.component.ts
// component=NxCheckboxComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import figma from 'figma';

const instance = figma.selectedInstance;

const label = instance.getString('Label Text').trim();
const showLabel = instance.getEnum('Label', { True: true, False: false });
const indeterminate = instance.getEnum('Indeterminate', { True: true, False: false });
const checked = !indeterminate && instance.getEnum('Checked', { True: true, False: false });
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

const hintPart =
  showLabel && instance.getBoolean('Hint') ? instance.findInstance('Hint') : undefined;
const hint = hintPart?.type === 'INSTANCE' ? hintPart.getString('Text').trim() : undefined;
const hintNote = hintPart ? `<!-- Hint "${hint ?? '…'}" is not available on nx-checkbox -->\n` : '';

const valueAttributes = `${checked ? ' [checked]="true"' : ''}${
  indeterminate ? ' [indeterminate]="true"' : ''
}`;
const labelAttribute = showLabel ? '' : ` ariaLabel="${label}"`;
const content = showLabel ? label : '';

export default {
  example: figma.html`${hintNote}<nx-checkbox${valueAttributes}${state ? ` ${state}` : ''}${labelAttribute}>${content}</nx-checkbox>`,
  imports: ["import { NxCheckboxComponent } from '@allianz/ng-aquila/checkbox';"],
  id: 'nx-checkbox',
  metadata: {
    nestable: true,
    props: {
      exampleWithoutState: `<nx-checkbox${valueAttributes}${labelAttribute}>${content}</nx-checkbox>`,
    },
  },
};
