// url=<A1_FILE>?node-id=22160-21988
// source=projects/ng-aquila/src/pagination/pagination.component.ts
// component=NxPaginationComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import figma from 'figma';

const instance = figma.selectedInstance;

const labelPart = instance.findInstance('Pagination Label ⚛️');
const label = labelPart?.type === 'INSTANCE' ? labelPart : undefined;

// `Label` is the simple "1 of 10" display; the other properties apply only to advanced.
const isAdvanced = instance.getEnum('Type', { Label: false, Navigation: true });

const controlsPosition = instance.getEnum('Control Position', {
  Start: 'start',
  End: 'end',
  'Start and End': undefined,
});
const alignment = instance.getEnum('Distribute Content', {
  False: undefined,
  True: 'space-between',
});
const hideFirstLast = !instance.getBoolean('First Last Controls');

const handlerNote = `<!-- page, count and perPage come from TypeScript; ${
  isAdvanced ? 'goPrev, goNext and goPage' : 'goPrev and goNext'
} must update page there. -->\n`;

const notes = [
  ...(label?.getBoolean('Prefix') ? ['"Prefix" is not available in code yet.'] : []),
  ...(label?.getEnum('Interactive', { True: true, False: false })
    ? ['"Interactive" is not available in code yet.']
    : []),
  ...(!isAdvanced && !hideFirstLast
    ? [
        'firstLastControls only applies to type="advanced"; type="simple" has no first/last controls.',
      ]
    : []),
]
  .map((note) => `<!-- ${note} -->\n`)
  .join('');

const attributes = [
  `type="${isAdvanced ? 'advanced' : 'simple'}"`,
  '[page]="page"',
  '[count]="count"',
  '[perPage]="perPage"',
  '(goPrev)="prevPage()"',
  '(goNext)="nextPage()"',
  ...(isAdvanced ? ['(goPage)="goToPage($event)"'] : []),
  ...(isAdvanced && controlsPosition ? [`controlsPosition="${controlsPosition}"`] : []),
  ...(isAdvanced && alignment ? [`alignment="${alignment}"`] : []),
  ...(isAdvanced && hideFirstLast ? ['firstLastControls="hidden"'] : []),
]
  .map((attribute) => `\n  ${attribute}`)
  .join('');

export default {
  example: figma.html`${handlerNote}${notes}<nx-pagination${attributes}\n></nx-pagination>`,
  imports: ["import { NxPaginationComponent } from '@allianz/ng-aquila/pagination';"],
  id: 'nx-pagination',
  metadata: { nestable: true },
};
