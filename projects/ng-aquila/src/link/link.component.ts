import { ALLIANZ_ONE, AllianzOneOptions } from '@allianz/ng-aquila/config/allianz-one/token';
import { NxFocusAlwaysVisible } from '@allianz/ng-aquila/config/focus';
import { MappedStyles } from '@allianz/ng-aquila/core';
import { NxIconComponent } from '@allianz/ng-aquila/icon';
import { FocusMonitor } from '@angular/cdk/a11y';
import {
  AfterContentInit,
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  ContentChild,
  ElementRef,
  inject,
  input,
  OnDestroy,
  Renderer2,
} from '@angular/core';

/** The type of the link. */
export type NxLinkType = 'primary' | 'secondary';

/** The size of the link. */
export type NxLinkSize = 'xsmall' | 'small' | 'large';

/** The prominence of the link. */
export type NxLinkProminence = 'default' | 'subtle';

const MAPPING = {
  black: 'nx-link--black',
  negative: 'nx-link--negative',
  text: 'nx-link--text',
  'icon-right': 'nx-link--icon-right',
  'icon-only': 'nx-link--icon-only',
};

const DEFAULT_CLASSES = ['nx-link'];

/**
 * `Input('nxStyle') classNames` sets the style of the link, thereby altering the visual appearance.
 * You can use any combination of 'black', 'icon-right', 'icon-only', 'negative' or 'text'.
 */
@Component({
  selector: 'nx-link',
  styleUrls: ['./link.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  inputs: ['classNames: nxStyle'],
  host: {
    '[class.nx-link--xsmall]': 'size() === "xsmall"',
    '[class.nx-link--small]': 'size() === "small"',
    '[class.nx-link--large]': 'size() === "large"',
    '[class.nx-link--primary]': 'type() === "primary"',
    '[class.nx-link--secondary]': 'type() === "secondary"',
    '[class.nx-link--subtle]': 'prominence() === "subtle"',
  },
  standalone: true,
  hostDirectives: [NxFocusAlwaysVisible],
})
export class NxLinkComponent
  extends MappedStyles
  implements AfterContentInit, OnDestroy, AfterViewInit
{
  /** @docs-private */
  @ContentChild(NxIconComponent) icon!: NxIconComponent;

  private readonly _allianzOneOptions = inject<AllianzOneOptions | null>(ALLIANZ_ONE, {
    optional: true,
  });
  private readonly _isA1 = computed(() => this._allianzOneOptions?.enabled?.() ?? false);

  /** Sets the size of the link. Default: 'large' under A1, otherwise 'small'. To read the value use the `size` property. */
  readonly sizeInput = input<NxLinkSize | undefined>(undefined, { alias: 'size' });

  /** The computed size taking the A1 provider into account. */
  readonly size = computed<NxLinkSize>(
    () => this.sizeInput() ?? (this._isA1() ? 'large' : 'small'),
  );

  /** Sets the type of the link. Default: 'primary'. */
  readonly type = input<NxLinkType>('primary');

  /** Sets the prominence of the link. Default: 'default'. */
  readonly prominence = input<NxLinkProminence>('default');

  constructor(
    _elementRef: ElementRef,
    _renderer: Renderer2,
    private readonly _cdr: ChangeDetectorRef,
    private readonly _focusMonitor: FocusMonitor,
  ) {
    super(MAPPING, _elementRef, _renderer, DEFAULT_CLASSES);
  }

  ngAfterContentInit(): void {
    // Add a specific link class that the css gets more specific than the nx-icon css
    const icons = this.elementRef.nativeElement.querySelectorAll('nx-icon');
    for (let i = 0; i < icons.length; i++) {
      this._renderer.addClass(icons[i], 'nx-link__icon');
    }
  }

  ngAfterViewInit(): void {
    this._focusMonitor.monitor(this._elementRef, true);
  }

  ngOnDestroy(): void {
    this._focusMonitor.stopMonitoring(this._elementRef);
  }

  /**
   * @docs-private
   * getter used for the modal component as a quickfix
   * since button got changed from directive to component the reference used by the ngOpenModelOnClick directive
   * for nxButtons is a reference to component instance instead of an element reference. As a workaround we need a
   * way to reach the elementRef of the component until the modal gets refactored.
   */
  get elementRef() {
    return this._elementRef;
  }
}
