// url=<A1_FILE>?node-id=71130-82927
// source=projects/ng-aquila/src/table/header-cell.directive.ts
// component=NxHeaderCellDirective
/// <reference types="@figma/code-connect/figma-types-no-require" />
import figma from 'figma';

import { escapeText } from '../../shared/escape-text.figma-helpers';

const instance = figma.selectedInstance;

const label = escapeText(instance.getString('Label Text').trim());
// The sort state lives on the table, and nxSortHeaderCell on the th is added by the header cell.
const direction = instance.getEnum('Sorting', { 'Sorted Up': 'asc', 'Sorted Down': 'desc' });
const sortNote = direction
  ? `<!-- Sorted: set active="key" and direction="${direction}" on the nxSort table -->`
  : '';

export default {
  example: figma.html`${label}${sortNote}`,
  imports: [],
  id: 'nx-table-header-cell-content',
  metadata: { nestable: true, props: { imports: [] } },
};
