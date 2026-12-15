/// <reference types="@figma/code-connect/figma-types-no-require" />
import figma from 'figma';

import { type FigmaImport, importStatements } from './imports.figma-helpers';

// One entry per cell in table-cell.figma.batch.json. The cell renders its content or control part
// and sets the th / td attributes, which the part cannot reach.
const { id, header, parts } = figma.batch as { id: string; header: boolean; parts: string[] };
const instance = figma.selectedInstance;

const [part] = instance.findLayers((node) => node.type === 'INSTANCE' && parts.includes(node.name));
const template =
  part?.type === 'INSTANCE' && part.hasCodeConnect() ? part.executeTemplate() : undefined;
// `executeTemplate()` returns no imports, so the parts pass theirs up in their props.
const partImports = (template?.metadata?.props?.imports as FigmaImport[] | undefined) ?? [];

const CONTROL_KINDS: { [key: string]: 'checkbox' | 'toggle' } = {
  'Select All': 'checkbox',
  'Multi Select': 'checkbox',
  'Single Select': 'checkbox',
  Expandable: 'toggle',
  Expanded: 'toggle',
};
const controlType =
  instance.getString('Type') === 'Control' && part?.type === 'INSTANCE'
    ? part.getString('Type')
    : undefined;
const controlKind = controlType ? CONTROL_KINDS[controlType] : undefined;
const controlClass = controlKind ? ` class="nx-table-cell--${controlKind}"` : '';

// Header only: a control column needs a name for screen readers, and sorting is set on the th.
// A Placeholder header gets the single select name, like table.component.figma.ts; the guidance
// goes in a comment, because an attribute value would be pasted and announced as it is.
const HEADER_LABELS = { checkbox: 'Row selection', toggle: 'Expand row' };
const headerLabel =
  header && controlType
    ? ` aria-label="${controlKind ? HEADER_LABELS[controlKind] : 'Row selection'}"`
    : '';
const headerLabelNote =
  header && controlType && !controlKind
    ? '<!-- Check the aria-label: name what the control column holds, for example "Expand row" -->\n'
    : '';
const sortable =
  header && !controlType && part?.type === 'INSTANCE' && part.getString('Sorting') !== 'None';

// Body only: selection is set on the row. Zebra and Condensed are set on the table, Hover is an
// interaction state.
const selectedNote =
  !header && instance.getString('Selected') === 'True'
    ? '<!-- This row is selected: add selectable and [selected] to its tr nxTableRow -->\n'
    : '';

const tag = header ? 'th' : 'td';
const imports: FigmaImport[] = [
  [header ? 'NxHeaderCellDirective' : 'NxTableCellComponent', '@allianz/ng-aquila/table'],
  ...(sortable ? ([['NxSortHeaderComponent', '@allianz/ng-aquila/table']] as FigmaImport[]) : []),
  ...partImports,
];
export default {
  example: figma.html`${selectedNote}${headerLabelNote}<${tag} ${header ? 'nxHeaderCell' : 'nxTableCell'}${controlClass}${headerLabel}${
    sortable ? ' nxSortHeaderCell="key"' : ''
  }>${template ? template.example : '…'}</${tag}>`,
  imports: importStatements(imports),
  id,
  metadata: { nestable: true, props: { imports } },
};
