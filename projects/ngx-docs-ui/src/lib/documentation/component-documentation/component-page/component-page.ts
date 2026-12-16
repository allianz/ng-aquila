import { NxBadgeModule } from '@allianz/ng-aquila/badge';
import { NxPlainButtonComponent } from '@allianz/ng-aquila/button';
import { NxIconComponent } from '@allianz/ng-aquila/icon';
import { NxMessageModule } from '@allianz/ng-aquila/message';
import { NxTabsModule } from '@allianz/ng-aquila/tabs';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  Inject,
  inject,
  isDevMode,
  OnDestroy,
  Optional,
  signal,
} from '@angular/core';
import {
  ActivatedRoute,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { Subject } from 'rxjs';
import { filter, map, takeUntil } from 'rxjs/operators';

import { ComponentDescriptor } from '../../../core/manifest';
import { NX_DOCS_GITHUB_LINK, NXV_FEEDBACK_LINKS } from '../../../core/tokens';
import { ComponentService } from '../../../service/component.service';
import { ManifestService } from '../../../service/manifest.service';
import { ThemeSwitcherService } from '../../theme-switcher/theme-switcher.service';

export interface DocItem {
  id: string;
  name: string;
  packageName?: string;
  examples?: string[];
}

@Component({
  selector: 'nxv-single-component',
  templateUrl: 'component-page.html',
  styleUrls: ['component-page.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    NxMessageModule,
    NxBadgeModule,
    NxTabsModule,
    RouterLinkActive,
    RouterLink,
    RouterOutlet,
    NxPlainButtonComponent,
    NxIconComponent,
  ],
})
export class NxvComponentPage implements OnDestroy {
  protected componentDescriptor: ComponentDescriptor | null | undefined;

  tabs = [
    {
      label: 'Overview',
      path: 'overview',
      show: true,
    },
    {
      label: 'API',
      path: 'api',
      show: true,
    },
    {
      label: 'Slots',
      path: 'slots',
      show: false,
    },
  ];

  private readonly _githubLink = inject(NX_DOCS_GITHUB_LINK, { optional: true });

  private readonly _componentId = signal<string | null>(null);

  protected readonly sourceUrl = computed(() => {
    const id = this._componentId();
    const template = this._githubLink?.componentSourceUrl;
    return id && template ? template.replace('{id}', id) : null;
  });

  private readonly _destroyed = new Subject<void>();

  protected readonly aquilaThemeActive = computed(() =>
    this.themeSwitcherService.selectedTheme().name.includes('aquila'),
  );

  constructor(
    private readonly _route: ActivatedRoute,
    private readonly router: Router,
    private readonly manifestService: ManifestService,
    readonly componentService: ComponentService,
    readonly themeSwitcherService: ThemeSwitcherService,
    @Optional() @Inject(NXV_FEEDBACK_LINKS) readonly feedbackLinks: any | null,
  ) {
    // Listen to changes on the current route for the doc id (e.g. button/checkbox) and the
    // parent route for the section (material/cdk).
    _route.params
      .pipe(
        map((param) => param.id),
        takeUntil(this._destroyed),
      )
      .subscribe((id) => {
        if (this.manifestService.hasComponent(id)) {
          componentService.current.next(this.manifestService.getComponent(id));
        } else {
          // go to overview if not found
          this.router.navigate(['/']);
        }
      });

    componentService.current
      .pipe(
        filter((current) => Boolean(current)),
        takeUntil(this._destroyed),
      )
      .subscribe((component) => {
        this.componentDescriptor = component;
        this._componentId.set(component?.id ?? null);
        const apiTab = this.tabs.find((tab) => tab.path === 'api');
        if (apiTab) {
          apiTab.show = !component?.noApi;
        }
        const slotsTab = this.tabs.find((tab) => tab.path === 'slots');
        if (slotsTab) {
          // Only entry points with at least one <ng-content> get a generated slots page.
          slotsTab.show = !component?.noApi && this.manifestService.hasSlots(component!.id);
        }
      });
  }

  ngOnDestroy(): void {
    this._destroyed.next();
    this._destroyed.complete();
  }

  get activeTabs() {
    return this.tabs.filter((tab) => tab.show);
  }

  protected get isDevMode() {
    return isDevMode();
  }
}
