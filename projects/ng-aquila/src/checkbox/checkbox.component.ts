import { NxErrorComponent, NxLabelComponent } from '@allianz/ng-aquila/base';
import { NxFocusAlwaysVisible } from '@allianz/ng-aquila/config/focus';
import { NxIconModule } from '@allianz/ng-aquila/icon';
import { NxAbstractControl } from '@allianz/ng-aquila/shared';
import { ErrorStateMatcher, IdGenerationService } from '@allianz/ng-aquila/utils';
import { FocusMonitor, FocusOrigin } from '@angular/cdk/a11y';
import { BooleanInput, coerceBooleanProperty } from '@angular/cdk/coercion';
import { CdkObserveContent } from '@angular/cdk/observers';
import { Platform } from '@angular/cdk/platform';
import {
  AfterContentInit,
  AfterViewInit,
  booleanAttribute,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  ContentChild,
  contentChild,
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
  Self,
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
} from '@angular/forms';
import { FORM_FIELD } from '@angular/forms/signals';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

export class NxCheckboxChangeEvent {
  constructor(
    /** The checked value of the checkbox. */
    readonly checked: boolean,
    /** The value of the checkbox. */
    readonly value: string,
    /** The component instance of the checkbox which emitted the change event. */
    readonly checkbox: NxCheckboxComponent,
  ) {}
}

export class NxCheckboxGroupChangeEvent {
  constructor(
    /** The value of the checkbox group. An array containing all checked checkbox values. */
    readonly value: string[],
    /** The component instance of the checkbox group. */
    readonly checkboxGroup: NxCheckboxGroupComponent,
  ) {}
}

/** Size of the label. */
export type NxCheckboxLabelSize = 'small' | 'large';

@Component({
  selector: 'nx-checkbox-group',
  templateUrl: 'checkbox-group.component.html',
  styleUrls: ['checkbox-group.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.nx-checkbox-group]': 'true',
    '[class.nx-checkbox-group--negative]': 'negative',
    '[attr.id]': 'id()',
    '[attr.required]': 'required',
    '[attr.disabled]': 'disabled || null',
    '[attr.role]': '"group"',
    '[attr.aria-labelledby]': 'getLabelledby()',
    '[attr.aria-describedby]': '_describedBy()',
    '(focusout)': '_onFocusOut($event)',
  },
  imports: [],
  providers: [
    {
      provide: NxAbstractControl,
      useExisting: forwardRef(() => NxCheckboxGroupComponent),
    },
  ],
})
export class NxCheckboxGroupComponent
  implements ControlValueAccessor, AfterContentInit, OnDestroy, DoCheck, NxAbstractControl
{
  @ContentChildren(forwardRef(() => NxCheckboxComponent), { descendants: true })
  _checkboxes!: QueryList<NxCheckboxComponent>;

  readonly _label = contentChild(NxLabelComponent, { descendants: true });

  @ContentChild(NxErrorComponent) error!: NxErrorComponent;

  errorState = false;

  readonly _stateChanges = new Subject<void>();

  @Output() readonly selectionChange = new EventEmitter<NxCheckboxGroupChangeEvent>();

  /** Sets the Id of the checkbox group. */

  readonly id = input<string>(inject(IdGenerationService).nextId('nx-checkbox-group'), {
    alias: 'id',
  });

  private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Sets additional aria-labelledby IDs to be merged with the auto-generated label reference on the group element. */
  readonly ariaLabelledBy = input<string | null>(null);

  /** Sets additional aria-describedby IDs to be merged with the label hint reference on the group element. */
  readonly ariaDescribedBy = input<string | null>(null);

  protected readonly _describedBy = computed(() => {
    const ids = [this.ariaDescribedBy(), this._label()?.hintId()].filter(Boolean);
    return ids.length ? ids.join(' ') : null;
  });

  /** Sets the name of the checkboxes inside the nx-checkbox-group. */
  @Input() set name(value: string) {
    this._name = value;
    this._cdr.markForCheck();
  }
  get name(): string {
    return this._name;
  }
  private _name = '';

  /** Disables all checkboxes inside the nx-checkbox-group. */
  @Input() set disabled(value: BooleanInput) {
    this._disabled = coerceBooleanProperty(value);
    const label = this._label();
    if (label) {
      label.disabled = this._disabled;
    }
    this._stateChanges.next();
  }
  get disabled(): boolean {
    return this._disabled;
  }
  private _disabled = false;

  /** Sets all checkboxes in the group to readonly. */
  @Input({ transform: booleanAttribute }) set readonly(value) {
    this._readonly = value;
    this._stateChanges.next();
  }
  get readonly() {
    return this._readonly;
  }
  private _readonly = false;

  /** Set the negative styles for all the checkboxes inside the nx-checkbox-group */
  @Input() set negative(value: BooleanInput) {
    this._negative = coerceBooleanProperty(value);
    this._cdr.markForCheck();
    this._stateChanges.next();
  }
  get negative(): boolean {
    return this._negative;
  }
  private _negative = false;

  /** Sets the label size of the checkboxes inside the group */
  @Input() set labelSize(value: NxCheckboxLabelSize) {
    this._labelSize = value;
    this._stateChanges.next();
  }
  get labelSize(): NxCheckboxLabelSize {
    return this._labelSize!;
  }
  private _labelSize?: NxCheckboxLabelSize;

  /** Whether the nx-checkbox-group are required. */
  @Input() set required(value: BooleanInput) {
    this._required = coerceBooleanProperty(value);
  }
  get required(): boolean {
    return !!this._required;
  }
  private _required?: boolean;

  private _value?: any[];

  private readonly _destroyed = new Subject<void>();

  private readonly _formField = inject(FORM_FIELD, { optional: true, self: true });

  constructor(
    private readonly _cdr: ChangeDetectorRef,
    private readonly _errorStateMatcher: ErrorStateMatcher,
    @Optional() private readonly _parentForm: NgForm | null,
    @Optional() private readonly _parentFormGroup: FormGroupDirective | null,
    @Optional() @Self() readonly ngControl: NgControl | null,
  ) {
    if (this.ngControl) {
      // Note: we provide the value accessor through here, instead of
      // the `providers` to avoid running into a circular import.
      this.ngControl.valueAccessor = this;
    }
  }

  setReadonly(value: boolean): void {
    this.readonly = value;
    this._cdr.markForCheck();
  }

  ngAfterContentInit(): void {
    setTimeout(() => {
      this._updateSelectedCheckboxFromValue(true);
    });

    this._checkboxes.changes.pipe(takeUntil(this._destroyed)).subscribe(() => {
      this._value = this._checkboxes.filter((checkbox) => checkbox.checked).map((cb) => cb.value);

      if (this._formField) {
        this._formField.state().value.set(this._value);
      } else if (this.ngControl) {
        this.ngControl.control!.setValue(this._value);
      }
      this._updateSelectedCheckboxFromValue();
    });
  }

  ngDoCheck(): void {
    if (this.ngControl) {
      // We need to re-evaluate this on every change detection cycle, because there are some
      // error triggers that we can't subscribe to (e.g. parent form submissions). This means
      // that whatever logic is in here has to be super lean or we risk destroying the performance.
      this.updateErrorState();
    }
  }

  ngOnDestroy(): void {
    this._destroyed.next();
    this._destroyed.complete();
    this._stateChanges.complete();
  }

  writeValue(value: any): void {
    if (this._value !== value) {
      this._value = value;
      this._updateSelectedCheckboxFromValue();
    }
  }

  registerOnChange(fn: (value: any) => void) {
    this._onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this._onTouched = fn;
  }

  setDisabledState?(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  private _onChange: (value: any) => void = () => {};

  private _onTouched: () => any = () => {};

  private _updateSelectedCheckboxFromValue(initialisation = false): void {
    // prevent reset of class values with empty array during initialisation
    const isValueSet = initialisation ? !!this._value && this._value.length : !!this._value;
    if (this._checkboxes?.length && isValueSet) {
      this._checkboxes.map((checkbox) => {
        checkbox.checked = this._value!.includes(checkbox.value);
      });
    }
  }

  /** @docs-private */
  change(value: unknown) {
    const checkedCheckboxValues = this._checkboxes
      .filter((checkbox) => checkbox.checked)
      .map((checkbox) => checkbox.value);
    this._onChange(checkedCheckboxValues);

    this.selectionChange.emit(new NxCheckboxGroupChangeEvent(checkedCheckboxValues, this));
  }

  /** Checkbox instances in the checkbox group. */
  get checkboxes(): NxCheckboxComponent[] {
    return this._checkboxes.toArray();
  }

  /** @docs-private */
  updateErrorState() {
    const oldState = this.errorState;
    const parent = this._parentFormGroup || this._parentForm;
    const control = this.ngControl ? (this.ngControl.control as FormControl) : null;
    const newState = this._errorStateMatcher.isErrorState(control, parent);

    if (newState !== oldState) {
      this.errorState = newState;
      this._cdr.markForCheck();
    }
  }

  getLabelledby() {
    const ids = [this.ariaLabelledBy(), this._label()?.id, this.error?.id].filter(Boolean);
    return ids.length ? ids.join(' ') : null;
  }

  _onFocusOut(event: FocusEvent) {
    if (!this._elementRef.nativeElement.contains(event.relatedTarget as Node)) {
      this._onTouched();
    }
  }
}

@Component({
  selector: 'nx-checkbox',
  templateUrl: 'checkbox.component.html',
  styleUrls: ['checkbox.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.nx-checkbox]': 'true',
    '[class.disabled]': 'disabled',
    '[class.nx-checkbox--label-large]': 'labelSize === "large"',
    '[class.nx-checkbox--label-small]': 'labelSize === "small"',
    '[class.nx-checkbox--negative]': 'negative',
    '[class.has-error]': 'errorState() || null',
    '[attr.required]': 'required',
    '[attr.aria-invalid]': 'errorState() || null',
    '[class.is-readonly]': 'readonly',
    '[class.can-hover]': '!readonly && !disabled && !negative',
  },
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NxCheckboxComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => NxCheckboxComponent),
      multi: true,
    },
    {
      provide: NxAbstractControl,
      useExisting: forwardRef(() => NxCheckboxComponent),
    },
  ],
  imports: [NxIconModule, CdkObserveContent],
  hostDirectives: [NxFocusAlwaysVisible],
})
export class NxCheckboxComponent
  implements
    ControlValueAccessor,
    OnDestroy,
    OnInit,
    AfterViewInit,
    Validator,
    NxAbstractControl,
    DoCheck
{
  /** @docs-private */
  @ViewChild('checkboxLabelWrapper', { static: true }) _checkboxLabelWrapper!: ElementRef;

  @ViewChild('input') _nativeInput!: ElementRef<HTMLElement>;

  @ContentChild(NxErrorComponent) error: NxErrorComponent | undefined;

  readonly ariaLabel = input<string | null>(null);
  readonly ariaLabelledBy = input<string | null>(null);
  /** Sets the aria-describedby attribute on the native input element, merged with any projected error id. */
  readonly ariaDescribedBy = input<string | null>(null);

  /** @docs-private */
  protected get _getAriaDescribedBy(): string | null {
    const ids = [this.ariaDescribedBy(), this.error?.id].filter(Boolean);
    return ids.length ? ids.join(' ') : null;
  }
  /**
   * Id of the checkbox.
   *
   * If not set, the checkbox gets an incremented value by default.
   */

  readonly id = input<string>(inject(IdGenerationService).nextId('nx-checkbox'), { alias: 'id' });

  readonly inputId = computed(() => `${this.id()}-input`);
  readonly labelId = computed(() => `${this.id()}-label`);

  /** Name of the checkbox. */
  @Input() set name(name: string) {
    this._name = name;
  }
  get name(): string {
    return this.checkboxGroup?.name || this._name!;
  }
  private _name: string | null = null;

  /** Whether the checkbox is disabled. */
  @Input() set disabled(value: BooleanInput) {
    const newValue = coerceBooleanProperty(value);
    if (newValue !== this._disabled) {
      this._disabled = newValue;
      this._cdr.markForCheck();
    }
  }
  get disabled(): boolean {
    return this.checkboxGroup?.disabled || this._disabled;
  }
  private _disabled = false;

  /** Whether the checkbox should be readonly. */
  @Input({ transform: booleanAttribute }) set readonly(value) {
    this._readonly.set(value);
  }
  get readonly() {
    return this.checkboxGroup?.readonly || this._readonly();
  }
  private readonly _readonly = signal(false);
  /**
   * Sets the label size of the checkbox.
   *
   * Default: `'small'`.
   */
  @Input() set labelSize(value: NxCheckboxLabelSize) {
    this._labelSize = value;
    this._cdr.markForCheck();
  }
  get labelSize(): NxCheckboxLabelSize {
    return this.checkboxGroup?.labelSize || this._labelSize;
  }
  private _labelSize: NxCheckboxLabelSize = 'small';

  /**
   * Whether the checkbox has negative styling.
   */
  @Input() set negative(value: BooleanInput) {
    const newValue = coerceBooleanProperty(value);
    if (newValue !== this._negative) {
      this._negative = newValue;
      this._cdr.markForCheck();
    }
  }
  get negative(): boolean {
    return this.checkboxGroup?.negative || this._negative;
  }
  private _negative = false;

  /** Whether the checkbox is checked. */
  @Input() set checked(value: BooleanInput) {
    const newValue = coerceBooleanProperty(value);
    if (newValue !== this._checked) {
      if (this._indeterminate) {
        this._setIndeterminate(false);
      }
      this._setChecked(newValue);
    }
  }
  get checked(): boolean {
    return this._checked;
  }
  private _checked = false;

  private _indeterminate = false;

  /** Whether the checkbox is indeterminated. */
  @Input() set indeterminate(value: BooleanInput) {
    const newValue = coerceBooleanProperty(value);
    if (this._indeterminate !== newValue) {
      if (this._checked) {
        this._setChecked(false);
      }
      this._setIndeterminate(newValue);
    }
    this._cdr.markForCheck();
  }
  get indeterminate(): boolean {
    return this._indeterminate;
  }

  /** Whether the checkbox is required. */
  @Input() set required(value: BooleanInput) {
    this._required = coerceBooleanProperty(value);
  }
  get required(): boolean {
    return !!this._required;
  }
  private _required?: boolean;

  /** Sets the value of the checkbox. Default value is the checked status. */
  @Input() set value(value: string) {
    this._value = value;
    this._cdr.markForCheck();
  }
  get value(): string {
    return this._value ? this._value : this.checked.toString();
  }
  private _value = '';

  /** An event emitted when the indeterminate value has changed */
  @Output() readonly indeterminateChange = new EventEmitter<boolean>(false);

  /**
   * An event emitted when the checked value has changed.
   *
   * Emits the boolean checked value of the changed checkbox.
   */
  @Output() readonly checkedChange = new EventEmitter<boolean>(false);

  /**
   * An event emitted when the checked value has changed.
   *
   * Emits a NxCheckboxChangeEvent.
   */
  @Output() readonly checkboxChange = new EventEmitter<NxCheckboxChangeEvent>();

  /** @docs-private */
  get labelHasContent(): boolean {
    return !!this._checkboxLabelWrapper.nativeElement.innerHTML.trim();
  }

  private readonly _destroyed = new Subject<void>();

  /**
   * Callback for when the content of the label has changed.
   * @docs-private
   */
  labelContentChanged() {
    this._cdr.detectChanges();
  }

  ngControl: NgControl | null = null;
  _parentForm: NgForm | null = null;
  _parentFormGroup: FormGroupDirective | null = null;

  protected errorState = signal<boolean>(false);

  private readonly _elementRef = inject(ElementRef);
  private readonly _isSafari = inject(Platform).SAFARI;
  private _repaintInProgress = false;

  constructor(
    private readonly _cdr: ChangeDetectorRef,
    private readonly _errorStateMatcher: ErrorStateMatcher,
    @Optional() readonly checkboxGroup: NxCheckboxGroupComponent | null,
    private readonly _focusMonitor: FocusMonitor,
    private readonly injector: Injector,
  ) {}

  ngDoCheck(): void {
    if (this.ngControl || this.checkboxGroup) {
      this.updateErrorState();
    }
  }

  setReadonly(value: boolean): void {
    this.readonly = value;
  }

  validate(control: AbstractControl<any, any>): ValidationErrors | null {
    return this.required && control.value !== true ? { required: true } : null;
  }

  private updateErrorState() {
    const parent = this._parentFormGroup || this._parentForm;
    const control = this.checkboxGroup?.ngControl || this.ngControl;
    this.errorState.set(this._errorStateMatcher.isErrorState(control, parent));
  }

  ngOnInit(): void {
    this.ngControl = this.injector.get(NgControl, null, { self: true });
    this._parentForm = this.injector.get(NgForm, null);
    this._parentFormGroup = this.injector.get(FormGroupDirective, null);

    if (this.checkboxGroup) {
      this.name = this.checkboxGroup.name;
      // when relevant properties of the parent like name and disabled change
      // we need to let change detection know that the template needs an update
      this.checkboxGroup._stateChanges.pipe(takeUntil(this._destroyed)).subscribe(() => {
        this._cdr.markForCheck();
      });
    }
  }

  ngAfterViewInit(): void {
    this._focusMonitor.monitor(this._nativeInput);
    this._focusMonitor.monitor(this._elementRef, true);
  }

  ngOnDestroy(): void {
    this._destroyed.next();
    this._destroyed.complete();
    this._focusMonitor.stopMonitoring(this._nativeInput);
    this._focusMonitor.stopMonitoring(this._elementRef);
  }

  private _setIndeterminate(value: boolean) {
    this._indeterminate = value;
    this.indeterminateChange.emit(this._indeterminate);
    this._cdr.markForCheck();
    this._forceRepaintInSafari();
  }

  private _setChecked(value: boolean) {
    this._checked = value;
    this._cdr.markForCheck();
    this._forceRepaintInSafari();
  }

  /**
   * Forces the checkbox to repaint in Safari.
   * Safari has known issues with :has() CSS selectors causing missed repaints,
   * especially in Shadow DOM contexts with multiple checkboxes.
   * See https://github.developer.allianz.io/ilt/ngx-brand-kit/issues/5167
   */
  private _forceRepaintInSafari(): void {
    if (!this._isSafari || this._repaintInProgress) {
      return;
    }
    this._repaintInProgress = true;
    const el = this._elementRef.nativeElement;
    const originalVisibility = el.style.visibility;
    el.style.visibility = 'hidden';
    requestAnimationFrame(() => {
      el.style.visibility = originalVisibility;
      this._repaintInProgress = false;
    });
  }

  /** Toggles the checked state of the checkbox. */
  toggle() {
    this.checked = !this.checked;
    this.onChangeCallback(this.checked);
    if (this.checkboxGroup !== null) {
      this.checkboxGroup.change(this);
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

  private onChangeCallback = (_: any) => {};

  registerOnChange(onChange: any): void {
    this.onChangeCallback = onChange;
  }

  private onTouchedCallback = () => {};

  registerOnTouched(onTouched: any): void {
    this.onTouchedCallback = onTouched;
  }

  setDisabledState?(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  /** Focuses the checkbox element. */
  focus(focusOrigin?: FocusOrigin) {
    this._focusMonitor.focusVia(this._nativeInput, focusOrigin as FocusOrigin);
  }

  /** @docs-private */
  touch() {
    this.onTouchedCallback();
  }

  /** @docs-private */
  _onInputClick(event: Event): void {
    // stop the propagation of the native click on the checkbox input so that a click is not triggered twice
    event.stopPropagation();

    if (this.disabled || this.readonly) {
      event.preventDefault();
      return;
    }
    this.toggle();
    this.checkedChange.emit(this._checked);
    this.checkboxChange.emit(this._createChangeEvent(this._checked));
  }

  /** @docs-private */
  private _createChangeEvent(checkedValue: boolean): NxCheckboxChangeEvent {
    return new NxCheckboxChangeEvent(checkedValue, this.value, this);
  }
}
