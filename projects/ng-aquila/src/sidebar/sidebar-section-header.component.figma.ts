// url=<A1_FILE>?node-id=28338-23137
// source=projects/ng-aquila/src/sidebar/sidebar-group.component.ts
// component=NxSidebarGroupComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import figma from 'figma';

const instance = figma.selectedInstance;

const label = instance.getString('Label').trim();

// In Figma the header is a sibling of the items below it, in code the group wraps them, so the
// sidebar template builds the group itself and reads the label from here. First and Collapsed only
// change the spacing and turn the header into a divider line, which the code does by itself.
export default {
  example: figma.html`<nx-sidebar-group label="${label.replace(/"/g, '&quot;')}">
  <!-- the actions of this group -->
</nx-sidebar-group>`,
  imports: ["import { NxSidebarGroupComponent } from '@allianz/ng-aquila/sidebar';"],
  id: 'nx-sidebar-group',
  metadata: { nestable: true, props: { kind: 'sidebar-section-header', label } },
};
