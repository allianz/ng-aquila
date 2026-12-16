import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Overlay, OverlayConfig, OverlayContainer, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal, ComponentType, TemplatePortal } from '@angular/cdk/portal';
import {
  ComponentRef,
  DOCUMENT,
  Inject,
  inject,
  Injectable,
  InjectionToken,
  Injector,
  OnDestroy,
  Optional,
  SkipSelf,
  TemplateRef,
} from '@angular/core';

import { NxMessageModule } from '../message.module';
import { NxMessageToastComponent } from './message-toast.component';
import {
  NX_MESSAGE_TOAST_DEFAULT_WRAPPER_ID,
  NxMessageToastConfig,
  NxMessageToastData,
} from './message-toast-config';
import { NxMessageToastRef } from './message-toast-ref';

/** Injection token that can be used to specify default message toast. */
export const NX_MESSAGE_TOAST_DEFAULT_CONFIG = new InjectionToken<NxMessageToastConfig>(
  'NX_MESSAGE_TOAST_DEFAULT_CONFIG',
);

/** Injection token that can be used to access the data that was passed in to a message toast. */
export const NX_MESSAGE_TOAST_COMPONENT_DATA = new InjectionToken<any>(
  'NxMessageToastComponentData',
);

/** A service for dispatching and displaying toast messages. */
@Injectable({ providedIn: NxMessageModule })
export class NxMessageToastService implements OnDestroy {
  /**
   * Reference to the current message toast in the view *at this level* (in the Angular injector tree).
   * If there is a parent message toast service, all operations should delegate to that parent
   * via `_oldToastMessageRef`.
   */
  private _toastRefAtThisLevel: NxMessageToastRef | null = null;
  private _announcementToggle: boolean = false;
  private readonly _document = inject(DOCUMENT);

  set _oldToastMessageRef(value: NxMessageToastRef | null) {
    if (this._parentMessageToastService) {
      this._parentMessageToastService._oldToastMessageRef = value;
    } else {
      this._toastRefAtThisLevel = value;
    }
  }
  /** Reference to the currently opened message toast at *any* level. */
  get _oldToastMessageRef(): NxMessageToastRef | null {
    const parent = this._parentMessageToastService;
    return parent ? parent._oldToastMessageRef : this._toastRefAtThisLevel;
  }

  /**
   * Id of the `aria-live` wrapper the toasts of this app are rendered into. Inherited from the
   * parent service so that a service provided on a component cannot fork off a second region.
   */
  private readonly _wrapperId: string;

  constructor(
    private readonly _overlay: Overlay,
    private readonly _overlayContainer: OverlayContainer,
    private readonly _injector: Injector,
    private readonly _live: LiveAnnouncer,
    @Optional()
    @SkipSelf()
    private readonly _parentMessageToastService: NxMessageToastService | null,
    @Optional()
    @Inject(NX_MESSAGE_TOAST_DEFAULT_CONFIG)
    private readonly _defaultConfig: NxMessageToastConfig | null,
  ) {
    this._wrapperId =
      this._parentMessageToastService?._wrapperId ||
      this._defaultConfig?.wrapperId ||
      NX_MESSAGE_TOAST_DEFAULT_WRAPPER_ID;
    this._initializeWrapper();
  }

  /**
   * Initializes the wrapper element for toast message in the overlay container.
   * Create a wrapper with ARIA attributes for accessibility
   */
  private _initializeWrapper(): void {
    const overlayContainer = this._overlayContainer.getContainerElement();

    if (!this._getWrapper()) {
      const wrapperElement = this._document.createElement('div');
      wrapperElement.setAttribute('aria-live', 'polite');
      wrapperElement.setAttribute('aria-atomic', 'true');
      wrapperElement.id = this._wrapperId;
      overlayContainer.appendChild(wrapperElement);
    }
  }

  private _getWrapper(): Element | null {
    return this._overlayContainer.getContainerElement().querySelector(`#${this._wrapperId}`);
  }

  /**
   * Creates and dispatches a message toast with a custom text.
   * @param text Text to be used for the message toast.
   * @param config Extra configuration for the message toast.
   */
  open(text: string, config?: Partial<NxMessageToastConfig>): NxMessageToastRef {
    const currentConfig = { ...new NxMessageToastConfig(), ...this._defaultConfig, ...config };
    const overlayRef = this._createOverlay(currentConfig);
    const injector = this._createInjector(
      currentConfig,
      new NxMessageToastData(text),
      this._injector,
    );

    const componentPortal = new ComponentPortal(NxMessageToastComponent, undefined, injector);
    const componentRef = overlayRef.attach(componentPortal);
    const toastRef = new NxMessageToastRef(componentRef.instance, overlayRef, null!);

    this._animateToast(toastRef, currentConfig);
    this._oldToastMessageRef = toastRef;
    return this._oldToastMessageRef;
  }

  /**
   * Creates and dispatches a message toast with a custom template for the content.
   * @param template Template to be used for the message toast.
   * @param config Extra configuration for the message toast.
   */
  openFromTemplate(
    template: TemplateRef<any>,
    config?: Partial<NxMessageToastConfig>,
  ): NxMessageToastRef {
    const currentConfig = { ...new NxMessageToastConfig(), ...this._defaultConfig, ...config };
    const overlayRef = this._createOverlay(currentConfig);
    const container = this._attachToastComponent(overlayRef, currentConfig);
    const toastRef = new NxMessageToastRef(container, overlayRef, null!);
    const portal = new TemplatePortal(template, null!, {
      $implicit: currentConfig.data,
      toastRef,
    } as any);

    container.attachTemplatePortal(portal);
    this._animateToast(toastRef, currentConfig);
    this._oldToastMessageRef = toastRef;
    return this._oldToastMessageRef;
  }

  /**
   * Creates and dispatches a message toast using a component for the content.
   * @param component Component to be used for the message toast.
   * @param config Extra configuration for the message toast.
   */
  openFromComponent(
    component: ComponentType<any>,
    config?: Partial<NxMessageToastConfig>,
  ): NxMessageToastRef {
    const currentConfig = { ...new NxMessageToastConfig(), ...this._defaultConfig, ...config };
    const overlayRef = this._createOverlay(currentConfig);
    const container = this._attachToastComponent(overlayRef, currentConfig);

    const portal = new ComponentPortal(component, null!);

    const componentRef = container.attachComponentPortal(portal);
    const toastRef = new NxMessageToastRef(container, overlayRef, componentRef);
    this._animateToast(toastRef, currentConfig);
    this._oldToastMessageRef = toastRef;
    return this._oldToastMessageRef;
  }

  // Attaches the message toast container component to the overlay.
  private _attachToastComponent(
    overlayRef: OverlayRef,
    config: NxMessageToastConfig,
  ): NxMessageToastComponent {
    const injector = this._createInjector(config, null, this._injector);
    const containerPortal = new ComponentPortal(NxMessageToastComponent, null, injector);
    const containerRef: ComponentRef<NxMessageToastComponent> = overlayRef.attach(containerPortal);
    containerRef.instance.config = config;

    return containerRef.instance;
  }

  // Creates a new overlay and places it in the correct place.
  private _createOverlay(config: NxMessageToastConfig): OverlayRef {
    const overlayConfig = new OverlayConfig();
    const positionStrategy = this._overlay.position().global();

    positionStrategy.bottom('0');
    positionStrategy.centerHorizontally();
    overlayConfig.positionStrategy = positionStrategy;

    const overlayRef = this._overlay.create(overlayConfig);
    const overlayElement = overlayRef.overlayElement.parentElement;
    const wrapper = this._getWrapper();
    if (overlayElement) {
      wrapper?.appendChild(overlayElement);
    }
    return overlayRef;
  }

  /** Animates the old message toast out and the new one in. */
  private _animateToast(toastRef: NxMessageToastRef, config: NxMessageToastConfig) {
    // When the message toast is dismissed, clear the reference to it.
    toastRef.afterDismissed().subscribe(() => {
      // Clear the message toast ref if it hasn't already been replaced by a newer message toast.
      if (this._oldToastMessageRef === toastRef) {
        this._oldToastMessageRef = null;
      }
      if (config.announcementMessage) {
        this._live.clear();
      }
    });

    if (this._oldToastMessageRef) {
      // If a message toast is opened, dismiss it and enter the
      // new message toast after exit animation is complete.
      this._oldToastMessageRef.afterDismissed().subscribe(() => {
        toastRef.toastInstance.enter();
      });
      this._oldToastMessageRef.dismiss();
    } else {
      // If no message toast is in view, enter the message toast.
      toastRef.toastInstance.enter();
    }

    // If a message toast duration is provided, set up dismiss based on after the message toast is opened.
    if (config.duration && config.duration > 0) {
      toastRef.afterOpened().subscribe(() => toastRef._dismissAfter(config.duration!));
    }
    // When used with text only and the text is the same as announcementMessage, the announcementMessage should not be announced via the CDKLiveAnnouncer
    if (
      config.announcementMessage &&
      config.announcementMessage !== toastRef.toastInstance.data?.data
    ) {
      const message = config.announcementMessage;
      // Add zero-width space to ensure consecutive messages are different
      this._announcementToggle = !this._announcementToggle;
      const uniqueMessage = message + (this._announcementToggle ? '\u200B' : '');
      setTimeout(() => {
        this._live.announce(uniqueMessage, config.politeness);
      }, 100);
    }
  }

  private _createInjector(
    config: NxMessageToastConfig,
    data: NxMessageToastData | null,
    injector: Injector,
  ): Injector {
    return Injector.create({
      parent: injector,
      providers: [
        { provide: NxMessageToastConfig, useValue: config },
        { provide: NxMessageToastData, useValue: data },
        { provide: NX_MESSAGE_TOAST_COMPONENT_DATA, useValue: config.data },
      ],
      name: 'nx-message-toast__portal-injector',
    });
  }

  /**
   * Dismisses the currently visible message toast.
   */
  dismiss(): void {
    if (this._oldToastMessageRef) {
      this._oldToastMessageRef.dismiss();
    }
  }

  ngOnDestroy(): void {
    if (this._toastRefAtThisLevel) {
      this._toastRefAtThisLevel.dismiss();
    }
  }
}
