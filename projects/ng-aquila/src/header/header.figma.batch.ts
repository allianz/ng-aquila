/// <reference types="@figma/code-connect/figma-types-no-require" />
import type { InstanceHandle, ResultSection } from 'figma';
import figma from 'figma';

import { escapeText } from '../shared/escape-text.figma-helpers';

/**
 * Returns what the designer placed in the slot. `path` must start at the component's top layer:
 * `['Slot Start Content']` alone matches nothing. Without `traverseInstances`, `findLayers` stops at
 * the slot content itself and not the buttons nested inside it.
 */
function findSlotParts(instance: InstanceHandle, slot: 'Slot Start' | 'Slot End') {
  if (!instance.getBoolean(slot)) {
    return [];
  }
  return instance
    .findLayers((node) => node.type === 'INSTANCE', { path: ['Content', `${slot} Content`] })
    .filter((node): node is InstanceHandle => node.type === 'INSTANCE');
}

const NAVIGATION_ITEM = 'Header Navigation Item ⚛️';

function collectNestedImports(sections: ResultSection[], imports: string[]) {
  for (const section of sections) {
    if (section.type === 'CODE' || section.type === 'INSTANCE') {
      imports.push(...(section.nestedImports ?? []));
    }
    if (section.type === 'INSTANCE') {
      collectNestedImports(section.resultSections ?? [], imports);
    }
  }
}

const IMPORT_STATEMENT = /^import \{ (.+) \} from '(.+)';$/;

/** One statement per module, so the template's own imports and the nested ones don't repeat. */
function mergeImports(statements: string[]) {
  const names = new Map<string, string[]>();
  const other: string[] = [];
  for (const statement of statements) {
    const [, list, module] = IMPORT_STATEMENT.exec(statement) ?? [];
    if (!module) {
      if (!other.includes(statement)) {
        other.push(statement);
      }
      continue;
    }
    const known = names.get(module) ?? [];
    names.set(module, known);
    list
      .split(', ')
      .filter((name) => !known.includes(name))
      .forEach((name) => known.push(name));
  }
  return [
    ...[...names].map(([module, list]) => `import { ${list.join(', ')} } from '${module}';`),
    ...other,
  ];
}

/** Renders the slot parts of a header row and collects the imports of what it embeds. */
function createSlotRenderer() {
  // `executeTemplate()` returns the nested template's imports on its sections, not on the result.
  const nestedImports: string[] = [];

  function embed(node: InstanceHandle) {
    const { example } = node.executeTemplate();
    collectNestedImports(example, nestedImports);
    return example;
  }

  function renderSearch(part: InstanceHandle) {
    const [button] = part.findLayers(
      (node) => node.type === 'INSTANCE' && node.name === 'Plain Button',
      { traverseInstances: true },
    );
    const openedNote =
      part.getString('Opened') === 'True'
        ? '\n    <!-- The opened search field has no header component in code yet -->'
        : '';
    if (button?.type === 'INSTANCE' && button.hasCodeConnect()) {
      return figma.html`${openedNote}
    ${embed(button)}`;
    }
    nestedImports.push(
      "import { NxPlainButtonComponent } from '@allianz/ng-aquila/button';",
      "import { NxIconComponent } from '@allianz/ng-aquila/icon';",
    );
    return figma.html`${openedNote}
    <!-- Could not find the Plain Button of Header Search in Figma. -->
    <button nxPlainButton type="button" aria-label="Search">
      <nx-icon name="search" aria-hidden="true"></nx-icon>
    </button>`;
  }

  function render(part: InstanceHandle) {
    if (part.hasCodeConnect()) {
      return figma.html`
    ${embed(part)}`;
    }
    if (part.name === 'Header Search ⚛️') {
      return renderSearch(part);
    }
    if (part.name === NAVIGATION_ITEM) {
      return figma.html`
    <nx-header-navigation-item>
      <a routerLink="…" routerLinkActive="is-active" nxHeaderLink>${escapeText(part.getString('Label Text').trim())}</a>
    </nx-header-navigation-item>`;
    }
    return figma.html`
    <!-- ${part.name} has no Code Connect yet -->`;
  }

  return {
    renderAll(parts: InstanceHandle[]) {
      return parts.reduce((list, part) => figma.html`${list}${render(part)}`, figma.html``);
    },
    /** The template's own imports merged with the ones of everything rendered so far. */
    imports(own: string[]) {
      return mergeImports([...own, ...nestedImports]);
    },
  };
}

const instance = figma.selectedInstance;
const isPrimary = (figma.batch.row as 'primary' | 'secondary') === 'primary';

const navigationItems = findSlotParts(instance, 'Slot Start');
const actionParts = findSlotParts(instance, 'Slot End');
const slots = createSlotRenderer();

const navigation = navigationItems.length
  ? figma.html`
  <nx-header-navigation>${slots.renderAll(navigationItems)}
  </nx-header-navigation>`
  : '';
const actions = actionParts.length
  ? figma.html`
  <nx-header-actions>${slots.renderAll(actionParts)}
  </nx-header-actions>`
  : '';
const navigationImports = navigation
  ? ['NxHeaderNavigationComponent', 'NxHeaderNavigationItemDirective', 'NxHeaderLinkComponent']
  : [];
const actionImports = actions ? ['NxHeaderActionsDirective'] : [];
const routerImports = navigation
  ? ["import { RouterLink, RouterLinkActive } from '@angular/router';"]
  : [];

function primaryRow() {
  const [logoLayer] = instance.findLayers(
    (node) => node.type === 'INSTANCE' && node.name === 'Header Logo ⚛️',
  );
  const logo = logoLayer?.type === 'INSTANCE' ? logoLayer : undefined;
  const showIdentifier = logo?.getBoolean('Identifier') ?? false;
  const identifier = showIdentifier ? logo?.getString('↪️ Identifier Text').trim() : undefined;
  const showDivider = showIdentifier && (logo?.getBoolean('Divider') ?? false);
  const appTitle = identifier
    ? `\n    <nx-header-app-title${showDivider ? ' [showDivider]="true"' : ''}>${escapeText(identifier)}</nx-header-app-title>`
    : '';
  const brand = `
  <nx-header-brand>
    <a href="/" aria-label="Home">
      <figure nxFigure>
        <img src="…" alt="Allianz" />
      </figure>
    </a>${appTitle}
  </nx-header-brand>`;
  const missingNote = logo ? '' : '<!-- Could not find Header Logo in Figma. -->\n';
  // The header has no breakpoint input, so the app switches between the Figma layouts itself.
  const breakpoint = instance.getEnum('Breakpoint From', { XS: 'XS', M: 'M' } as const);
  const breakpointNote = breakpoint
    ? `<!-- This is the "Breakpoint From=${breakpoint}" layout. Show it with NxViewportService: viewportService.${breakpoint === 'XS' ? 'max' : 'min'}(NxBreakpoints.BREAKPOINT_MEDIUM) -->\n`
    : '';
  const headerImports = [
    'NxHeaderComponent',
    'NxHeaderBrandDirective',
    ...(identifier ? ['NxHeaderAppTitleDirective'] : []),
    ...navigationImports,
    ...actionImports,
  ];
  return {
    example: figma.html`${missingNote}${breakpointNote}<header nx-header>${brand}${navigation}${actions}
</header>`,
    imports: slots.imports([
      `import { ${headerImports.join(', ')} } from '@allianz/ng-aquila/header';`,
      "import { NxFigureComponent } from '@allianz/ng-aquila/image';",
      ...routerImports,
    ]),
    id: 'nx-header-primary',
    metadata: { nestable: false },
  };
}

function secondaryRow() {
  const headerImports = ['NxHeaderRowDirective', ...navigationImports, ...actionImports];
  return {
    example: figma.html`<!-- Second row of a header nx-header. Put the primary content in its own nx-header-row. -->
<nx-header-row>${navigation}${actions}
</nx-header-row>`,
    imports: slots.imports([
      `import { ${headerImports.join(', ')} } from '@allianz/ng-aquila/header';`,
      ...routerImports,
    ]),
    id: 'nx-header-secondary',
    metadata: { nestable: true },
  };
}

export default isPrimary ? primaryRow() : secondaryRow();
