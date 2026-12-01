// url=<A1_FILE>?node-id=5-4304
// source=projects/ng-aquila/src/dropdown/dropdown.ts
// component=NxDropdownComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import type { InstanceHandle } from 'figma';
import figma from 'figma';

const instance = figma.selectedInstance;

// The filter input sits inside the Dropdown Filter ⚛️ atom, so nested instances are searched too.
function findParts(...names: string[]) {
  return instance
    .findLayers((node) => node.type === 'INSTANCE' && names.includes(node.name), {
      traverseInstances: true,
    })
    .filter((node): node is InstanceHandle => node.type === 'INSTANCE');
}
function escape(text: string) {
  return text.replace(/"/g, '&quot;');
}
// For code pasted into the component class: no HTML entities, and `\x3e` keeps `-->` from closing the comment.
function classLiteral(text: string) {
  return `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/>/g, '\\x3e')}'`;
}

const multiSelect =
  instance.getEnum('Selection', { 'Single Select': false, 'Multi Select': true }) ?? false;
const showFilter = instance.getBoolean('Filter');
const filterPlaceholder = showFilter
  ? findParts('Text Input')[0]?.getString('Placeholder Text').trim()
  : undefined;

// Multi select only: the selected options, drawn in their own block above the list.
const preselectionPart =
  multiSelect && instance.getBoolean('Preselection')
    ? findParts('Dropdown Preselection ⚛️')[0]
    : undefined;
const preselectedItems = (
  preselectionPart?.findLayers((node) => node.name === 'Dropdown Item ⚛️') ?? []
).filter((node): node is InstanceHandle => node.type === 'INSTANCE');
const preselectedIds = new Set(preselectedItems.map((item) => item.id));
const preselected = preselectedItems.map((item) => item.getString('Label').trim());

// Section headers and items share one slot, so each header opens a group of the items after it.
const groups: { label: string | undefined; options: string[] }[] = [];
for (const part of findParts('Dropdown Section Header ⚛️', 'Dropdown Item ⚛️')) {
  if (preselectedIds.has(part.id)) {
    continue;
  }
  const label = part.getString('Label').trim();
  if (part.name === 'Dropdown Section Header ⚛️') {
    groups.push({ label, options: [] });
  } else if (groups.length) {
    groups[groups.length - 1].options.push(label);
  } else {
    groups.push({ label: undefined, options: [label] });
  }
}
const grouped = groups.some((group) => group.label !== undefined);
// The selected options are still options. Grouped, `nx-multi-select` sorts them to the top of their own group,
// and Figma does not say which group that is, so they go to the first one.
if (preselected.length) {
  if (groups.length) {
    groups[0].options.unshift(...preselected);
  } else {
    groups.push({ label: undefined, options: preselected });
  }
}

const filterAttributes = showFilter
  ? `${multiSelect ? ' filter' : ' [showFilter]="true"'}${
      filterPlaceholder ? ` filterPlaceholder="${escape(filterPlaceholder)}"` : ''
    }`
  : '';
const attributes = `${grouped ? ' grouped' : ''}${filterAttributes}${
  multiSelect && !instance.getBoolean('Select All') ? ' disableSelectAll' : ''
}${preselected.length ? ' [(ngModel)]="selected"' : ''}`;
// `nx-dropdown` reads `label` and `value` from each option by default, `nx-multi-select` uses the
// option itself, so plain strings are enough there. Groups use the default `label` and `options` keys.
// The first entry from Figma, written as the element type, shows the shape of the options.
function optionsType(options: string[]) {
  const [first] = options;
  if (first === undefined) {
    return multiSelect ? 'string[]' : '{ label: string; value: string }[]';
  }
  return multiSelect
    ? `${classLiteral(first)}[]`
    : `{ label: ${classLiteral(first)}, value: ${classLiteral(first)} }[]`;
}
const optionsDeclaration = groups.length
  ? grouped
    ? `{ label: ${classLiteral(groups[0].label ?? '')}, options: ${optionsType(groups[0].options)} }[]`
    : optionsType(groups.flatMap((group) => group.options))
  : undefined;
// The options from Figma go into the component class, not the template. `nx-multi-select` has no
// value input, so the preselection is the initial form value.
const classLines = [
  ...(optionsDeclaration ? [`options: ${optionsDeclaration} = [];`] : []),
  ...(preselected.length ? [`selected = [${preselected.map(classLiteral).join(', ')}];`] : []),
];
const note = classLines.length
  ? `<!-- In the component class:\n${classLines.join('\n')}\n-->\n`
  : '';

const tag = multiSelect ? 'nx-multi-select' : 'nx-dropdown';

export default {
  // The menu has no component of its own in code: it is the panel of `nx-dropdown` / `nx-multi-select`.
  example: figma.html`<!-- Dropdown Menu is the panel of ${tag}; place the control inside nx-formfield -->
${note}<${tag}${attributes}
  [options]="options"
></${tag}>`,
  imports: [
    multiSelect
      ? "import { NxMultiSelectComponent } from '@allianz/ng-aquila/dropdown';"
      : "import { NxDropdownComponent } from '@allianz/ng-aquila/dropdown';",
    ...(preselected.length ? ["import { FormsModule } from '@angular/forms';"] : []),
  ],
  id: 'nx-dropdown-menu',
  metadata: {
    nestable: true,
    props: { kind: 'dropdown-menu', multiSelect, attributes, note, forms: preselected.length > 0 },
  },
};
