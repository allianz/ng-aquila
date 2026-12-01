// url=<A1_FILE>?node-id=12457-28289
// source=projects/ng-aquila/src/taglist/tag.component.ts
// component=NxTagGroupComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import figma from 'figma';

const instance = figma.selectedInstance;

interface TagProps {
  label: string;
  removable: boolean;
  state?: 'disabled' | 'readonly';
  selected: boolean;
  count?: string;
}

// `getSlot()` only returns a marker, so the tags are read from the Tag template instead.
// Figma has no property for the group, so `type` and `inverse` are never set on it.
const tagLayers = instance.findLayers((n) => n.type === 'INSTANCE' && n.name === 'Tag', {
  traverseInstances: true,
});
const tags = tagLayers
  .map((layer) =>
    layer.type === 'INSTANCE'
      ? (layer.executeTemplate().metadata?.props as TagProps | undefined)
      : undefined,
  )
  .filter((props): props is TagProps => !!props);
// An unpublished or older Tag template returns no props, which would leave a partial list without a trace.
const incompleteNote =
  tags.length < tagLayers.length
    ? `<!-- Could not read ${tagLayers.length - tags.length} of ${tagLayers.length} tags. This snippet may be incomplete. -->\n`
    : '';

// The tags read removable, disabled and readonly from the group, so a setting every tag shares goes on the group.
const allRemovable = tags.length > 0 && tags.every((tag) => tag.removable);
const mixedRemovable = !allRemovable && tags.some((tag) => tag.removable);
const allDisabled = tags.length > 0 && tags.every((tag) => tag.state === 'disabled');
const allReadonly = tags.length > 0 && tags.every((tag) => tag.state === 'readonly');
const mixedNote = mixedRemovable
  ? '<!-- A group should not mix removable and non-removable tags. -->\n<!-- Set removable on the group to make all of them removable. -->\n'
  : '';

function renderTag(tag: TagProps) {
  const state =
    (allDisabled && tag.state === 'disabled') || (allReadonly && tag.state === 'readonly')
      ? undefined
      : tag.state === 'readonly'
        ? '[readonly]="true"'
        : tag.state;
  const attributes = `${tag.removable && !allRemovable ? ' removable' : ''}${state ? ` ${state}` : ''}`;
  return tag.count
    ? `<nx-tag value="${tag.label}"${attributes}>\n    ${tag.label}\n    <span nxTagCount>${tag.count}</span>\n  </nx-tag>`
    : `<nx-tag value="${tag.label}"${attributes}>${tag.label}</nx-tag>`;
}

const selectedValues = tags
  .filter((tag) => tag.selected)
  .map((tag) => `'${tag.label}'`)
  .join(', ');
const groupAttributes = `${allRemovable ? ' removable' : ''}${allDisabled ? ' disabled' : ''}${
  allReadonly ? ' [readonly]="true"' : ''
}${selectedValues ? ` [value]="[${selectedValues}]"` : ''}`;

export default {
  example: tags.length
    ? figma.html`${incompleteNote}${mixedNote}<nx-tag-group aria-label="Add an aria label of the group"${groupAttributes}>
  ${tags.map(renderTag).join('\n  ')}
</nx-tag-group>`
    : figma.html`${incompleteNote}<nx-tag-group aria-label="Add an aria label of the group">
  ${instance.getSlot('Slot')}
</nx-tag-group>`,
  imports: [
    `import { ${tags.length ? 'NxTagComponent, NxTagGroupComponent' : 'NxTagGroupComponent'} } from '@allianz/ng-aquila/taglist';`,
  ],
  id: 'nx-tag-group',
  metadata: { nestable: true },
};
