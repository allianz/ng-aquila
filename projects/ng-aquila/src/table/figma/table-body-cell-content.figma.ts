// url=<A1_FILE>?node-id=71130-83819
// source=projects/ng-aquila/src/table/table-cell.component.ts
// component=NxTableCellComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import type { InstanceHandle } from 'figma';
import figma from 'figma';

import { escapeText } from '../../shared/escape-text.figma-helpers';
import { importStatements, nestedImports } from './imports.figma-helpers';

const instance = figma.selectedInstance;

const type = instance.getString('Type');
const slot = type === 'Slot' ? instance.getSlot('Slot') : undefined;
const [nested] =
  type === 'Text' || type === 'Slot'
    ? []
    : instance
        .findLayers((node) => node.type === 'INSTANCE')
        .filter((node): node is InstanceHandle => node.type === 'INSTANCE');
const rendered = [...(nested ? [nested] : []), ...(slot?.connectedInstances ?? [])]
  .filter((node) => node.hasCodeConnect())
  .map((node) => {
    const template = node.executeTemplate();
    return { node, template, imports: nestedImports(node, template) };
  });
const imports = rendered.flatMap((part) => part.imports ?? []);
const unknownImports = [
  ...new Set(rendered.filter((part) => !part.imports).map((part) => part.node.name)),
];
const importNote = unknownImports.length
  ? `<!-- Add the imports for ${unknownImports.join(', ')} -->\n`
  : '';

const nestedTemplate = rendered.find((part) => part.node === nested)?.template;
const content =
  type === 'Text'
    ? escapeText(instance.getString('Text').trim())
    : slot
      ? slot
      : nestedTemplate
        ? nestedTemplate.example
        : nested
          ? figma.html`<!-- ${nested.name} has no Code Connect yet -->`
          : '…';

export default {
  example: figma.html`${importNote}${content}`,
  imports: importStatements(imports),
  id: 'nx-table-body-cell-content',
  metadata: { nestable: true, props: { imports } },
};
