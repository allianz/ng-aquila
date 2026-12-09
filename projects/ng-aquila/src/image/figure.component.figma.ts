// url=<A1_FILE>?node-id=18760-25264
// source=projects/ng-aquila/src/image/figure.component.ts
// component=NxFigureComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import figma from 'figma';

const instance = figma.selectedInstance;

const ratio = instance.getEnum('Ratio', {
  '1:1': '1by1',
  '1.2:1': '1dot2by1',
  '1.8:1': '1dot8by1',
  '2.6:1': '2dot6by1',
  '1:1.1': '1by1dot1',
});

const figmaRatio = instance.getPropertyValue('Ratio');
const ratioNote = ratio
  ? ''
  : `<!-- ${typeof figmaRatio === 'string' ? `Ratio ${figmaRatio}` : 'This ratio'} is not available in code. Using auto, which keeps the natural aspect ratio of the image. -->\n`;

// `nxImg` is deprecated and no longer needed on the image.
export default {
  example: figma.html`${ratioNote}<figure nxFigure="${ratio ?? 'auto'}">
  <img src="…" alt="…" />
</figure>`,
  imports: ["import { NxFigureComponent } from '@allianz/ng-aquila/image';"],
  id: 'nx-figure',
  metadata: { nestable: true },
};
