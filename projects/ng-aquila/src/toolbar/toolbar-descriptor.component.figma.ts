// url=<A1_FILE>?node-id=28120-26853
// source=projects/ng-aquila/src/toolbar/divider/toolbar-divider.component.ts
// component=NxToolbarDividerComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import figma from 'figma';

import { escapeText } from '../shared/escape-text.figma-helpers';

const instance = figma.selectedInstance;

// The back button is an icon only plain button, so the plain button template writes it.
const [button] = instance.findLayers((n) => n.type === 'INSTANCE' && n.name === 'Plain Button');
const buttonExample =
  button?.type === 'INSTANCE' && button.hasCodeConnect()
    ? button.executeTemplate().example
    : undefined;

export default {
  example: figma.html`${
    buttonExample?.length
      ? buttonExample
      : figma.html`<!-- Could not find the back button in Figma. -->`
  }

<nx-toolbar-divider></nx-toolbar-divider>

<span>${escapeText(instance.getString('Description Text'))}</span>`,
  imports: ["import { NxToolbarDividerComponent } from '@allianz/ng-aquila/toolbar';"],
  id: 'nx-toolbar-descriptor',
  metadata: { nestable: true },
};
