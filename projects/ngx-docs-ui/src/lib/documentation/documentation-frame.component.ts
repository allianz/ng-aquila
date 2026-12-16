import { NxErrorModule } from '@allianz/ng-aquila/base';
import { NxButtonModule } from '@allianz/ng-aquila/button';
import { NxHeaderModule } from '@allianz/ng-aquila/header';
import { NxIconModule } from '@allianz/ng-aquila/icon';
import { NxLinkModule } from '@allianz/ng-aquila/link';
import { NxMessageModule, NxMessageToastService } from '@allianz/ng-aquila/message';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { AsyncPipe, DOCUMENT, NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  Inject,
  inject,
  InjectionToken,
  OnDestroy,
  Optional,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, NavigationStart, Router, RouterLink, RouterOutlet } from '@angular/router';
import { fromEvent, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import {
  NX_ANNOUNCEMENT,
  NX_DOCS_GITHUB_LINK,
  NX_DOCS_HEADER_SLOT,
  NX_DOCS_LOGO_PATH,
} from '../core/tokens';
import { GithubLinkConfig, LogoPath, NxAnnouncement } from '../core/types';
import { NxvDocsNavigationService } from '../service/docs-navigation.service';
import { ManifestService } from '../service/manifest.service';
import { NavigationComponent } from './component-documentation/navigation/navigation.component';
import { NxVersionSelectComponent } from './component-documentation/version-select/version-select.component';
import { CssVarSidebarComponent } from './css-vars-sandbox/css-var-sidebar-component';
import { Egg } from './egg';
import { RabbitHole } from './rabbit-hole.service';
import { NxvRangoliComponent } from './rangoli/rangoli.component';
import { NxvSearchInputComponent } from './search-input/search-input.component';
import { NxvThemeSwitcherComponent } from './theme-switcher/theme-switcher.component';
import { GridType, Theme, ThemeSwitcherService } from './theme-switcher/theme-switcher.service';

export class NxDocFeatures {
  themeSwitcher = false;
}

export const NX_DOCS_FEATURE_FLAGS = new InjectionToken<NxDocFeatures>('NX_DOCS_FEATURE_FLAGS');

const HIDDEN_THEMES_PHRASES = ['scary', 'scared', 'spooky', 'spooked', 'halloween'];
const DIWALI_PHRASES = ['diwali', 'deepavali', 'deepawali', 'rangoli'];
const MAX_PHRASE_LENGTH = Math.max(
  ...[...HIDDEN_THEMES_PHRASES, ...DIWALI_PHRASES].map((p) => p.length),
);
const HALLOWEEN_FLYBY_DURATION = 26000;
const DIWALI_SHOW_DURATION = 16000;
// local time; the end date is exclusive
const DIWALI_SEASON = { start: new Date(2026, 10, 1), end: new Date(2026, 10, 16) };
const isDiwaliSeason = () => {
  const now = new Date();
  return now >= DIWALI_SEASON.start && now < DIWALI_SEASON.end;
};

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

const isHalloweenTheme = (theme: Theme) => theme.name.includes('halloween');

@Component({
  selector: 'nxv-viewer',
  templateUrl: 'documentation-frame.component.html',
  styleUrls: ['./documentation-frame.scss'],
  host: {
    '[class.hide-nav]': 'hideNavigation',
  },
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    NxHeaderModule,
    NxErrorModule,
    NxLinkModule,
    NxMessageModule,
    RouterLink,
    NxvSearchInputComponent,
    NavigationComponent,
    NgTemplateOutlet,
    CdkScrollable,
    NxvThemeSwitcherComponent,
    NxVersionSelectComponent,
    NgComponentOutlet,
    NxvRangoliComponent,
    NxButtonModule,
    NxIconModule,
    RouterOutlet,
    FormsModule,
    CssVarSidebarComponent,
    AsyncPipe,
  ],
})
export class DocumentationFrameComponent implements OnDestroy, AfterViewInit {
  manifestFile!: Blob;

  /** Whether the rail is open as a drawer on small screens. */
  readonly drawerOpen = signal(false);

  showThemingSwitcher = false;
  // TODO set this according to the calling application (injection token?), always there right now
  showThemingSidebar = false;

  showAnnouncement = false;

  hideNavigation = false;

  cssVarSidebar = viewChild(CssVarSidebarComponent);
  private readonly _hiddenThemeToast = viewChild.required<TemplateRef<unknown>>('hiddenThemeToast');
  private readonly _diwaliToast = viewChild.required<TemplateRef<unknown>>('diwaliToast');

  protected readonly _showHalloweenFlyby = signal(false);
  private readonly _halloweenFlybyReplays = signal(0);

  protected readonly _showDiwaliShow = signal(false);
  protected readonly _diwaliFireworks = range(9);
  protected readonly _diwaliSparks = range(16);
  protected readonly _diwaliDiyas = range(7);
  private _diwaliShowTimeout?: ReturnType<typeof setTimeout>;
  private _diwaliGreeted = false;

  protected readonly _isA1 = computed(
    () => this._themeSwitcherService.selectedTheme().family === 'a1',
  );
  /** A1 draws the rail in the inverse color context, see `--nxv-rail-background`. */
  protected readonly _railInverse = this._isA1;

  readonly isA1DarkTheme = computed(() => {
    const name = this._themeSwitcherService.selectedTheme().name;
    return name.includes('allianz-one') && name.includes('dark');
  });

  private readonly _isAquila = computed(
    () => (this._themeSwitcherService.selectedTheme().family ?? 'aquila') === 'aquila',
  );
  protected readonly _railDark = computed(() => this._isA1() || this._isAquila());
  protected readonly _pageDark = computed(() => this.isA1DarkTheme() || this._isAquila());

  protected readonly _isHalloweenTheme = computed(() =>
    isHalloweenTheme(this._themeSwitcherService.selectedTheme()),
  );

  private readonly _isDiwaliSeason = isDiwaliSeason();

  /** During the season, Diwali decorates every theme except Halloween, which has its own. */
  protected readonly _isDiwali = computed(() => this._isDiwaliSeason && !this._isHalloweenTheme());

  private readonly _document = inject(DOCUMENT);

  protected readonly _navigation = inject(NxvDocsNavigationService);

  private readonly _messageToast = inject(NxMessageToastService);

  private readonly _destroyed = new Subject<void>();

  constructor(
    readonly manifestService: ManifestService,
    private readonly _rabbitHole: RabbitHole,
    private readonly _route: ActivatedRoute,
    private readonly _router: Router,
    protected readonly _themeSwitcherService: ThemeSwitcherService,
    @Optional() @Inject(NX_DOCS_FEATURE_FLAGS) private readonly _featureFlags: NxDocFeatures | null,
    @Inject(NX_DOCS_LOGO_PATH) readonly logoPath: LogoPath,
    @Inject(NX_DOCS_GITHUB_LINK) readonly githubLinkConfig: GithubLinkConfig,
    @Optional() @Inject(NX_DOCS_HEADER_SLOT) readonly headerSlot: { new (): Component },
    @Optional() @Inject(NX_ANNOUNCEMENT) readonly announcement: NxAnnouncement,
  ) {
    this.showThemingSwitcher = this._featureFlags ? this._featureFlags.themeSwitcher : false;
    this.showAnnouncement = this.announcement && this.announcement?.endTime >= new Date();

    const themeQuery = this._route.snapshot.queryParamMap.get('theme');
    const gridTypeQuery = this._route.snapshot.queryParamMap.get('gridType') as GridType | null;

    const themeFromQuery = themeQuery ? this._themeSwitcherService.get(themeQuery) : undefined;
    const gridTypeFromQuery =
      gridTypeQuery === 'default' || gridTypeQuery === 'functional' ? gridTypeQuery : undefined;
    this._themeSwitcherService.initializeTheme(themeFromQuery, gridTypeFromQuery);

    this._rabbitHole.showThemeEgg.pipe(takeUntil(this._destroyed)).subscribe((showTheming) => {
      console.log('rabbit hole', showTheming);
      if (showTheming) {
        this._themeSwitcherService.switchTheme(this._themeSwitcherService.selectedTheme());
      } else if (themeFromQuery) {
        this._themeSwitcherService.switchTheme(themeFromQuery);
      } else {
        this._themeSwitcherService.removeTheming();
      }
      if (!this._featureFlags?.themeSwitcher) {
        this.showThemingSwitcher = showTheming;
      }
      this.showThemingSidebar = showTheming;
    });

    this.hideNavigation = !!this._route.snapshot.queryParamMap.get('hideNav');

    effect(() => {
      if (this.cssVarSidebar()) {
        this.cssVarSidebar()?.reset();
      }
    });

    let typed = '';
    let flybyRequestedByPhrase = false;
    fromEvent<KeyboardEvent>(this._document, 'keydown')
      .pipe(takeUntil(this._destroyed))
      .subscribe((event) => {
        if (event.key === 'Escape') {
          this._showHalloweenFlyby.set(false);
          this._stopDiwaliShow();
          this.drawerOpen.set(false);
          return;
        }
        if (event.key.length !== 1) {
          return;
        }
        typed = (typed + event.key.toLowerCase()).slice(-MAX_PHRASE_LENGTH);
        if (this._isDiwaliSeason && DIWALI_PHRASES.some((phrase) => typed.endsWith(phrase))) {
          this._playDiwaliShow();
        }
        if (HIDDEN_THEMES_PHRASES.some((phrase) => typed.endsWith(phrase))) {
          const wasLocked = this._themeSwitcherService.unlockHiddenThemes();
          const halloweenTheme = this._themeSwitcherService
            .themes()
            .find((t) => t.hidden && isHalloweenTheme(t));
          // without a visible switcher there would be no way back from a persisted theme
          if (!halloweenTheme || !this.showThemingSwitcher) {
            return;
          }
          if (!this._isHalloweenTheme()) {
            flybyRequestedByPhrase = true;
            this._themeSwitcherService.switchTheme(halloweenTheme);
          } else if (!this._showHalloweenFlyby()) {
            flybyRequestedByPhrase = true;
            this._halloweenFlybyReplays.update((n) => n + 1);
          }
          if (wasLocked) {
            this._messageToast.openFromTemplate(this._hiddenThemeToast(), { duration: 8000 });
          }
        }
      });

    effect(() => {
      this._document.body.classList.toggle('nxv-halloween', this._isHalloweenTheme());
      this._document.body.classList.toggle('nxv-diwali', this._isDiwali());
    });

    effect((onCleanup) => {
      this._halloweenFlybyReplays();
      const requested = flybyRequestedByPhrase;
      flybyRequestedByPhrase = false;
      // Typing the phrase is an explicit opt-in, so it overrides reduced motion; a stored theme on load is not.
      const reducedMotion = this._document.defaultView?.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches;
      if (!this._isHalloweenTheme() || (reducedMotion && !requested)) {
        return;
      }
      this._showHalloweenFlyby.set(true);
      const timeout = setTimeout(
        () => this._showHalloweenFlyby.set(false),
        HALLOWEEN_FLYBY_DURATION,
      );
      onCleanup(() => {
        clearTimeout(timeout);
        this._showHalloweenFlyby.set(false);
      });
    });

    effect(() => {
      // we need this that the effect fires
      const theme = this._themeSwitcherService.selectedTheme();
      if (this.cssVarSidebar()) {
        this.cssVarSidebar()?.reset();
      }
    });

    this._router.events.pipe(takeUntil(this._destroyed)).subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.drawerOpen.set(false);
      }
    });
  }

  private _playDiwaliShow() {
    if (this._showDiwaliShow()) {
      return;
    }
    this._showDiwaliShow.set(true);
    this._diwaliShowTimeout = setTimeout(() => this._stopDiwaliShow(), DIWALI_SHOW_DURATION);
    if (!this._diwaliGreeted) {
      this._diwaliGreeted = true;
      this._messageToast.openFromTemplate(this._diwaliToast(), { duration: 8000 });
    }
  }

  private _stopDiwaliShow() {
    clearTimeout(this._diwaliShowTimeout);
    this._showDiwaliShow.set(false);
  }

  ngAfterViewInit(): void {
    this.hideEggs();
  }

  onSubmit() {
    const reader = new FileReader();

    reader.onload = (result) => {
      const manifestData = JSON.parse(reader.result as string);
      this.manifestService.update(manifestData);
    };

    reader.readAsText(this.manifestFile);
  }

  onFileChange(event: any) {
    this.manifestFile = event.currentTarget.files[0];
  }

  hideEggs() {
    new Egg()
      .addCode(
        'left,t,right',
        () => {
          this._rabbitHole.toggleTheming();
        },
        undefined,
      )
      .listen();
  }

  clearStyleTags(tags: HTMLCollection) {
    const attributes = ['data-cssvars', 'data-cssvars-job', 'data-cssvars-group'];
    for (let i = 0; i < tags.length; i++) {
      const el = tags[i];
      const dataCssVarAttr = el.getAttribute('data-cssvars');
      if (dataCssVarAttr && dataCssVarAttr === 'out') {
        el.parentNode?.removeChild(el);
      } else {
        attributes.forEach((attr) => el.removeAttribute(attr));
      }
    }
  }

  ngOnDestroy(): void {
    this._document.body.classList.remove('nxv-halloween', 'nxv-diwali');
    clearTimeout(this._diwaliShowTimeout);
    this._destroyed.next();
    this._destroyed.complete();
  }
}
