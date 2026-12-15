/// <reference types="@figma/code-connect/figma-types-no-require" />
import type { InstanceHandle } from 'figma';

// `executeTemplate()` returns no imports, so the table templates pass their parts' imports up as
// pairs in `metadata.props.imports` and turn them into statements at the end.
export type FigmaImport = [name: string, from: string];

// The main import of connected components whose templates do not publish theirs, by Figma layer name.
const MAIN_IMPORTS: { [name: string]: FigmaImport[] } = {
  Badge: [['NxBadgeComponent', '@allianz/ng-aquila/badge']],
  'Contained Button': [['NxButtonComponent', '@allianz/ng-aquila/button']],
  'Dropdown Inline': [
    ['NxFormfieldComponent', '@allianz/ng-aquila/formfield'],
    ['NxDropdownComponent', '@allianz/ng-aquila/dropdown'],
  ],
  Link: [['NxLinkComponent', '@allianz/ng-aquila/link']],
  Pagination: [['NxPaginationComponent', '@allianz/ng-aquila/pagination']],
  'Plain Button': [['NxPlainButtonComponent', '@allianz/ng-aquila/button']],
  'Text Input Inline': [
    ['NxFormfieldComponent', '@allianz/ng-aquila/formfield'],
    ['NxInputDirective', '@allianz/ng-aquila/input'],
  ],
};

/**
 * The imports of a rendered nested part: the ones it publishes in its props, else its main import,
 * else `undefined` so the caller can ask the developer to add them.
 */
export function nestedImports(
  node: InstanceHandle,
  template: ReturnType<InstanceHandle['executeTemplate']>,
): FigmaImport[] | undefined {
  return (
    (template.metadata?.props?.imports as FigmaImport[] | undefined) ?? MAIN_IMPORTS[node.name]
  );
}

/** One deduplicated `import` statement per package. */
export function importStatements(imports: FigmaImport[]) {
  const byPackage = new Map<string, Set<string>>();
  for (const [name, from] of imports) {
    byPackage.set(from, (byPackage.get(from) ?? new Set()).add(name));
  }
  return [...byPackage].map(
    ([from, names]) => `import { ${[...names].join(', ')} } from '${from}';`,
  );
}
