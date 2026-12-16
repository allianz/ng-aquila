import { NxPlainButtonComponent } from '@allianz/ng-aquila/button';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DOCUMENT,
  Inject,
  input,
  NgZone,
  OnDestroy,
  signal,
} from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router, RouterLink } from '@angular/router';
import { fromEvent, Subject } from 'rxjs';
import { auditTime, takeUntil } from 'rxjs/operators';

const DOCS_PRIVATE_CLASS_SELECTOR = '.docs-private';
/** The shell's scroll container, see `documentation-frame.component.html`. */
const SCROLL_CONTAINER_SELECTOR = 'main';
const DOCS_PUBLIC_CLASS_SELECTOR = '.docs-public';
const DOCS_SECTION_VISIBILITY_CLASSES = [
  'docs-a1',
  'docs-ndbx',
  'docs-hide-a1',
  'docs-hide-ndbx',
] as const;

export interface Link {
  /* id of the section*/
  id: string;

  /* header type h3/h4 */
  type: string;

  /* name of the anchor */
  name: string;

  /* If the anchor should be available only for private packages */
  private: boolean;

  /* If the anchor should only be shown in the public documentation. */
  public: boolean;

  /* If the anchor should only be shown in the A1 documentation. */
  visibility: string | null;
}

@Component({
  selector: 'nxv-table-of-contents',
  styleUrls: ['./table-of-contents.scss'],
  templateUrl: './table-of-contents.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NxPlainButtonComponent, RouterLink],
})
export class NxvTableOfContentsComponent implements OnDestroy, AfterViewInit {
  readonly container = input.required<string>();

  links: Link[] = [];

  /** Id of the section that is currently read, highlighted in the list. */
  protected readonly _activeId = signal<string | null>(null);

  _rootUrl = this._router.url.split('#')[0];

  headerSelectors =
    '.docs-markdown--h2, .docs-api-h2, .docs-markdown--h3, .docs-markdown--h4, .docs-api-h3, .docs-api-h4';

  private readonly _urlFragment = '';
  scrollingSubscription: any;

  private readonly _destroyed = new Subject<void>();

  constructor(
    private readonly _router: Router,
    private readonly _route: ActivatedRoute,
    @Inject(DOCUMENT) private readonly _document: Document,
    private readonly _cdr: ChangeDetectorRef,
    private readonly _ngZone: NgZone,
  ) {
    this._router.events.pipe(takeUntil(this._destroyed)).subscribe((event) => {
      if (event instanceof NavigationEnd) {
        const rootUrl = _router.url.split('#')[0];
        if (rootUrl !== this._rootUrl) {
          this.refresh();
          this._rootUrl = rootUrl;
        }
      }
    });
  }

  scrollIntoview(id: string | null) {
    if (!id) {
      return;
    }
    this._document.getElementById(id)?.scrollIntoView();
    // the last sections can't scroll up to the header, so the click decides
    this._activeId.set(id);
  }

  scrollToTop() {
    this._scrollContainer()?.scrollTo({ top: 0 });
  }

  ngAfterViewInit(): void {
    Promise.resolve().then(() => this.refresh());

    const container = this._scrollContainer();
    if (container) {
      this._ngZone.runOutsideAngular(() =>
        fromEvent(container, 'scroll', { passive: true })
          .pipe(auditTime(50), takeUntil(this._destroyed))
          .subscribe(() => this._updateActiveLink()),
      );
    }
  }

  ngOnDestroy(): void {
    this._destroyed.next();
    this._destroyed.complete();
  }

  refresh(): void {
    this.links = this.createLinks();

    this.scrollIntoview(this._route.snapshot.fragment);
    this._updateActiveLink();
    this._cdr.detectChanges();
  }

  private _scrollContainer(): HTMLElement | null {
    return this._document.querySelector(SCROLL_CONTAINER_SELECTOR);
  }

  /** The active section is the last visible heading that has scrolled past the sticky header. */
  private _updateActiveLink() {
    const container = this._scrollContainer();
    if (!container || !this.links.length) {
      this._activeId.set(null);
      return;
    }
    const threshold =
      container.getBoundingClientRect().top +
      parseFloat(getComputedStyle(container).scrollPaddingTop || '0') +
      8;
    let activeId = this.links[0].id;
    for (const link of this.links) {
      const header = this._document.getElementById(link.id);
      // headers of sections hidden for the current theme have no layout box
      if (!header?.offsetParent) {
        continue;
      }
      if (header.getBoundingClientRect().top > threshold) {
        break;
      }
      activeId = link.id;
    }
    this._activeId.set(activeId);
  }

  private createLinks(): Link[] {
    if (this._rootUrl === '/guides/CHANGELOG') {
      return [];
    }

    const links = [];
    const headers = Array.from(
      this._document.querySelectorAll(this.headerSelectors),
    ) as HTMLElement[];

    if (headers.length) {
      for (const header of headers) {
        // remove the 'link' icon name from the inner text
        const name = header.innerText.trim().replace(/^link/, '');
        links.push({
          name,
          type: header.tagName.toLowerCase(),
          id: header.id,
          private: header.matches(`${DOCS_PRIVATE_CLASS_SELECTOR} .${header.classList[0]}`),
          public: header.matches(`${DOCS_PUBLIC_CLASS_SELECTOR} .${header.classList[0]}`),
          visibility:
            DOCS_SECTION_VISIBILITY_CLASSES.find((className) => header.closest(`.${className}`)) ??
            null,
        });
      }
    }
    return links;
  }
}
