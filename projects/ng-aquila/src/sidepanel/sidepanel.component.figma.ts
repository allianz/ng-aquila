// url=<A1_FILE>?node-id=28127-15176
// source=projects/ng-aquila/src/sidepanel/sidepanel.ts
// component=NxSidepanelComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import figma from 'figma';

import { escapeText } from '../shared/escape-text.figma-helpers';

const instance = figma.selectedInstance;

// A floating sidepanel is the code default.
const position = instance.getEnum('Floating', { True: undefined, False: 'static' });
const showHeader = instance.getBoolean('Header');
const showHeadline = showHeader && instance.getBoolean('Headline');
const closable = showHeader && instance.getBoolean('Closable');
const headline = showHeadline ? escapeText(instance.getString('Headline Text').trim()) : '';

const header = showHeader
  ? `\n    <nx-sidepanel-header>${showHeadline ? `\n      ${headline}` : ''}${
      closable
        ? '\n      <button nxSidepanelCloseButton aria-label="Close Sidepanel"></button>'
        : ''
    }\n    </nx-sidepanel-header>`
  : '';

export default {
  example: figma.html`<nx-sidepanel-outer-container>
  <!-- Main content of the page -->
  <nx-sidepanel${position ? ` position="${position}"` : ''}>
    <!-- The header and the content do not lay out their children. Add your own layout, for example a wrapper with display: flex and justify-content: space-between around the headline and the close button. -->${header}
    <nx-sidepanel-content>
      ${instance.getSlot('Slot')}
    </nx-sidepanel-content>
  </nx-sidepanel>
</nx-sidepanel-outer-container>`,
  imports: [
    `import { ${[
      'NxSidepanelOuterContainerComponent',
      'NxSidepanelComponent',
      ...(showHeader ? ['NxSidepanelHeaderComponent'] : []),
      ...(closable ? ['NxSidepanelCloseButtonComponent'] : []),
      'NxSidepanelContentComponent',
    ].join(', ')} } from '@allianz/ng-aquila/sidepanel';`,
  ],
  id: 'nx-sidepanel',
  metadata: { nestable: true },
};
