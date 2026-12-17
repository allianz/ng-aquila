import { computed, inject, Injectable } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs/operators';

import { GuideDescriptor, Manifest } from '../core/manifest';
import { ManifestService } from './manifest.service';

export interface NxvNavItem {
  label: string;
  link: string;
}

export interface NxvNavSection {
  id: string;
  label: string;
  /** Shown before `items` and not counted with them; only active on its exact path. */
  overview?: NxvNavItem;
  items: NxvNavItem[];
}

interface SectionDefinition {
  id: string;
  label: string;
  overview?: NxvNavItem;
  guideCategory?: string;
  componentCategories?: string[];
}

const SECTIONS: SectionDefinition[] = [
  { id: 'get-started', label: 'Get started', guideCategory: 'get-started' },
  { id: 'concepts', label: 'Concepts', componentCategories: ['general'] },
  {
    id: 'components',
    label: 'Components',
    overview: { label: 'Overview', link: '/documentation' },
    componentCategories: ['components'],
  },
  { id: 'utilities', label: 'Utilities', componentCategories: ['utilities', 'third-party'] },
  { id: 'resources', label: 'Resources', guideCategory: 'resources' },
];

const DEFAULT_GUIDE_CATEGORY = 'resources';

const byLabel = (a: NxvNavItem, b: NxvNavItem) =>
  a.label.localeCompare(b.label, 'en', { sensitivity: 'base' });

const byOrderThenLabel = (a: GuideDescriptor, b: GuideDescriptor) =>
  (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER) ||
  a.title.localeCompare(b.title, 'en', { sensitivity: 'base' });

const isActiveLink = (path: string, link: string) => path === link || path.startsWith(`${link}/`);

/** Builds the rail navigation from the manifest and tracks which entry the router shows. */
@Injectable({ providedIn: 'root' })
export class NxvDocsNavigationService {
  private readonly _manifestService = inject(ManifestService);
  private readonly _router = inject(Router);

  private readonly _manifest = toSignal(this._manifestService.manifest, {
    initialValue: { components: [], guides: [], examples: [], api: [] } as Manifest,
  });

  private readonly _path = toSignal(
    this._router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects.split(/[#?]/)[0]),
    ),
    { initialValue: this._router.url.split(/[#?]/)[0] },
  );

  readonly sections = computed<NxvNavSection[]>(() => {
    const { components, guides } = this._manifest();
    const knownCategories = new Set(SECTIONS.flatMap((s) => s.componentCategories ?? []));

    const sections = SECTIONS.map((definition): NxvNavSection => {
      const items: NxvNavItem[] = definition.guideCategory
        ? guides
            .filter((g) => (g.category ?? DEFAULT_GUIDE_CATEGORY) === definition.guideCategory)
            .sort(byOrderThenLabel)
            .map((g) => ({ label: g.title, link: `/guides/${g.id}` }))
        : components
            .filter((c) => definition.componentCategories!.includes(c.category.toLowerCase()))
            .map((c) => ({ label: c.title, link: `/documentation/${c.id}` }))
            .sort(byLabel);
      return { id: definition.id, label: definition.label, overview: definition.overview, items };
    });

    // Categories without a section of their own still have to be reachable.
    const otherCategories = [...new Set(components.map((c) => c.category.toLowerCase()))].filter(
      (category) => !knownCategories.has(category),
    );
    for (const category of otherCategories) {
      sections.splice(sections.length - 1, 0, {
        id: category,
        label: category.replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase()),
        items: components
          .filter((c) => c.category.toLowerCase() === category)
          .map((c) => ({ label: c.title, link: `/documentation/${c.id}` }))
          .sort(byLabel),
      });
    }

    return sections.filter((section) => section.items.length);
  });

  readonly active = computed<{ section: NxvNavSection; item: NxvNavItem } | null>(() => {
    const path = this._path();
    for (const section of this.sections()) {
      if (section.overview?.link === path) {
        return { section, item: section.overview };
      }
      const item = section.items.find((i) => isActiveLink(path, i.link));
      if (item) {
        return { section, item };
      }
    }
    return null;
  });

  /** Whether the router shows the landing page, which comes without the rail. */
  readonly isLanding = computed(() => this._path() === '/welcome');

  /** Trail shown in the content header, e.g. `Components / Button`. */
  readonly breadcrumb = computed<string[]>(() => {
    const active = this.active();
    if (active) {
      return [active.section.label, active.item.label];
    }
    const path = this._path();
    if (path.startsWith('/documentation')) {
      return ['Components', 'Overview'];
    }
    if (path.includes('/search')) {
      return ['Search'];
    }
    return [];
  });
}
