import { NX_SURFACE } from '@allianz/ng-aquila/surface';
import { IdGenerationService } from '@allianz/ng-aquila/utils';
import { InputModalityDetector } from '@angular/cdk/a11y';
import {
  Overlay,
  OverlayConfig,
  OverlayContainer,
  OverlayRef,
  ScrollStrategy,
} from '@angular/cdk/overlay';
import { ComponentPortal, ComponentType, TemplatePortal } from '@angular/cdk/portal';
import {
  Inject,
  inject,
  Injectable,
  InjectionToken,
  Injector,
  OnDestroy,
  Optional,
  SkipSelf,
  StaticProvider,
  TemplateRef,
} from '@angular/core';
import { defer, Observable, Subject } from 'rxjs';
import { startWith, takeUntil } from 'rxjs/operators';

import { NxModalConfig } from './modal-config';
import { NxModalContainer } from './modal-container.component';
import { NxModalRef } from './modal-ref';

/** Injection token that can be used to access the data that was passed in to a modal. */
export const NX_MODAL_DATA = new InjectionToken<any>('NxModalData');

/** Injection token that can be used to specify default modal options. */
export const NX_MODAL_DEFAULT_OPTIONS = new InjectionToken<NxModalConfig>(
  'nx-modal-default-options',
);

/** Injection token that determines the scroll handling while a modal is open. */
export const NX_MODAL_SCROLL_STRATEGY = new InjectionToken<() => ScrollStrategy>(
  'nx-modal-scroll-strategy',
  {
    providedIn: 'root',
    factory: () => {
      const overlay = inject(Overlay);
      return () => overlay.scrollStrategies.block();
    },
  },
);
export const INERT_EXCEPTION_SELECTORS = new InjectionToken<string[]>(
  'Selector for element that should be exept from inert',
  {
    providedIn: 'root',
    factory: () => ['#onetrust-consent-sdk'],
  },
);
/**
 * @docs-private
 */
export function NX_MODAL_SCROLL_STRATEGY_PROVIDER_FACTORY(overlay: Overlay): () => ScrollStrategy {
  return () => overlay.scrollStrategies.block();
}

/**
 * @docs-private
 */
export const NX_MODAL_SCROLL_STRATEGY_PROVIDER = {
  provide: NX_MODAL_SCROLL_STRATEGY,
  useFactory: NX_MODAL_SCROLL_STRATEGY_PROVIDER_FACTORY,
  deps: [Overlay],
};

/**
 * Service to open Material Design modal modals.
 */
@Injectable({ providedIn: 'root' })
export class NxDialogService implements OnDestroy {
  private readonly _openModalsAtThisLevel: NxModalRef<any>[] = [];
  private readonly _afterAllClosedAtThisLevel = new Subject<void>();
  private readonly _afterOpenedAtThisLevel = new Subject<NxModalRef<any>>();
  private readonly _ariaHiddenElements = new Map<Element, string | null>();
  private readonly _liveAnnouncerOriginalParents = new Map<
    OverlayRef,
    { element: Element; parent: Element }
  >();

  /** Keeps track of the currently-open modals. */
  get openModals(): NxModalRef<any>[] {
    return this._parentDialogService
      ? this._parentDialogService.openModals
      : this._openModalsAtThisLevel;
  }

  /** Keeps track of the currently aria-hidden elements. */
  get ariaHiddenElements(): Map<Element, string | null> {
    return this._parentDialogService
      ? this._parentDialogService.ariaHiddenElements
      : this._ariaHiddenElements;
  }

  /** Stream that emits when a modal has been opened. */
  get afterOpened(): Subject<NxModalRef<any>> {
    return this._parentDialogService
      ? this._parentDialogService.afterOpened
      : this._afterOpenedAtThisLevel;
  }

  get _afterAllClosed(): Subject<void> {
    const parent = this._parentDialogService;
    return parent ? parent._afterAllClosed : this._afterAllClosedAtThisLevel;
  }

  /**
   * Stream that emits when all open modal have finished closing.
   * Will emit on subscribe if there are no open modals to begin with.
   */
  readonly afterAllClosed: Observable<void> = defer(() =>
    this.openModals.length ? this._afterAllClosed : this._afterAllClosed.pipe(startWith(undefined)),
  ) as Observable<any>;

  private readonly _destroyed = new Subject<void>();

  /** Strategy factory that will be used to handle scrolling while the modal panel is open. */
  private readonly _scrollStrategyFactory = this._defaultScrollStrategyFactory;

  constructor(
    private readonly _overlay: Overlay,
    private readonly _injector: Injector,
    @Optional()
    @Inject(NX_MODAL_DEFAULT_OPTIONS)
    private readonly _defaultOptions: NxModalConfig | null,
    @Optional() @SkipSelf() private readonly _parentDialogService: NxDialogService | null,
    private readonly _overlayContainer: OverlayContainer,
    @Inject(NX_MODAL_SCROLL_STRATEGY)
    private readonly _defaultScrollStrategyFactory: () => ScrollStrategy,
    @Inject(INERT_EXCEPTION_SELECTORS) private readonly _inertSelectors: string[],
  ) {
    // Injected for its side effect only: the InputModalityDetector attaches its document listeners
    // when it is first injected, so it has to exist before the interaction that opens a modal. The
    // modal container cannot do this, as it is created *after* that interaction and would miss it.
    inject(InputModalityDetector);
  }

  /**
   * Opens a modal modal containing the given component.
   * @param componentOrTemplateRef Type of the component to load into the dialog, or a TemplateRef to instantiate as the modal content.
   * @param config Extra configuration options.
   * @returns Reference to the newly-opened modal.
   */
  open<T, D = any, R = any>(
    componentOrTemplateRef: ComponentType<T> | TemplateRef<T>,
    config?: Partial<NxModalConfig<D>>,
  ): NxModalRef<T, R> {
    config = _applyConfigDefaults(config, this._defaultOptions);

    if (config.id && this.getModalById(config.id)) {
      throw Error(`Modal with id "${config.id}" exists already. The modal id must be unique.`);
    }

    const overlayRef = this._createOverlay(config);
    let modalRef: NxModalRef<T, R>;
    try {
      const modalContainer = this._attachModalContainer(overlayRef, config);
      modalRef = this._attachModalContent<T, R>(
        componentOrTemplateRef,
        modalContainer,
        overlayRef,
        config,
      );
    } catch (error) {
      // The modal never reached `openModals`, so `closeAll()` couldn't remove the backdrop.
      overlayRef.dispose();
      throw error;
    }
    // Move LiveAnnouncer into modal container so it's accessible with aria-modal
    this._moveLiveAnnouncerToModal(overlayRef);

    // If this is the first modal that we're opening, hide all the non-overlay content.
    if (!this.openModals.length) {
      this._hideNonModalContentFromAssistiveTechnology();
    }

    this.openModals.push(modalRef);

    modalRef.beforeClosed().subscribe(() => {
      // Move LiveAnnouncer back to the root
      this._restoreLiveAnnouncerToOriginalParent(overlayRef);
      this._removeOpenModal(modalRef);
    });
    this.afterOpened.next(modalRef);

    return modalRef;
  }

  /**
   * Closes all of the currently-open modals.
   */
  closeAll(): void {
    this._closeModals(this.openModals);
  }

  /**
   * Finds an open modal by its id.
   * @param id ID to use when looking up the modal.
   */
  getModalById(id: string): NxModalRef<any> | undefined {
    return this.openModals.find((modal) => modal.id === id);
  }

  ngOnDestroy(): void {
    this._destroyed.next();
    this._destroyed.complete();

    // Only close the modals at this level on destroy
    // since the parent service may still be active.
    this._closeModals(this._openModalsAtThisLevel);
    this._afterAllClosedAtThisLevel.complete();
    this._afterOpenedAtThisLevel.complete();
  }

  /**
   * Creates the overlay into which the modal will be loaded.
   * @param config The modal configuration.
   * @returns A promise resolving to the OverlayRef for the created overlay.
   */
  private _createOverlay(config: NxModalConfig): OverlayRef {
    const overlayConfig = this._getOverlayConfig(config);
    return this._overlay.create(overlayConfig);
  }

  /**
   * Creates an overlay config from a modal config.
   * @param modalConfig The modal configuration.
   * @returns The overlay configuration.
   */
  private _getOverlayConfig(modalConfig: NxModalConfig): OverlayConfig {
    // Default horizontal margin so a modal keeps a gap from the viewport edges.
    // Skip it when an explicit horizontal position is given, as it would override
    // the requested left/right offset. Fullscreen is exempt: CDK ignores the offset
    // there, so the class still provides the gap.
    const hasHorizontalPosition =
      !modalConfig.fullscreen && !!(modalConfig.position?.left || modalConfig.position?.right);
    let panelClasses: string[] = hasHorizontalPosition ? [] : ['nx-modal--x-margin'];
    if (modalConfig.panelClass) {
      panelClasses = Array.isArray(modalConfig.panelClass)
        ? [...panelClasses, ...modalConfig.panelClass]
        : [...panelClasses, modalConfig.panelClass];
    }

    const state = new OverlayConfig({
      positionStrategy: this._overlay.position().global(),
      scrollStrategy: modalConfig.scrollStrategy || this._scrollStrategyFactory(),
      panelClass: panelClasses,
      hasBackdrop: modalConfig.hasBackdrop,
      minWidth: modalConfig.minWidth,
      minHeight: modalConfig.minHeight,
      maxWidth: modalConfig.maxWidth,
      maxHeight: modalConfig.maxHeight,
      disposeOnNavigation: modalConfig.closeOnNavigation,
      direction: modalConfig.direction,
    });

    if (modalConfig.backdropClass) {
      state.backdropClass = modalConfig.backdropClass;
    }

    if (modalConfig.fullscreen) {
      state.maxWidth = '';
      state.maxHeight = '';
    }

    return state;
  }

  /**
   * Attaches an NxModalContainer to a dialog's already-created overlay.
   * @param overlay Reference to the dialog's underlying overlay.
   * @param config The modal configuration.
   * @returns A promise resolving to a ComponentRef for the attached container.
   */
  private _attachModalContainer(overlay: OverlayRef, config: NxModalConfig): NxModalContainer {
    const injector = Injector.create({
      parent: this._getParentInjector(config),
      providers: [{ provide: NxModalConfig, useValue: config }],
    });

    const containerPortal = new ComponentPortal(
      NxModalContainer,
      config.viewContainerRef,
      injector,
    );
    const containerRef = overlay.attach<NxModalContainer>(containerPortal);

    return containerRef.instance;
  }

  private readonly idService = inject(IdGenerationService);

  /**
   * Attaches the user-provided component to the already-created NxModalContainer.
   * @param componentOrTemplateRef The type of component being loaded into the dialog, or a TemplateRef to instantiate as the content.
   * @param modalContainer Reference to the wrapping NxModalContainer.
   * @param overlayRef Reference to the overlay in which the modal resides.
   * @param config The modal configuration.
   * @returns A promise resolving to the NxModalRef that should be returned to the user.
   */
  private _attachModalContent<T, R>(
    componentOrTemplateRef: ComponentType<T> | TemplateRef<T>,
    modalContainer: NxModalContainer,
    overlayRef: OverlayRef,
    config: NxModalConfig,
  ): NxModalRef<T, R> {
    // Create a reference to the modal we're creating in order to give the user a handle
    // to modify and close it.

    const modalRef = new NxModalRef<T, R>(
      overlayRef,
      modalContainer,
      config.id ?? this.idService.nextId('nx-modal'),
    );

    // If fullscreen is set to true, set the width and height to be the the fullscreen with and height
    // Add a class for styling the fullscreen modal
    if (config.fullscreen) {
      config.width = '100%';
      config.height = '100%';
      overlayRef.addPanelClass('is-fullscreen');
    }

    // When the modal backdrop is clicked, we want to close it.
    if (config.hasBackdrop) {
      overlayRef
        .backdropClick()
        .pipe(takeUntil(this._destroyed))
        .subscribe(() => {
          if (!modalRef.disableClose) {
            modalRef.close();
          }
        });
    }

    if (componentOrTemplateRef instanceof TemplateRef) {
      const injector = this._createInjector<T>(
        config,
        modalRef,
        modalContainer,
        config.injector ?? Injector.NULL,
      );
      modalContainer.attachTemplatePortal(
        new TemplatePortal<T>(
          componentOrTemplateRef,
          null!,
          { $implicit: config.data, modalRef } as any,
          injector,
        ),
      );
    } else {
      const injector = this._createInjector<T>(
        config,
        modalRef,
        modalContainer,
        this._getParentInjector(config),
      );
      const contentRef = modalContainer.attachComponentPortal<T>(
        new ComponentPortal(
          componentOrTemplateRef,
          config.viewContainerRef,
          injector,
          null,
          config.bindings,
        ),
      );
      modalRef.componentInstance = contentRef.instance;
      modalRef._componentRef = contentRef;
    }

    modalRef.updateSize(config.width, config.height).updatePosition(config.position);

    return modalRef;
  }

  /**
   * Creates a custom injector to be used inside the modal. This allows a component loaded inside
   * of a modal to close itself and, optionally, to return a value.
   * @param config Config object that is used to construct the modal.
   * @param modalRef Reference to the modal.
   * @param modalContainer Modal container element that wraps all of the contents.
   * @param parent Parent of the created injector.
   * @returns The custom injector that can be used inside the modal.
   */
  private _createInjector<T>(
    config: NxModalConfig,
    modalRef: NxModalRef<T>,
    modalContainer: NxModalContainer,
    parent: Injector,
  ): Injector {
    const userProviders =
      typeof config.providers === 'function'
        ? config.providers(modalRef, config, modalContainer)
        : (config.providers ?? []);

    // The NxModalContainer is injected in the portal as the NxModalContainer and the dialog's
    // content are created out of the same ViewContainerRef and as such, are siblings for injector
    // purposes. To allow the hierarchy that is expected, the NxModalContainer is explicitly
    // added to the injection tokens.
    // For a token provided twice, the last provider wins, so user providers can override these.
    const providers: StaticProvider[] = [
      { provide: NxModalContainer, useValue: modalContainer },
      { provide: NX_MODAL_DATA, useValue: config.data },
      { provide: NxModalRef, useValue: modalRef },
      // The modal renders in the overlay container with its own background, so its content must not
      // adapt to a surface the trigger happens to sit on. This has to be blocked here rather than on
      // NxModalContainer: the content's injector parent is the trigger's, not the container's.
      { provide: NX_SURFACE, useValue: undefined },
      ...userProviders,
    ];

    const injector = Injector.create({ parent, providers });
    modalRef.afterClosed().subscribe(() => injector.destroy());
    return injector;
  }

  private _getParentInjector(config: NxModalConfig): Injector {
    return config.injector ?? config.viewContainerRef?.injector ?? this._injector;
  }

  /**
   * Removes a modal from the array of open modals.
   * @param modalRef Modal to be removed.
   */
  private _removeOpenModal(modalRef: NxModalRef<any>) {
    const modalIndex = this.openModals.indexOf(modalRef);
    if (modalIndex === -1) {
      return;
    }

    this.openModals.splice(modalIndex, 1);

    // If all the modals were closed, remove/restore the `aria-hidden` and `inert`
    // to a the siblings and emit to the `afterAllClosed` stream.
    if (this.openModals.length) {
      return;
    }

    // Restore `aria-hidden` and `inert` attributes to siblings and emit `afterAllClosed`.
    this.ariaHiddenElements.forEach((previousValue, element) => {
      if (previousValue) {
        element.setAttribute('aria-hidden', previousValue);
        element.setAttribute('inert', previousValue);
      } else {
        element.removeAttribute('aria-hidden');
        element.removeAttribute('inert');
      }
    });

    this.ariaHiddenElements.clear();
    this._afterAllClosed.next();
  }

  /**
   * Hides all of the content that isn't an overlay from assistive technology.
   */
  private _hideNonModalContentFromAssistiveTechnology() {
    const overlayContainer = this._overlayContainer.getContainerElement();

    // Ensure that the overlay container is attached to the DOM.
    if (!overlayContainer.parentElement) {
      return;
    }

    Array.from(overlayContainer.parentElement.children).forEach((sibling) => {
      // Exclude setting inert for siblings that can be select by a selector from INERT_EXCEPTION_SELECTORS
      const isException = this._inertSelectors.some((selector) => sibling.matches(selector));
      if (
        sibling !== overlayContainer &&
        sibling.nodeName !== 'SCRIPT' &&
        sibling.nodeName !== 'STYLE' &&
        !sibling.hasAttribute('aria-live') &&
        !isException
      ) {
        const ariaHidden = sibling.getAttribute('aria-hidden');
        const inert = sibling.getAttribute('inert');

        this.ariaHiddenElements.set(sibling, ariaHidden);
        this.ariaHiddenElements.set(sibling, inert);

        sibling.setAttribute('aria-hidden', 'true');
        sibling.setAttribute('inert', 'true');
      }
    });
  }

  /**
   * Moves the LiveAnnouncer element into the modal container, so that it will be visible in a11y tree.
   */
  private _moveLiveAnnouncerToModal(overlayRef: OverlayRef): void {
    const liveAnnouncerElement = document.querySelector('.cdk-live-announcer-element');

    const overlayElement = overlayRef.overlayElement;
    const modalContainerElement = overlayElement.querySelector('.nx-modal__container');

    if (!modalContainerElement || !liveAnnouncerElement || !liveAnnouncerElement.parentElement) {
      return;
    }

    this._liveAnnouncerOriginalParents.set(overlayRef, {
      element: liveAnnouncerElement,
      parent: liveAnnouncerElement.parentElement,
    });

    modalContainerElement.appendChild(liveAnnouncerElement);
  }

  /**
   * Restores the LiveAnnouncer element back to document root.
   */
  private _restoreLiveAnnouncerToOriginalParent(overlayRef: OverlayRef): void {
    const movedElement = this._liveAnnouncerOriginalParents.get(overlayRef);

    if (!movedElement) {
      return;
    }

    const { element, parent } = movedElement;
    if (parent && element.parentElement !== parent) {
      parent.appendChild(element);
    }

    this._liveAnnouncerOriginalParents.delete(overlayRef);
  }

  /** Closes all of the modals in an array. */
  private _closeModals(modals: NxModalRef<any>[]) {
    let i = modals.length;

    while (i--) {
      // The `_openModals` property isn't updated after close until the rxjs subscription
      // runs on the next microtask, in addition to modifying the array as we're going
      // through it. We loop through all of them and call close without assuming that
      // they'll be removed from the list instantaneously.
      modals[i].close();
    }
  }
}

/**
 * Applies default options to the modal config. Merges in order: base defaults → user-provided
 * default options → call-site config, so that NX_MODAL_DEFAULT_OPTIONS overrides base defaults
 * but never silently drops properties (e.g. role) that are not set by the consumer. The base
 * `direction` is intentionally not seeded so an unset direction keeps falling back CDK default.
 * @param config Config to be modified.
 * @param defaultOptions Default options provided via NX_MODAL_DEFAULT_OPTIONS. Nullish means no defaults were provided.
 * @returns The new configuration object.
 */
function _applyConfigDefaults(
  config?: Partial<NxModalConfig>,
  defaultOptions?: Partial<NxModalConfig> | null,
): NxModalConfig {
  const baseDefaults = new NxModalConfig();
  // `direction` is the one base default with an external fallback: when it is left
  // unset, the CDK overlay falls back to the CDK default (which may be `rtl`). Seeding the base `'ltr'` here would always force LTR and silently
  // break RTL apps, so we drop it and only honour an explicitly provided direction.
  delete baseDefaults.direction;
  // Per-call only: global bindings would fail for every component that lacks those inputs.
  const sharedDefaults = { ...defaultOptions };
  delete sharedDefaults.injector;
  delete sharedDefaults.providers;
  delete sharedDefaults.bindings;
  return { ...baseDefaults, ...sharedDefaults, ...config };
}
