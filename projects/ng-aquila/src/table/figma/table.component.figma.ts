// url=<A1_FILE>?node-id=71131-90434
// source=projects/ng-aquila/src/table/table.component.ts
// component=NxTableComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import type { InstanceHandle } from 'figma';
import figma from 'figma';

import { type FigmaImport, importStatements, nestedImports } from './imports.figma-helpers';

const instance = figma.selectedInstance;

// The Figma table is a grid auto-layout whose layer order does not follow the visual grid, and
// templates cannot read positions. So the snippet takes the structure from Figma but leaves the
// labels and cell content as placeholders instead of putting text into the wrong cell.
const topLevel = instance
  .findLayers((node) => node.type === 'INSTANCE')
  .filter((node): node is InstanceHandle => node.type === 'INSTANCE');
const headerCells = topLevel.filter((node) => node.name === 'Table Header Cell ⚛️');
const bodyCells = topLevel.filter((node) => node.name === 'Table Body Cell ⚛️');
// Prefix match, so renamed or detached cells do not end up in the footer.
const footerParts = instance.getBoolean('Footer')
  ? topLevel.filter((node) => !node.name.startsWith('Table '))
  : [];

const columnsFound = headerCells.length > 0;
const columns = columnsFound ? headerCells.length : 1;
const condensed = instance.getEnum('Condensed', { True: true, False: false });
const zebra = bodyCells.some((cell) => cell.getString('Zebra') === 'True');
// A control cell holds one control content instance whose Type says what the control is.
function controlTypes(cells: InstanceHandle[], contentName: string) {
  return cells
    .filter((cell) => cell.getString('Type') === 'Control')
    .map((cell) => {
      const [content] = cell.findLayers(
        (node) => node.type === 'INSTANCE' && node.name === contentName,
      );
      return content?.type === 'INSTANCE' ? content.getString('Type') : 'Unknown';
    });
}
const headerControls = controlTypes(headerCells, 'Table Header Cell Control ⚛️');
const bodyControls = controlTypes(bodyCells, 'Table Body Cell Content ⚛️');
const isExpandControl = (type: string) => type === 'Expandable' || type === 'Expanded';
const expandable = [...headerControls, ...bodyControls].some(isExpandControl);
const toggleAll = headerControls.some(isExpandControl);
const singleSelect = bodyControls.includes('Single Select');
const multiSelect = headerControls.includes('Select All') || bodyControls.includes('Multi Select');
const unknownControl =
  !expandable && !singleSelect && !multiSelect && headerControls.length + bodyControls.length > 0;
const sortable = headerCells.some((cell) => {
  const [content] = cell.findLayers(
    (node) => node.type === 'INSTANCE' && node.name === 'Table Header Cell Content ⚛️',
  );
  return content?.type === 'INSTANCE' && content.getString('Sorting') !== 'None';
});

const footerRendered = footerParts.map((part) => {
  const template = part.hasCodeConnect() ? part.executeTemplate() : undefined;
  return { part, template, imports: template && nestedImports(part, template) };
});
const unmappedFooterParts = [
  ...new Set(
    footerRendered
      .filter(({ template, imports }) => template && !imports)
      .map(({ part }) => part.name),
  ),
];

const notes = [
  columnsFound
    ? `This table has ${columns} column${columns === 1 ? '' : 's'}. Fill in the header labels and the cells.`
    : 'The columns could not be detected in Figma. Add one header cell and one cell per column.',
  ...(sortable
    ? ['Add nxSortHeaderCell="key" to the sortable columns, see the sorting example']
    : []),
  ...(expandable
    ? [
        'Fill in the expanded row cells, see the expandable example. Expandable tables are for expert apps only',
      ]
    : []),
  ...(expandable && zebra ? ['zebra is not available for tables with expandable rows'] : []),
  ...(multiSelect
    ? ['Bind the checkboxes and the rows selected state, see the selecting example']
    : []),
  ...(singleSelect
    ? ['Bind the radio buttons and the rows selected state, see the single select example']
    : []),
  ...(unknownControl
    ? ['One column holds row controls, for example a checkbox, see the selecting example']
    : []),
  ...(unmappedFooterParts.length
    ? [`Add the imports for the footer parts: ${unmappedFooterParts.join(', ')}`]
    : []),
]
  .map((note) => `<!-- ${note} -->\n`)
  .join('');

const tableAttributes = `${condensed ? ' condensed' : ''}${zebra && !expandable ? ' zebra' : ''}${
  sortable ? ' nxSort' : ''
}${expandable ? ' nxExpandableTable #expandableTable="nxExpandableTable"' : ''}`;
// Mirrors the docs examples, which put the control columns first; templates cannot read which
// columns they are in Figma.
interface ControlColumn {
  header: string;
  cell: string;
  selectable: boolean;
  imports: FigmaImport[];
}
const expandColumn: ControlColumn = {
  header: toggleAll
    ? `
      <th nxHeaderCell class="nx-table-cell--toggle" aria-label="Expand row">
        <nx-toggle-button [target]="expandableTable" ariaLabel="Toggle all rows"></nx-toggle-button>
      </th>`
    : `
      <th nxHeaderCell class="nx-table-cell--toggle" aria-label="Expand row"></th>`,
  cell: `
        <td nxTableCell class="nx-table-cell--toggle">
          <nx-toggle-button [target]="expandableRow" ariaLabel="Toggle row"></nx-toggle-button>
        </td>`,
  selectable: false,
  imports: [
    ['NxExpandableTableDirective', '@allianz/ng-aquila/table'],
    ['NxExpandableTableRowComponent', '@allianz/ng-aquila/table'],
    ['NxExpandableTableCellComponent', '@allianz/ng-aquila/table'],
    ['NxToggleButtonComponent', '@allianz/ng-aquila/table'],
  ],
};
const multiSelectColumn: ControlColumn = {
  header: headerControls.includes('Select All')
    ? `
      <th nxHeaderCell class="nx-table-cell--checkbox" aria-label="Row selection">
        <nx-checkbox ariaLabel="Toggle selection of all rows"></nx-checkbox>
      </th>`
    : `
      <th nxHeaderCell class="nx-table-cell--checkbox" aria-label="Row selection"></th>`,
  cell: `
        <td nxTableCell class="nx-table-cell--checkbox">
          <nx-checkbox ariaLabel="Toggle row selection"></nx-checkbox>
        </td>`,
  selectable: true,
  imports: [['NxCheckboxComponent', '@allianz/ng-aquila/checkbox']],
};
const singleSelectColumn: ControlColumn = {
  header: `
      <th nxHeaderCell aria-label="Row selection"></th>`,
  cell: `
        <td nxTableCell class="nx-table-cell--checkbox">
          <nx-radio ariaLabel="Select row"></nx-radio>
        </td>`,
  selectable: true,
  imports: [['NxRadioComponent', '@allianz/ng-aquila/radio-button']],
};
// A table can combine an expand toggle with a selection control, so every detected column is drawn.
const controlColumns = [
  ...(expandable ? [expandColumn] : []),
  ...(multiSelect ? [multiSelectColumn] : []),
  ...(singleSelect ? [singleSelectColumn] : []),
];
const contentColumns = Math.max(columns - controlColumns.length, 1);
const headerRow = `${controlColumns.map((column) => column.header).join('')}${Array.from(
  { length: contentColumns },
  () => '\n      <th nxHeaderCell>…</th>',
).join('')}`;
const bodyRow = `${controlColumns.map((column) => column.cell).join('')}${Array.from(
  { length: contentColumns },
  () => '\n        <td nxTableCell>…</td>',
).join('')}`;
const rowAttributes = controlColumns.some((column) => column.selectable) ? ' selectable' : '';
const expandableRow = expandable
  ? `
      <tr nxExpandableTableRow #expandableRow>${controlColumns
        .map(() => '\n        <td nxExpandableTableCell></td>')
        .join('')}
        <td nxExpandableTableCell${contentColumns > 1 ? ` colspan="${contentColumns}"` : ''}>…</td>
      </tr>`
  : '';

const footer = footerRendered.reduce(
  (list, { part, template }) =>
    template
      ? figma.html`${list}
${template.example}`
      : figma.html`${list}
<!-- ${part.name} has no Code Connect yet -->`,
  figma.html``,
);

export default {
  example: figma.html`${notes}<table nxTable${tableAttributes}>
  <thead>
    <tr nxTableRow>${headerRow}
    </tr>
  </thead>
  <tbody>
    @for (row of rows; track row) {
      <tr nxTableRow${rowAttributes}>${bodyRow}
      </tr>${expandableRow}
    }
  </tbody>
</table>${footer}`,
  imports: importStatements([
    ['NxTableComponent', '@allianz/ng-aquila/table'],
    ['NxTableRowComponent', '@allianz/ng-aquila/table'],
    ['NxHeaderCellDirective', '@allianz/ng-aquila/table'],
    ['NxTableCellComponent', '@allianz/ng-aquila/table'],
    ...(sortable
      ? ([
          ['NxSortDirective', '@allianz/ng-aquila/table'],
          ['NxSortHeaderComponent', '@allianz/ng-aquila/table'],
        ] as FigmaImport[])
      : []),
    ...controlColumns.flatMap((column) => column.imports),
    ...footerRendered.flatMap(({ imports }) => imports ?? []),
  ]),
  id: 'nx-table',
  metadata: { nestable: false },
};
