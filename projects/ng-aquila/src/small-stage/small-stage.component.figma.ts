// url=<A1_FILE>?node-id=71145-8040
// source=projects/ng-aquila/src/small-stage/small-stage.component.ts
// component=NxSmallStageComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import figma from 'figma';

import { escapeText } from '../shared/escape-text.figma-helpers';

const instance = figma.selectedInstance;

// Default is the code default.
const colorScheme = instance.getEnum('Color Role', { Default: undefined, Emphasis: 'emphasis' });
// The code default is true, unless the app provides the functional grid, so False is written out.
const maxWidth = instance.getEnum('Content Max-Width', { True: true, False: false }) === true;
const showIllustration = instance.getBoolean('Illustration');
// From XS the illustration sits above the headline, from L it sits at the end.
const illustrationOnTop = instance.getEnum('Breakpoint From', { XS: true, L: false }) === true;

// The headline, eyebrow and subline have no properties on the small stage, they live on the headline part.
const [headlinePart] = instance.findLayers(
  (n) => n.type === 'INSTANCE' && n.name.startsWith('Small Stage Headline'),
);
const headline = headlinePart?.type === 'INSTANCE' ? headlinePart : undefined;
const eyebrow = headline?.getBoolean('Eyebrow')
  ? escapeText(headline.getString('Eyebrow Text').trim())
  : undefined;
const title = headline ? escapeText(headline.getString('Text').trim()) : undefined;
// The new headline API takes the size, 3xl is the former `page` and 4xl has no former name.
const size = headline?.getEnum('Size', { '3XL': '3xl', '4XL': '4xl' }) ?? '3xl';
// The subline follows the size: 18px at 3XL is the normal copytext, 22px at 4XL is the large one.
const sublineType = size === '4xl' ? 'large' : 'normal';
const subline = headline?.getBoolean('Subline')
  ? escapeText(headline.getString('Subline Text').trim())
  : undefined;

const attributes = `${colorScheme ? ` colorScheme="${colorScheme}"` : ''}${maxWidth ? ' maxWidthContent' : ' [maxWidthContent]="false"'}`;
const missingNote = headline
  ? ''
  : '<!-- Could not find the headline in Figma. This snippet may be incomplete. -->\n';

const classes = [
  'NxSmallStageComponent',
  ...(showIllustration ? ['NxSmallStageImageDirective', 'NxSmallStageImageEndDirective'] : []),
];

export default {
  example: figma.html`${missingNote}<nx-small-stage${attributes}>${
    eyebrow ? `\n  <nx-eyebrow size="s">${eyebrow}</nx-eyebrow>` : ''
  }
  <!-- Highlighted words in the headline use <span nx-accent-color="green">…</span> from @allianz/ng-aquila/text, with the color of the text in Figma. -->
  <h2 nxHeadline size="${size}"${subline ? ' class="nx-margin-bottom-s"' : ''}>${title ?? '…'}</h2>${
    subline ? `\n  <p nxCopytext="${sublineType}">${subline}</p>` : ''
  }${
    showIllustration
      ? `\n\n  <!-- Set src to the illustration.${
          illustrationOnTop
            ? ' On small screens Figma shows it above the headline, which is not supported yet. The code only shows an nxSmallStageImageBottom image below the content.'
            : ''
        } -->\n  <nx-small-stage-image nxSmallStageImageEnd src="…" fill></nx-small-stage-image>`
      : ''
  }
</nx-small-stage>`,
  imports: [
    `import { ${classes.join(', ')} } from '@allianz/ng-aquila/small-stage';`,
    ...(eyebrow ? ["import { NxEyebrowComponent } from '@allianz/ng-aquila/eyebrow';"] : []),
    "import { NxHeadlineComponent } from '@allianz/ng-aquila/headline';",
    ...(subline ? ["import { NxCopytextComponent } from '@allianz/ng-aquila/copytext';"] : []),
  ],
  id: 'nx-small-stage',
  metadata: { nestable: true },
};
