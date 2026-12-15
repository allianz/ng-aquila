import { NxErrorComponent, NxLabelComponent } from '@allianz/ng-aquila/base';
import { ALLIANZ_ONE, AllianzOneOptions } from '@allianz/ng-aquila/config/allianz-one/token';
import { NxFocusAlwaysVisible } from '@allianz/ng-aquila/config/focus';
import { clamp, ErrorStateMatcher, IdGenerationService } from '@allianz/ng-aquila/utils';
import { FocusMonitor } from '@angular/cdk/a11y';
import { Directionality } from '@angular/cdk/bidi';
import {
  BooleanInput,
  coerceBooleanProperty,
  coerceNumberProperty,
  NumberInput,
} from '@angular/cdk/coercion';
import { DOWN_ARROW, END, HOME, LEFT_ARROW, RIGHT_ARROW, UP_ARROW } from '@angular/cdk/keycodes';
import { NgStyle } from '@angular/common';
import {
  afterNextRender,
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  contentChild,
  ContentChildren,
  contentChildren,
  DoCheck,
  ElementRef,
  EventEmitter,
  forwardRef,
  inject,
  Injector,
  Input,
  input,
  NgZone,
  OnDestroy,
  OnInit,
  Optional,
  Output,
  QueryList,
  signal,
  ViewChild,
} from '@angular/core';
import {
  ControlValueAccessor,
  FormGroupDirective,
  NG_VALUE_ACCESSOR,
  NgControl,
  NgForm,
} from '@angular/forms';
import { Decimal } from 'decimal.js';
import { fromEvent, Subscription } from 'rxjs';

import { NxSliderAppendixDirective } from './appendix.directive';

interface TickItem {
  gapSize: number;
  hideTick: boolean;
  isLongTick: boolean;
}

const DEFAULT_MIN = 0;
const DEFAULT_MAX = 100;
const DEFAULT_STEP = 1;
const DEFAULT_LABEL_POSITION = '-50%';
const VALUE_MARGIN = 4;

@Component({
  selector: 'nx-slider',
  templateUrl: './slider.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./slider.component.scss'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NxSliderComponent),
      multi: true,
    },
  ],
  host: {
    '[attr.aria-disabled]': 'disabled ? true : null',
    '(click)': '_onHostClick($event)',
    '(keydown)': '_handleKeypress($event)',
    '[class.nx-slider--disabled]': 'disabled',
    '[class.nx-slider--negative]': 'inverse()',
    '[class.nx-slider--critical]': 'errorState()',
    '[class.nx-a1-slider]': '_a1Enabled()',
  },
  imports: [NgStyle, NxLabelComponent],
  hostDirectives: [NxFocusAlwaysVisible],
})
export class NxSliderComponent
  implements ControlValueAccessor, AfterViewInit, OnInit, DoCheck, OnDestroy
{
  private _dragSubscriptions: Subscription[] = [];
  private _decimalPlaces = 0;
  private _thumbLabel = true;

  /**
   * How often to show ticks. Relative to the step so that a tick always appears on a step.
   * Ex: Tick interval of 4 with a step of 3 will draw a tick every 4 steps (every 12 values).
   */
  @Input() set tickInterval(value: NumberInput) {
    this._tickInterval = coerceNumberProperty(value);
    this.ticks = this.getTicks(this.min, this.max, this.step, this._tickInterval, this.longTicks);
    this._cdr.markForCheck();
  }
  get tickInterval(): number {
    return this._tickInterval;
  }
  private _tickInterval = 0;

  ticks: TickItem[] = [];

  @ViewChild('handle', { static: true }) private readonly _handleElement!: ElementRef;
  @ContentChildren(NxSliderAppendixDirective)
  _appendixChildren!: QueryList<NxSliderAppendixDirective>;

  _labelPosition: string = `translateX(${DEFAULT_LABEL_POSITION})`;

  /** Sets the id of the slider. */
  @Input() set id(value: string) {
    this._id.set(value);
  }
  get id(): string {
    return this._id();
  }
  private readonly _id = signal(inject(IdGenerationService).nextId('nx-slider'));
  protected readonly labelId = computed(() => `${this._id()}-label`);

  /** Sets the tabindex of the slider. */
  @Input() set tabindex(value: NumberInput) {
    this._tabIndex = coerceNumberProperty(value);
    this._cdr.markForCheck();
  }
  get tabindex(): number {
    return this._disabled ? -1 : this._tabIndex;
  }
  private _tabIndex = 0;

  /** Sets the minimum value (Default: 0). */
  @Input() set min(value: NumberInput) {
    this._min = coerceNumberProperty(value);
    this.ticks = this.getTicks(this._min, this.max, this.step, this.tickInterval, this.longTicks);
    this._cdr.markForCheck();
  }
  get min(): number {
    return this._min;
  }
  private _min = DEFAULT_MIN;

  /** Sets the maximum value (Default: 100). */
  @Input() set max(value: NumberInput) {
    this._max = coerceNumberProperty(value);
    this.ticks = this.getTicks(this.min, this._max, this.step, this.tickInterval, this.longTicks);
    this._cdr.markForCheck();
  }
  get max(): number {
    return this._max;
  }
  private _max = DEFAULT_MAX;

  /** Sets the step size by which the value of the slider can be increased or decreased (Default: 1). */
  @Input() set step(value: NumberInput) {
    this._step = coerceNumberProperty(value, this._step);
    this.ticks = this.getTicks(this.min, this.max, this._step, this._tickInterval, this.longTicks);
    if (this._step % 1 !== 0) {
      this._decimalPlaces = this._step.toString().split('.').pop()!.length;
    }
    this._cdr.markForCheck();
  }
  get step(): number {
    return this._step;
  }
  private _step: number = DEFAULT_STEP;

  private readonly _projectedLabel = contentChild(NxLabelComponent, { descendants: true });

  /** Sets the label which is displayed on top of the slider. */
  @Input() set label(value: string) {
    this._label.set(value);
  }
  get label(): string {
    return this._label();
  }
  private readonly _label = signal('');

  /**
   * Sets the value of the aria-labelledby attribute.
   *
   * Use this when you want to reference an external label element instead of using the internal label.
   */
  ariaLabelledBy = input<string>();

  protected readonly _labelledBy = computed(
    () =>
      this.ariaLabelledBy() ||
      (this._label() ? this.labelId() : this._projectedLabel()?.id) ||
      null,
  );

  /** Whether the input to the control of the slider should be disabled. */
  @Input() set disabled(value: BooleanInput) {
    this._disabled = coerceBooleanProperty(value);
    this._cdr.markForCheck();
  }
  get disabled(): boolean {
    return this._disabled;
  }
  private _disabled = false;

  /** Whether the max value is to the right (false) or left (true).*/
  @Input() set inverted(value: BooleanInput) {
    this._inverted = coerceBooleanProperty(value);
    this._cdr.markForCheck();
  }
  get inverted(): boolean {
    return this._inverted;
  }
  private _inverted = false;

  /** Whether to display the thumb label on top of the slider.*/
  @Input() set thumbLabel(value: BooleanInput) {
    this._thumbLabel = coerceBooleanProperty(value);
    this._cdr.markForCheck();
  }
  get thumbLabel(): boolean {
    return this._thumbLabel;
  }

  /** Sets the current value of the slider. */
  @Input() set value(value: NumberInput) {
    this.writeValue(Number(value));
    this._scheduleLabelPositionUpdate();
  }
  get value(): number {
    return this._value;
  }
  private _value = 0;

  /** Whether the inverse set of styles is applied (Default: 'false'). */
  readonly inverseInput = input(false, {
    alias: 'inverse',
    transform: coerceBooleanProperty,
  });

  /**
   * Whether the negative set of styles is applied (Default: 'false').
   * @deprecated Use `inverse` instead. Kept for backwards compatibility.
   * @deletion-target 23.0.0
   */
  @Input() set negative(value: BooleanInput) {
    this._negative.set(coerceBooleanProperty(value));
  }
  get negative(): boolean {
    return this._negative();
  }
  private readonly _negative = signal(false);

  /**
   * Whether the inverse (formerly "negative") set of styles is applied.
   *
   * Resolves to `true` when either the `inverse` or the legacy `negative` input is set.
   */
  readonly inverse = computed(() => this.inverseInput() || this._negative());

  private readonly _errorState = signal(false);

  /**
   * Whether the slider shows the critical styles, i.e. its control is invalid and
   * has been touched (or its form was submitted).
   */
  readonly errorState = this._errorState.asReadonly();

  private readonly _errorStateMatcher = inject(ErrorStateMatcher);
  private readonly _injector = inject(Injector);

  private readonly _ngControl = signal<NgControl | null>(null);
  private readonly _parentForm = inject(NgForm, { optional: true });
  private readonly _parentFormGroup = inject(FormGroupDirective, { optional: true });

  private readonly _errors = contentChildren(NxErrorComponent);

  /** Without a control there is no error state to wait for, so a projected error is shown as-is. */
  protected readonly _showError = computed(
    () => this._errors().length > 0 && (!this._ngControl() || this.errorState()),
  );

  protected readonly _errorDescribedBy = computed(() =>
    this._showError()
      ? this._errors()
          .map((error) => error.id)
          .join(' ')
      : null,
  );

  private readonly _a1 = inject<AllianzOneOptions | null>(ALLIANZ_ONE, { optional: true });
  protected readonly _a1Enabled = computed(() => this._a1?.enabled?.() ?? false);

  /** Hides the min/max labels (Default: 'false'). */
  @Input() set hideLabels(value: BooleanInput) {
    this._hideLabels = coerceBooleanProperty(value);
    this._cdr.markForCheck();
  }
  get hideLabels(): boolean {
    return this._hideLabels;
  }
  private _hideLabels = false;

  /** Sets the array of value which will render as long tick (Default: Middle value if present). */
  @Input() set longTicks(value: number[]) {
    if (this._longTicks !== value) {
      this._longTicks = value;
      this.ticks = this.getTicks(this.min, this.max, this.step, this.tickInterval, this._longTicks);
      this._cdr.markForCheck();
    }
  }
  get longTicks(): number[] {
    return this._longTicks;
  }
  private _longTicks = [0];

  /** An event is dispatched on each value change. */
  @Output() readonly valueChange = new EventEmitter<number>();

  /** Sets the customization function for the value which is displayed above the slider handle (Default:(value) => value). ). */
  readonly valueFormatter = input((value: any) => value);

  /** Sets the customization function for the label on the min-side of the slider (Default:(value) => value). */
  readonly labelMinFormatter = input((value: any) => value);

  /** Sets the customization function for the label on the max-side of the slider (Default:(value) => value). */
  readonly labelMaxFormatter = input((value: any) => value);

  private _onChange: (value: any) => void = () => {};
  private _onTouched: () => any = () => {};

  constructor(
    private readonly elementRef: ElementRef,
    private readonly _cdr: ChangeDetectorRef,
    private readonly _ngZone: NgZone,
    @Optional() private readonly _dir: Directionality | null,
    private readonly _focusMonitor: FocusMonitor,
  ) {}

  ngOnInit(): void {
    // Resolved lazily: injecting NgControl directly would be circular dependency because the
    // slider provides itself as NG_VALUE_ACCESSOR.
    this._ngControl.set(this._injector.get(NgControl, null));
  }

  ngDoCheck(): void {
    const ngControl = this._ngControl();

    if (ngControl) {
      this._errorState.set(
        this._errorStateMatcher.isErrorState(ngControl, this._parentFormGroup || this._parentForm),
      );
    }
  }

  ngAfterViewInit(): void {
    this._focusMonitor.monitor(this._handleElement);
    this._scheduleLabelPositionUpdate();
  }

  ngOnDestroy(): void {
    this._reset();
    this._focusMonitor.stopMonitoring(this._handleElement);
  }

  writeValue(value: number) {
    if (value !== this._value) {
      this._value = value;
      this.valueChange.emit(value);
      this._cdr.markForCheck();
    }
  }

  registerOnChange(fn: (value: any) => void) {
    this._onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this._onTouched = fn;
  }

  /** The handle is the only focusable part of the slider, so its blur touches the control. */
  _onHandleBlur(): void {
    this._onTouched();
  }

  setDisabledState(disabled: boolean) {
    this.disabled = disabled;
  }

  _isMinimum() {
    return this._value === this.min;
  }

  /**
   * Checks if the value is in the boundaries of min/max and if it is a multiple of `step.
   */
  _isValidStep() {
    const safeValue = new Decimal(this._value).minus(this.min);
    const modulo = safeValue.mod(this.step);
    return this._isMinimum() || modulo.cmp(0) === 0;
  }

  /**
   * We have to look at two cases:
   *
   * - current value is a valid multitude of the step size - then we can safely add or subtract the step.
   *
   * - the value is not a valid multitude. This could be the max value or the value bound via value - then
   * we look for the next closest value upwards or downwards decimal.js provides a nice utility function for this.
   */
  _changeValue(valueDiff: number) {
    let newValue = new Decimal(this._value);
    if (this._isValidStep()) {
      newValue = newValue.plus(valueDiff);
    } else {
      // subtract the minimum to find the closest multitude then add the minimum again to get the valid slider step
      const minAdjustedValue = new Decimal(this._value).minus(this.min);
      newValue =
        valueDiff < 0
          ? minAdjustedValue.toNearest(this.step, Decimal.ROUND_DOWN)
          : minAdjustedValue.toNearest(this.step, Decimal.ROUND_UP);
      newValue = newValue.plus(this.min);
    }
    // cast the Decimal object to a JS number before it gets returned
    let toNumber = newValue.toNumber();
    toNumber = clamp(toNumber, this.min, this.max);
    if (this.value !== toNumber) {
      this._onChange(toNumber);
      this.valueChange.emit(toNumber);
      this.value = toNumber;
    }
  }
  _setValue(newValue: number) {
    if (this.value !== newValue) {
      this._onChange(newValue);
      this.value = newValue;
    }
  }

  get _percentageValue(): number {
    let percentageValue = (((this.value || 0) - this.min) / (this.max - this.min)) * 100;
    if (this.inverted) {
      percentageValue = 100 - percentageValue;
    }
    return clamp(percentageValue, 0, 100);
  }

  /**
   * Moves focus to the handle on a label click, which `<label for>` cannot reach: it is a div with
   * `role="slider"`. Listens on the host to cover both the `label` input and a projected `nx-label`.
   */
  protected _onHostClick(event: MouseEvent) {
    if (this.disabled) {
      return;
    }
    const target = event.target;
    if (!(target instanceof Element)) {
      return;
    }
    // Everything but the nxLabelInfo slot
    if (target.closest('nx-label') && !target.closest('[nxLabelInfo]')) {
      // Handle's focus ring is attached to .cdk-keyboard-focused only
      this._focusMonitor.focusVia(this._handleElement, 'keyboard');
    }
  }

  _sliderClick(event: MouseEvent) {
    if (this.disabled) {
      return;
    }

    this._focusHandleElement();
    event.stopPropagation();

    const position = this._getPositionFromEvent(event);
    const newValue = this._getValueFromPosition(position);

    if (this.value !== newValue) {
      this.value = newValue;
      this._onChange(this.value);
    }
  }

  _focus(): void {
    // if (this.disabled) {}
    this._focusHandleElement();
  }

  /**
   * Prevent text selection when dragging the handle.
   */
  _selectStart() {
    return false;
  }

  _handleKeypress(event: KeyboardEvent) {
    if (this.disabled) {
      return;
    }
    const keyActions = ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'End', 'Home', 'Space'];
    if (keyActions.includes(event.code)) {
      this._focusMonitor.focusVia(this._handleElement, 'keyboard');
      event.preventDefault();
    }

    // TODO return statement should not substitute break keyword
    switch (event.keyCode) {
      case DOWN_ARROW:
      case this.inverted ? RIGHT_ARROW : LEFT_ARROW:
        return this._changeValue(-this.step);

      case UP_ARROW:
      case this.inverted ? LEFT_ARROW : RIGHT_ARROW:
        return this._changeValue(this.step);
      case HOME:
        return this._setValue(this.min);
      case END:
        return this._setValue(this.max);
    }
  }

  /**
   * This is called on mousedown or touchstart.
   */
  _dragStart() {
    if (this.disabled) {
      return;
    }

    this._ngZone.runOutsideAngular(() => {
      this._dragSubscriptions.push(
        fromEvent<TouchEvent>(document, 'touchmove').subscribe(this._handleDragMove.bind(this)),
      );
      this._dragSubscriptions.push(
        fromEvent<MouseEvent>(document, 'mousemove').subscribe(this._handleDragMove.bind(this)),
      );
    });

    this._dragSubscriptions.push(
      fromEvent<TouchEvent>(document, 'touchcancel').subscribe(this._handleDragStop.bind(this)),
    );
    this._dragSubscriptions.push(
      fromEvent<MouseEvent>(document, 'mouseup').subscribe(this._handleDragStop.bind(this)),
    );
    this._dragSubscriptions.push(
      fromEvent<TouchEvent>(document, 'touchend').subscribe(this._handleDragStop.bind(this)),
    );
  }

  _formatValue(value: number): string {
    return this.valueFormatter()(value);
  }

  _formatLabelLeft(): string {
    return this.inverted ? this._formatLabelMax() : this._formatLabelMin();
  }

  _formatLabelRight(): string {
    return this.inverted ? this._formatLabelMin() : this._formatLabelMax();
  }

  _formatLabelMin() {
    return this.labelMinFormatter()(this.min);
  }

  _formatLabelMax() {
    return this.labelMaxFormatter()(this.max);
  }

  private _focusHandleElement() {
    this._handleElement.nativeElement.focus();
  }

  /** Positioning the label needs a laid out handle, so it only ever runs after a real render. */
  private _scheduleLabelPositionUpdate() {
    afterNextRender({ read: () => this._updateLabelPosition() }, { injector: this._injector });
  }

  private _updateLabelPosition() {
    const label = this._handleElement.nativeElement.querySelector('.nx-slider__value');

    if (!label) {
      return;
    }

    const handleRect = this._handleElement.nativeElement.getBoundingClientRect();
    const valueRect = label.getBoundingClientRect(label);
    const handleCenter = handleRect.left + handleRect.width / 2;
    const labelLeft = handleCenter - valueRect.width / 2;
    const labelRight = handleCenter + valueRect.width / 2;
    const bodyWidth = document.body.offsetWidth;
    let position = DEFAULT_LABEL_POSITION;

    if (labelLeft < 0) {
      position = -handleCenter + VALUE_MARGIN + 'px';
    } else if (labelRight > bodyWidth) {
      position = -valueRect.width + bodyWidth - handleCenter - VALUE_MARGIN + 'px';
    }

    this._labelPosition = `translateX(${position})`;
    this._cdr.markForCheck();
  }

  private _getValueFromPosition(position: number): number {
    const isRTL = this._dir?.value === 'rtl';
    const rect = this.elementRef.nativeElement.getBoundingClientRect();
    const x = Math.max(rect.left, Math.min(rect.right, position));

    // position of slider relative to slider width
    let percent = (x - rect.left) / rect.width;

    if (this.inverted) {
      percent = 1 - percent;
    }

    if (isRTL) {
      percent = 1 - percent;
    }

    // edge case handling because of float precision errors you couldn't reach the maximum
    let closestValue;

    if (percent === 1) {
      closestValue = this.max;
    } else if (percent === 0) {
      closestValue = this.min;
    } else {
      const exactValue = this.min + percent * (this.max - this.min);
      closestValue = Math.round((exactValue - this.min) / this.step) * this.step + this.min;
    }

    if (this._decimalPlaces) {
      closestValue = this._roundToDecimal(closestValue);
    }

    return clamp(closestValue, this.min, this.max);
  }

  private _roundToDecimal(value: number) {
    return parseFloat(value.toFixed(this._decimalPlaces));
  }

  private _handleDragMove(event: MouseEvent | TouchEvent) {
    event.preventDefault();

    const position = this._getPositionFromEvent(event);
    const newValue = this._getValueFromPosition(position);

    if (this.value !== newValue) {
      // run change detection to update value and position of handle
      this._ngZone.run(() => {
        this.value = newValue;
        this._onChange(this.value);
        this._cdr.markForCheck();
      });
    }
  }

  private _handleDragStop(event: MouseEvent | TouchEvent): void {
    this._reset();
    const position = this._getPositionFromEvent(event);
    const newValue = this._getValueFromPosition(position);

    if (this.value !== newValue) {
      this.value = newValue;
      this._onChange(this.value);
    }
  }

  private _reset(): void {
    for (const subscription of this._dragSubscriptions) {
      subscription.unsubscribe();
    }

    this._dragSubscriptions = [];
  }

  private _getPositionFromEvent(event: MouseEvent | TouchEvent): number {
    const cursor: any = event.type.includes('touch')
      ? (event as TouchEvent).touches.item(0)
      : event;
    return cursor.clientX;
  }

  private getTicks(
    min: number,
    max: number,
    step: number,
    interval: number,
    longTick: number[] = [],
  ): TickItem[] {
    if (!interval) {
      return [];
    }

    const range = max - min;
    const stepProduct = step * interval;
    const gapSize = (stepProduct / range) * 100; // %
    const numberOfTicks = Math.floor(100 / gapSize);
    const spaceLeft = 100 - gapSize * numberOfTicks; // %
    const hiddenThreshold = 3; // %

    if (!longTick.length) {
      const middleValue = range / 2;
      longTick.push(middleValue);
    }

    return Array.from({ length: numberOfTicks }, (_, i) => {
      const index = i + 1;
      const value = index * stepProduct;
      return {
        gapSize,
        hideTick: index === numberOfTicks && spaceLeft <= hiddenThreshold,
        isLongTick: longTick.includes(value),
      };
    });
  }
}
