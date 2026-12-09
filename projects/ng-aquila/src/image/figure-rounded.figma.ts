// url=<A1_FILE>?node-id=28081-1179
// source=projects/ng-aquila/src/image/figure.component.ts
// component=NxFigureComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import figma from 'figma';

const instance = figma.selectedInstance;

// A rounded figure fills the width of its container and has no size input, so the Figma size
// becomes the figure's width.
const width = instance.getEnum('Component Size', {
  '800': 32,
  '1000': 40,
  '1200': 48,
  '1400': 56,
  '1600': 64,
  '1800': 72,
  '2000': 80,
});

export default {
  example: width
    ? figma.html`<div style="width: ${width}px">
  <figure nxFigure="rounded">
    <img src="…" alt="…"/>
  </figure>
</div>`
    : figma.html`<figure nxFigure="rounded">
  <img src="…" alt="…"/>
</figure>`,
  imports: ["import { NxFigureComponent } from '@allianz/ng-aquila/image';"],
  id: 'nx-figure-rounded',
  metadata: { nestable: true },
};
