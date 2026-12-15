import { NxErrorComponent } from '@allianz/ng-aquila/base';
import { NxFocusAlwaysVisible } from '@allianz/ng-aquila/config/focus';
import { NxIconModule } from '@allianz/ng-aquila/icon';
import { NxAbstractControl } from '@allianz/ng-aquila/shared';
import { ErrorStateMatcher, IdGenerationService } from '@allianz/ng-aquila/utils';
import { FocusMonitor } from '@angular/cdk/a11y';
import { BooleanInput, coerceBooleanProperty } from '@angular/cdk/coercion';
import { CdkObserveContent } from '@angular/cdk/observers';
import {
  AfterViewInit,
  booleanAttribute,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  ContentChildren,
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
  Optional,
  Output,
  QueryList,
  signal,
  ViewChild,
} from '@angular/core';
import {
  AbstractControl,
  ControlValueAccessor,
  FormControl,
  FormGroupDirective,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  NgControl,
  NgForm,
  ValidationErrors,
  Validator,
  Validators,
} from '@angular/forms';
import { asapScheduler, Subject } from 'rxjs';
import { map, observeOn, startWith, takeUntil } from 'rxjs/operators';

/** Options for placement of the label */
export type POSITION = 'left' | 'right';
/** Options for sizing of the label */
export type LABEL_SIZE = 'small' | 'large';

@Component({
  selector: 'nx-switcher',
  templateUrl: 'switcher.component.html',
  styleUrls: ['./switcher.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    /* the host id should be set to null, otherwise nx-switcher and its <input> get the same id
    and on label click the input click is not triggered (double id problem) */
    '[attr.id]': 'null',
    '[class.is-negative]': 'inverse()',
    '[class.is-checked]': 'checked',
    '[class.is-big]': 'big',
    '[class.check-icon-small]': '!big',
    '[class.nx-switcher--small-label]': 'labelSize === "small"',
    '[class.nx-switcher--large-label]': 'labelSize === "large"',
    '[class.is-disabled]': 'disabled',
    '[class.is-swapped]': 'labelPosition === "left"',
    '[class.has-error]': 'errorState',
    '[class.is-readonly]': 'readonly',
    '(focus)': '_forwardFocusToInput()',
  },
  imports: [NxIconModule, CdkObserveContent],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NxSwitcherComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => NxSwitcherComponent),
      multi: true,
    },
    {
      provide: NxAbstractControl,
      useExisting: forwardRef(() => NxSwitcherComponent),
    },
  ],
  hostDirectives: [NxFocusAlwaysVisible],
})
export class NxSwitcherComponent
  implements
    ControlValueAccessor,
    DoCheck,
    OnInit,
    AfterViewInit,
    OnDestroy,
    Validator,
    NxAbstractControl
{
  /** @docs-private */
  errorState = false;

  /** @docs-private */
  @ViewChild('switcherLabelWrapper', { static: true }) _switcherLabelWrapper!: ElementRef;

  @ContentChildren(NxErrorComponent) _errorChildren!: QueryList<NxErrorComponent>;

  @ViewChild('input') _nativeInput!: ElementRef<HTMLElement>;

  readonly ariaLabel = input<string | null>(null);
  readonly ariaLabelledBy = input<string | null>(null);

  @Input() set ariaDescribedBy(value: string | null) {
    this._ariaDescribedBy.set(value);
  }

  get ariaDescribedBy(): string | null {
    return this._ariaDescribedBy();
  }

  private readonly _ariaDescribedBy = signal<string | null>(null);

  /** Ids of the projected `nx-error` children, kept in sync from their query list. */
  private readonly _errorIds = signal('');

  /** Sets a hint which is displayed underneath the label. */
  readonly hint = input('');

  protected readonly _hintId = computed(() => `${this._id()}-hint`);

  /** The combined hint, error and consumer-provided ids as a space separated string. */
  protected readonly _describedBy = computed(
    () =>
      [this.hint() ? this._hintId() : null, this._errorIds(), this._ariaDescribedBy()]
        .filter(Boolean)
        .join(' ') || null,
  );

  /** Sets the id of the switcher */
  @Input() set id(value: string) {
    this._id.set(value);
  }
  get id(): string {
    return this._id();
  }
  private readonly _id = signal('');

  /** Specifies the placement of the label */
  @Input() set labelPosition(value: POSITION) {
    this._labelPosition = value;
    this._cdr.markForCheck();
  }
  get labelPosition(): POSITION {
    return this._labelPosition;
  }
  private _labelPosition: POSITION = 'right';

  /** Sets the label text of the switcher */
  @Input() set name(value: string) {
    this._name = value;
    this._cdr.markForCheck();
  }
  get name(): string {
    return this._name!;
  }
  private _name: string | null = null;

  /** Whether the switcher is checked (on) or unchecked (off) */
  @Input() set checked(value: boolean) {
    this._checked = value;
    this._cdr.markForCheck();
  }
  get checked(): boolean {
    return this._checked;
  }
  private _checked = false;

  /** Whether the big switcher is used */
  @Input() set big(value: BooleanInput) {
    const newValue = coerceBooleanProperty(value);
    this._big = newValue;
    this._cdr.markForCheck();
  }
  get big(): boolean {
    return this._big;
  }
  private _big = false;

  /** Sets the size of the label */
  @Input() set labelSize(value: LABEL_SIZE) {
    this._labelSize = value;
    this._cdr.markForCheck();
  }
  get labelSize(): LABEL_SIZE {
    return this._labelSize;
  }
  private _labelSize: LABEL_SIZE = 'large';

  /** Whether the inverse set of styles, for use on a dark background, is applied. */
  readonly inverseInput = input(false, {
    alias: 'inverse',
    transform: coerceBooleanProperty,
  });

  /**
   * Whether the style for a dark background is used.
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
   * Whether the inverse set of styles is applied.
   *
   * Resolves to `true` when either the `inverse` or the legacy `negative` input is set.
   */
  readonly inverse = computed(() => this.inverseInput() || this._negative());

  /** Whether the switcher is in the disabled state */
  @Input() set disabled(value: BooleanInput) {
    const newValue = coerceBooleanProperty(value);
    this._disabled = newValue;
    this._cdr.markForCheck();
  }
  get disabled(): boolean {
    return this._disabled;
  }
  private _disabled = false;

  /** An event is dispatched each time the switcher value is changed */
  @Output() readonly checkedChange = new EventEmitter<boolean>();

  private onChangeCallback = (_: any) => {};
  private onTouchedCallback = () => {};

  private readonly _destroyed = new Subject<void>();
  @Input({ transform: booleanAttribute }) set required(value: boolean) {
    this._required = value;
  }
  get required() {
    return (
      this._required ?? this.ngControl?.control?.hasValidator(Validators.requiredTrue) ?? false
    );
  }
  protected _required: boolean | undefined;

  ngControl: NgControl | null = null;

  constructor(
    private readonly _cdr: ChangeDetectorRef,
    private readonly _errorStateMatcher: ErrorStateMatcher,
    @Optional() private readonly _parentForm: NgForm | null,
    @Optional() private readonly _parentFormGroup: FormGroupDirective | null,
    private readonly _focusMonitor: FocusMonitor,
  ) {
    const idGenerationService = inject(IdGenerationService);
    this._id.set(idGenerationService.nextId('nx-switcher'));
  }
  validate(control: AbstractControl): ValidationErrors | null {
    return this.required && control.value !== true ? { required: true } : null;
  }

  private readonly injector = inject(Injector);
  private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  ngOnInit(): void {
    this.ngControl = this.injector.get(NgControl, null);
  }

  ngAfterViewInit(): void {
    this._focusMonitor.monitor(this._nativeInput);
    this._focusMonitor.monitor(this._elementRef, true);
    this._errorChildren.changes
      .pipe(
        startWith(null),
        observeOn(asapScheduler),
        takeUntil(this._destroyed),
        map(() => this._errorChildren.map((error) => error.id).join(' ')),
      )
      .subscribe((errorIds) => {
        this._errorIds.set(errorIds);
      });
  }

  ngOnDestroy(): void {
    this._focusMonitor.stopMonitoring(this._nativeInput);
    this._focusMonitor.stopMonitoring(this._elementRef);
    this._destroyed.next();
    this._destroyed.complete();
  }

  /** Allows to toggle between the states */
  toggle(event: Event) {
    event.stopPropagation();
    if (this.disabled || this.readonly) {
      event.preventDefault();
      return;
    }
    this.checked = !this.checked;
    this.onChangeCallback(this.checked);
    this.checkedChange.emit(this.checked);
    if (this.onTouchedCallback) {
      this.onTouchedCallback();
    }
  }

  writeValue(value: any): void {
    if (value === null) {
      value = false;
    }
    if (value !== this.checked) {
      this.checked = value;
    }
  }

  registerOnChange(fn: any): void {
    this.onChangeCallback = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouchedCallback = fn;
  }

  ngDoCheck(): void {
    if (this.ngControl) {
      // We need to re-evaluate this on every change detection cycle, because there are some
      // error triggers that we can't subscribe to (e.g. parent form submissions). This means
      // that whatever logic is in here has to be super lean or we risk destroying the performance.
      this.updateErrorState();
      this._cdr.markForCheck();
    }
  }

  setDisabledState(isDisabled: boolean) {
    this.disabled = isDisabled;
  }

  /** @docs-private */
  touch() {
    this.onTouchedCallback();
  }

  /** @docs-private */
  updateErrorState() {
    const oldState = this.errorState;
    const parent = this._parentFormGroup || this._parentForm;
    const control = this.ngControl ? (this.ngControl.control as FormControl) : null;
    const newState = this._errorStateMatcher.isErrorState(control, parent);

    if (newState !== oldState) {
      this.errorState = newState;
    }
  }

  /** @docs-private */
  get labelHasContent() {
    return !!this._switcherLabelWrapper.nativeElement.innerHTML.trim();
  }

  /**
   * Callback for when the content of the label has changed.
   * @docs-private
   */
  labelContentChanged() {
    this._cdr.detectChanges();
  }

  /** Forward focus from host to hidden input field */
  _forwardFocusToInput() {
    this._nativeInput.nativeElement.focus();
  }

  /** Sets switcher to readonly. */
  @Input({ transform: booleanAttribute }) readonly = false;

  setReadonly(value: boolean): void {
    this.readonly = value;
    this._cdr.markForCheck();
  }
}
