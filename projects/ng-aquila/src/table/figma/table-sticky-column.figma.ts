// url=<A1_FILE>?node-id=71131-91231
// source=projects/ng-aquila/src/table/table.component.ts
// component=NxTableComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import figma from 'figma';

const instance = figma.selectedInstance;

// In Figma the sticky column is a separate layer drawn over the table, so the Table template cannot
// see it and templates cannot read which side it sits on. In code it is the table's sticky input.
const condensed = instance.getEnum('Condensed', { True: true, False: false });

export default {
  example: figma.html`<!-- Set sticky to "first", "last" or "both" to match the design, see the sticky columns example -->
<!-- Wrap the table in a horizontally scrolling container -->
<table nxTable sticky="first"${condensed ? ' condensed' : ''}>
  …
</table>`,
  imports: ["import { NxTableComponent } from '@allianz/ng-aquila/table';"],
  id: 'nx-table-sticky-column',
  metadata: { nestable: false },
};
