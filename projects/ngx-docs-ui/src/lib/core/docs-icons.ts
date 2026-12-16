import { NxIconRegistry } from '@allianz/ng-aquila/icon';
import { inject, provideEnvironmentInitializer } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

// nx-icon sets `fill: currentColor` on the svg, the group keeps these stroke icons unfilled.
const svg = (paths: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</g></svg>`;

// Both docs apps register different icon fonts, so the chrome brings its own icons.
const DOCS_ICONS: Record<string, string> = {
  'nxv-search': svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>'),
  'nxv-menu': svg('<path d="M4 6h16M4 12h16M4 18h16"/>'),
  'nxv-close': svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  'nxv-copy': svg(
    '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  ),
  'nxv-check': svg('<path d="m5 12 5 5 9-10"/>'),
  'nxv-maximize': svg('<path d="M14 4h6v6M10 20H4v-6M20 4l-6 6M4 20l6-6"/>'),
  'nxv-launch': svg(
    '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  ),
  'nxv-github': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="24" height="24" fill="currentColor"><path d="M10 0C4.477 0 0 4.477 0 10c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V19c0 .27.16.59.67.5C17.14 18.16 20 14.42 20 10A10 10 0 0 0 10 0z"/></svg>`,
};

export function provideDocsIcons() {
  return provideEnvironmentInitializer(() => {
    const registry = inject(NxIconRegistry);
    const sanitizer = inject(DomSanitizer);
    for (const [name, literal] of Object.entries(DOCS_ICONS)) {
      registry.addSvgIconLiteral(name, sanitizer.bypassSecurityTrustHtml(literal));
    }
  });
}
