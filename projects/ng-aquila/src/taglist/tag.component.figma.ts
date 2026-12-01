// url=<A1_FILE>?node-id=3-353
// source=projects/ng-aquila/src/taglist/tag.component.ts
// component=NxTagComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import figma from 'figma';

const instance = figma.selectedInstance;

const label = instance.getString('Label Text');
const removable = instance.getEnum('Deletable', { True: true, False: false });
const selected = instance.getEnum('Selected', { True: true, False: false });
// Hover and Active are interaction states.
const state = instance.getEnum('State', {
  Resting: undefined,
  Hover: undefined,
  Active: undefined,
  Disabled: 'disabled',
  'Read-Only': 'readonly',
});
const showCount = instance.getBoolean('Count');
const count = showCount ? instance.getString('Count Text') : undefined;

// Selection lives on the group: a tag is selected when the group value contains its value.
const groupNote = removable
  ? ''
  : selected
    ? `<!-- Place selectable tags in an <nx-tag-group> with an aria-label and add this value to the group, for example [value]="['${label}']". -->\n`
    : '<!-- Place selectable tags in an <nx-tag-group> with an aria-label. -->\n';
// The check mark of a selected tag is part of the code and cannot be hidden.
const indicatorNote =
  selected && !instance.getBoolean('Selection Indicator')
    ? '<!-- A selected tag always shows its check mark in code. -->\n'
    : '';

const stateAttribute = state === 'readonly' ? '[readonly]="true"' : state;
const attributes = `${removable ? ' removable' : ''}${stateAttribute ? ` ${stateAttribute}` : ''}`;

export default {
  example: showCount
    ? figma.html`${groupNote}${indicatorNote}<nx-tag value="${label}"${attributes}>
  ${label}
  <span nxTagCount>${count}</span>
</nx-tag>`
    : figma.html`${groupNote}${indicatorNote}<nx-tag value="${label}"${attributes}>${label}</nx-tag>`,
  imports: [
    `import { ${removable ? 'NxTagComponent' : 'NxTagComponent, NxTagGroupComponent'} } from '@allianz/ng-aquila/taglist';`,
  ],
  id: 'nx-tag',
  // The tag group template reads these to render its tags without the per-tag notes.
  metadata: { nestable: true, props: { label, removable, state, selected, count } },
};
