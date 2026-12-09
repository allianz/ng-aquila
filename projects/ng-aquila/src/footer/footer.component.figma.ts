// url=<A1_FILE>?node-id=70182-17227
// source=projects/ng-aquila/src/footer/footer.component.ts
// component=NxFooterComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import type { InstanceHandle, TextHandle } from 'figma';
import figma from 'figma';

const instance = figma.selectedInstance;

// In element text, `<` opens a tag, `{` `}` start interpolation and `@` starts block syntax.
const textEntities: { [key: string]: string } = {
  '<': '&lt;',
  '>': '&gt;',
  '{': '&#123;',
  '}': '&#125;',
  '@': '&#64;',
};
function escapeText(text: string) {
  return text.replace(/[<>@{}]/g, (char) => textEntities[char]);
}

// The A1 default depends on the grid type, so the snippet always states it.
const maxWidthContent = instance.getEnum('Content Max-Width', { True: true, False: false });

// `nx-footer-link` styles its own anchor, so only the text of the Figma Links is used, not the
// link template.
const links = instance
  .findConnectedInstances((node) => node.codeConnectId() === 'nx-link')
  .filter((node): node is InstanceHandle => node.type === 'INSTANCE')
  .map((link) => escapeText(link.getString('Text').trim()));

const copyrightLayer = instance.getBoolean('Slot End')
  ? instance
      .findLayers((node) => node.type === 'TEXT')
      .find((node): node is TextHandle => node.type === 'TEXT')
  : undefined;
const copyright = copyrightLayer ? escapeText(copyrightLayer.textContent.trim()) : undefined;

const copyrightNote = links.length
  ? '\n  <!-- The copyright renders right after the links. To place it as in Figma, style it yourself. -->'
  : '';
const copyrightLine = copyright
  ? `${copyrightNote}\n  <nx-footer-copyright>${copyright}</nx-footer-copyright>`
  : '';
const navigation = links.length
  ? `\n  <nx-footer-navigation>${links
      .map(
        (link) =>
          `\n    <nx-footer-link>\n      <a routerLink="…">${link}</a>\n    </nx-footer-link>`,
      )
      .join('')}\n  </nx-footer-navigation>`
  : '';

export default {
  example: figma.html`<nx-footer [maxWidthContent]="${maxWidthContent}">${navigation}${copyrightLine}
</nx-footer>`,
  imports: [
    `import { ${[
      'NxFooterComponent',
      ...(copyright ? ['NxFooterCopyrightDirective'] : []),
      ...(links.length ? ['NxFooterNavigationDirective', 'NxFooterLinkDirective'] : []),
    ].join(', ')} } from '@allianz/ng-aquila/footer';`,
    ...(links.length ? ["import { RouterLink } from '@angular/router';"] : []),
  ],
  id: 'nx-footer',
  metadata: { nestable: false },
};
