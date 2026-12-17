import { NxActionModule } from '@allianz/ng-aquila/action';
import {
  NxFlatTreeControl,
  NxFlatTreeNode,
  NxTreeFlatDataSource,
  NxTreeModule,
  NxTreeNode,
} from '@allianz/ng-aquila/tree';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  untracked,
} from '@angular/core';
import { IsActiveMatchOptions, RouterLink, RouterLinkActive } from '@angular/router';

import { NxvDocsNavigationService } from '../../../service/docs-navigation.service';

interface NavNode extends NxTreeNode {
  label: string;
  /** Section id, only set on sections. */
  sectionId?: string;
  /** Page link, only set on pages. */
  link?: string;
  /** Only active on its exact path, see `NxvNavSection.overview`. */
  exact?: boolean;
  count?: number;
  children?: NavNode[];
}

interface FlatNavNode extends NxFlatTreeNode {
  label: string;
  sectionId?: string;
  link?: string;
  exact?: boolean;
  count?: number;
}

@Component({
  selector: 'nxv-navigation',
  templateUrl: 'navigation.component.html',
  styleUrls: ['./navigation.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NxActionModule, NxTreeModule, RouterLinkActive, RouterLink],
  host: { '[class.nxv-nav--inverse]': 'inverse()' },
})
export class NavigationComponent {
  /** Whether the navigation sits on a dark (inverse) surface. */
  readonly inverse = input(false, { transform: booleanAttribute });

  private readonly _navigation = inject(NxvDocsNavigationService);

  protected readonly _treeControl = new NxFlatTreeControl<FlatNavNode>();
  protected readonly _dataSource = new NxTreeFlatDataSource<NavNode, FlatNavNode>(
    this._treeControl,
  );

  // The flattener creates new nodes on every data change, so expansion is kept by section id.
  private readonly _expandedSections = new Set<string>();

  protected readonly _exactMatch: IsActiveMatchOptions = {
    paths: 'exact',
    queryParams: 'ignored',
    fragment: 'ignored',
    matrixParams: 'ignored',
  };

  protected readonly _isSection = (_: number, node: FlatNavNode) => node.expandable;
  protected readonly _trackBy = (_: number, node: FlatNavNode) => node.sectionId ?? node.link;

  constructor() {
    const expansion = this._treeControl.expansionModel.changed.subscribe(({ added, removed }) => {
      added.forEach((node) => node.sectionId && this._expandedSections.add(node.sectionId));
      removed.forEach((node) => node.sectionId && this._expandedSections.delete(node.sectionId));
    });
    inject(DestroyRef).onDestroy(() => expansion.unsubscribe());

    effect(() => {
      const sections = this._navigation.sections();
      untracked(() => {
        this._dataSource.data = sections.map((section) => ({
          label: section.label,
          sectionId: section.id,
          count: section.items.length,
          children: [
            ...(section.overview ? [{ ...section.overview, exact: true }] : []),
            ...section.items.map((item) => ({ label: item.label, link: item.link })),
          ],
        }));
        const expanded = this._treeControl.dataNodes.filter(
          (node) => node.sectionId && this._expandedSections.has(node.sectionId),
        );
        this._treeControl.expansionModel.select(...expanded);
      });
    });

    // Opens the section of the current page, without closing the ones the user opened.
    effect(() => {
      const sectionId = this._navigation.active()?.section.id;
      if (!this._navigation.sections().length) {
        return;
      }
      untracked(() => {
        const node = this._treeControl.dataNodes.find((n) => n.sectionId === sectionId);
        if (node) {
          this._treeControl.expand(node);
        }
      });
    });
  }
}
