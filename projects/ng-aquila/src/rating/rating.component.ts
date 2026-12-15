import { NxErrorComponent } from '@allianz/ng-aquila/base';
import { NxFocusAlwaysVisible } from '@allianz/ng-aquila/config/focus';
import { NxIconModule } from '@allianz/ng-aquila/icon';
import { ErrorStateMatcher, IdGenerationService } from '@allianz/ng-aquila/utils';
import { FocusMonitor } from '@angular/cdk/a11y';
import {
  BooleanInput,
  coerceBooleanProperty,
  coerceNumberProperty,
  NumberInput,
} from '@angular/cdk/coercion';
import { ENTER } from '@angular/cdk/keycodes';
import {
  AfterViewInit,
  booleanAttribute,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  contentChildren,
  DoCheck,
  ElementRef,
  EventEmitter,
  forwardRef,
  inject,
  Injector,
  Input,
  input,
  OnDestroy,
  OnInit,
  Output,
  QueryList,
  signal,
  ViewChildren,
} from '@angular/core';
import {
  ControlValueAccessor,
  FormControl,
  FormGroupDirective,
  NG_VALUE_ACCESSOR,
  NgControl,
  NgForm,
} from '@angular/forms';

/** Types of rating sizes */
export type RatingSize = 's' | 'm' | 'l';

@Component({
  selector: 'nx-rating',
  templateUrl: './rating.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./rating.component.scss'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NxRatingComponent),
      multi: true,
    },
  ],
  host: {
    '[class.nx-rating--negative]': 'negative || inverse()',
    '[class.nx-rating--disabled]': 'disabled',
    '[class.nx-rating--non-interactive]': '!interactive()',
    '[class.has-error]': '_errorState()',
    '[style.--iconColor]': 'iconColor',
  },
  imports: [NxIconModule],
  hostDirectives: [NxFocusAlwaysVisible],
})
export class NxRatingComponent
  implements ControlValueAccessor, DoCheck, OnInit, AfterViewInit, OnDestroy
{
  protected readonly _errorState = signal(false);

  private readonly _errorChildren = contentChildren(NxErrorComponent);

  protected readonly _errorIds = computed(
    () =>
      this._errorChildren()
        .map((error) => error.id)
        .join(' ') || null,
  );

  private readonly _errorStateMatcher = inject(ErrorStateMatcher);
  private readonly _parentForm = inject(NgForm, { optional: true });
  private readonly _parentFormGroup = inject(FormGroupDirective, { optional: true });
  private readonly _injector = inject(Injector);
  private _ngControl: NgControl | null = null;

  /** @docs-private */
  readonly radioGroupName = inject(IdGenerationService).nextId('nx-rating');

  getRadioInputId(index: number) {
    return this.radioInputIds[index - 1];
  }

  /** @docs-private */
  readonly radioInputIds = Array.from(
    [1, 2, 3, 4, 5],
    (index) => `${this.radioGroupName}-${index}`,
  );

  @Input() set size(newSize: RatingSize) {
    this._size = newSize;
    this._cdr.markForCheck();
  }
  get size(): RatingSize {
    return this._size;
  }
  private _size: RatingSize = 'l';

  /** Sets the selected rating 1 - 5. */
  @Input() set value(newValue: NumberInput) {
    this._value = coerceNumberProperty(newValue);
    this._cdr.markForCheck();
  }
  get value(): number {
    return this._value;
  }
  private _value = 0;

  private _hover = 0;

  /** Whether the rating component should be disabled. */
  @Input() set disabled(newValue: BooleanInput) {
    if (this._disabled === newValue) {
      return;
    }
    this._disabled = coerceBooleanProperty(newValue);
    this._cdr.markForCheck();
  }
  get disabled(): boolean {
    return this._disabled;
  }
  private _disabled = false;

  readonly interactive = input(true, { transform: booleanAttribute });

  /**
   * Whether the negative colors be used.
   * @deprecated Use `inverse` instead.
   * @deletion-target 23.0.0
   */
  @Input() set negative(newValue: BooleanInput) {
    if (this._negative === newValue) {
      return;
    }
    this._negative = coerceBooleanProperty(newValue);
    this._cdr.markForCheck();
  }
  get negative(): boolean {
    return this._negative;
  }
  private _negative = false;

  readonly inverse = input(false, { transform: booleanAttribute });

  /** Sets the label painted at the start of the rating component. */
  @Input() set startLabel(newValue: string) {
    this._startLabel = newValue;
    this._cdr.markForCheck();
  }
  get startLabel(): string {
    return this._startLabel;
  }
  private _startLabel = '';

  /** Sets the label painted at the end of the rating component. */
  @Input() set endLabel(newValue: string) {
    this._endLabel = newValue;
    this._cdr.markForCheck();
  }
  get endLabel(): string {
    return this._endLabel!;
  }
  private _endLabel: string | null = null;

  /**
   * Sets an array of custom aria-label attributes for each of the stars in the component.
   * @deprecated use ariaRatingLabels instead.
   * @deletion-target 23.0.0
   */
  @Input() set ariaLabel(newAriaLabels: string[]) {
    this.ariaRatingLabels = newAriaLabels;
  }
  get ariaLabel(): string[] {
    return this.ariaRatingLabels;
  }

  /**
   * Sets an array of custom aria-label attributes for the individual ratings.
   * @param newAriaLabels - Array of strings with length=5 that includes the label for the individual rating icons
   */
  @Input() set ariaRatingLabels(newAriaLabels: string[]) {
    this._ariaRatingLabels = newAriaLabels;
  }
  get ariaRatingLabels(): string[] {
    return this._ariaRatingLabels;
  }
  private _ariaRatingLabels: string[] = ['1/5', '2/5', '3/5', '4/5', '5/5'];

  @Input() set ariaRatingGroupLabel(ariaLabel: string | null) {
    this._ariaRatingGroupLabel = ariaLabel;
  }

  get ariaRatingGroupLabel(): string | null {
    return this._ariaRatingGroupLabel;
  }

  private _ariaRatingGroupLabel: string | null = null;

  @Input() /** Sets the color of rating icon. */ set iconColor(color: string) {
    this._iconColor = color;
    this._cdr.markForCheck();
  }
  get iconColor(): string {
    return this._iconColor;
  }
  private _iconColor = '';

  /** An event is dispatched each time when the rating changes. */
  @Output() readonly valueChange = new EventEmitter<number>();

  /** @docs-private */
  @ViewChildren('input') radioInputs!: QueryList<ElementRef>;

  @ViewChildren('label') private readonly _labels!: QueryList<ElementRef<HTMLElement>>;

  protected _onTouchedCallback: () => void = () => {};
  private _onChangeCallback: (option: any) => any = (option: any) => {};

  constructor(
    private readonly _cdr: ChangeDetectorRef,
    private readonly _focusMonitor: FocusMonitor,
  ) {}

  ngOnInit(): void {
    this._ngControl = this._injector.get(NgControl, null, { self: true });
  }

  ngDoCheck(): void {
    if (!this._ngControl) {
      return;
    }
    const parent = this._parentFormGroup || this._parentForm;
    const control = this._ngControl.control as FormControl;
    const newState = this.interactive() && this._errorStateMatcher.isErrorState(control, parent);
    if (newState !== this._errorState()) {
      this._errorState.set(newState);
    }
  }

  ngAfterViewInit(): void {
    this.radioInputs.forEach((input) => this._focusMonitor.monitor(input));
    this._labels.forEach((label) => this._focusMonitor.monitor(label));
  }

  ngOnDestroy(): void {
    this.radioInputs.forEach((input) => this._focusMonitor.stopMonitoring(input));
    this._labels.forEach((label) => this._focusMonitor.stopMonitoring(label));
  }

  /** Whether the given rating is selected. */
  isSelected(index: number) {
    return index === this.value;
  }

  /**
   * The active value used for rendering. In non-interactive mode the value is snapped
   * to the nearest half to allow half-star display; interactive mode uses whole stars.
   */
  private _displayValue() {
    if (!this.interactive()) {
      return Math.min(Math.max(Math.round(this.value * 2) / 2, 0), 5);
    }
    return Math.max(this.value, this._hover);
  }

  isVisuallyChecked(rating: number) {
    return rating - 0.5 <= this._displayValue();
  }

  /** @docs-private */
  getGroupAriaLabel(): string | null {
    if (this.interactive()) {
      return this.ariaRatingGroupLabel;
    }
    return this.ariaRatingGroupLabel ?? `${this._displayValue()}`;
  }

  /** Allows to set the rating. */
  setSelection(value: number) {
    if (!this.disabled) {
      this.value = value;
      this.valueChange.emit(value);
      this._onTouchedCallback();
      this._onChangeCallback(this.value);
    }
  }

  /** @docs-private */
  handleKeyUp(event: KeyboardEvent, rating: number) {
    const keyCode = event.keyCode;

    if (keyCode === ENTER) {
      event.preventDefault();
      event.stopPropagation();
      this.setSelection(rating);
    }
  }

  writeValue(value: number): void {
    this.value = value;
  }

  registerOnChange(callback: (option: any) => any): void {
    this._onChangeCallback = callback;
  }

  registerOnTouched(callback: () => void): void {
    this._onTouchedCallback = callback;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  /** @docs-private */
  getAriaLabel(rating: number) {
    return this.ariaLabel[rating - 1];
  }

  /** @docs-private */
  getIconName(rating: number) {
    const current = this._displayValue();
    if (rating <= current) {
      return 'star';
    }
    if (!this.interactive() && current % 1 === 0.5 && rating === Math.ceil(current)) {
      return 'star-half-full';
    }
    return 'star-o';
  }

  /** @docs-private */
  setHover(rating: number) {
    if (this.disabled) {
      return;
    }
    this._hover = rating;
  }

  handleChange(ratingValue: number) {
    if (this.disabled) {
      return;
    }
    this.valueChange.emit(ratingValue);
  }
}
