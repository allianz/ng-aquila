// url=<A1_FILE>?node-id=28345-14277
// source=projects/ng-aquila/src/divider/divider.component.ts
// component=NxDividerComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import figma from 'figma';

const instance = figma.selectedInstance;

// The section divider only wraps a divider, so it runs the template of the divider inside it.
const [divider] = instance.findLayers(
  (n) => n.type === 'INSTANCE' && n.name.startsWith('Divider') && n.hasCodeConnect(),
  { traverseInstances: true },
);

export default {
  example:
    divider?.type === 'INSTANCE'
      ? figma.html`${divider.executeTemplate().example}`
      : figma.html`<nx-divider></nx-divider>`,
  // The divider template brings its own import.
  imports:
    divider?.type === 'INSTANCE'
      ? []
      : ["import { NxDividerComponent } from '@allianz/ng-aquila/divider';"],
  id: 'nx-sidebar-divider',
  metadata: { nestable: true, props: { kind: 'sidebar-section-divider' } },
};
