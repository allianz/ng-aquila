import { NxFormfieldControl } from '@allianz/ng-aquila/formfield';
import { NxAbstractControl } from '@allianz/ng-aquila/shared';
import {
  _formatCurrencyParts,
  ErrorStateMatcher,
  IdGenerationService,
  NX_CURRENCY_DEFAULT_OPTIONS,
} from '@allianz/ng-aquila/utils';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DoCheck,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  LOCALE_ID,
  model,
  numberAttribute,
  OnInit,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import {
  ControlValueAccessor,
  FormGroupDirective,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  NgControl,
  NgForm,
  ValidationErrors,
  Validator,
  Validators,
} from '@angular/forms';
import { map } from 'rxjs/operators';

import { NX_CURRENCY_INPUT_PARSE_ERROR, parseAmount } from './currency-parser';

@Component({
  selector: 'nx-currency-input',
  templateUrl: './currency-input.component.html',
  styleUrl: './currency-input.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NxFormfieldControl, useExisting: NxCurrencyInputComponent },
    { provide: NG_VALUE_ACCESSOR, useExisting: NxCurrencyInputComponent, multi: true },
    { provide: NG_VALIDATORS, useExisting: NxCurrencyInputComponent, multi: true },
    { provide: NxAbstractControl, useExisting: NxCurrencyInputComponent },
  ],
})
export class NxCurrencyInputComponent
  implements
    NxFormfieldControl<number>,
    ControlValueAccessor,
    Validator,
    NxAbstractControl,
    OnInit,
    DoCheck
{
  readonly controlType = 'nx-currency-input';
  readonly shouldLabelFloat = true;

  /** The amount. `null` while the input is empty or the text cannot be read as an amount. */
  readonly valueModel = model<number | null>(null, { alias: 'value' });
  get value(): number | null {
    return this.valueModel();
  }

  /**
   * The ISO 4217 currency code, e.g. 'EUR'. If not provided, uses the currency of
   * `NX_CURRENCY_DEFAULT_OPTIONS`, which is 'USD' by default.
   */
  readonly currencyInput = input<string | undefined>(undefined, { alias: 'currency' });

  /** Resolved currency: the `currency` input, otherwise the default currency. */
  readonly currency = computed(() => this.currencyInput() || this._defaultCurrency);

  /**
   * The locale used for formatting, e.g. 'de-DE'. If not provided, uses the application's
   * `LOCALE_ID`.
   */
  readonly locale = input<string>();

  /**
   * The number of decimals, an integer from 0 to 100. If not provided, uses the number of
   * decimals of the currency, e.g. 2 for EUR and 0 for JPY.
   */
  readonly decimals = input<number | undefined, unknown>(undefined, {
    transform: (value) => {
      const decimals = numberAttribute(value);
      return Number.isNaN(decimals) ? undefined : decimals;
    },
  });

  /** The id of the input element. */
  readonly idInput = input(inject(IdGenerationService).nextId('nx-currency-input'), {
    alias: 'id',
  });
  get id(): string {
    return this.idInput();
  }

  /** The placeholder of the input element. */
  readonly placeholderInput = input('', { alias: 'placeholder' });
  get placeholder(): string {
    return this.placeholderInput();
  }

  /** Whether the input is disabled. */
  readonly disabledInput = input(false, { alias: 'disabled', transform: booleanAttribute });
  get disabled(): boolean {
    return this._disabled();
  }
  private readonly _accessorDisabled = signal(false);
  protected readonly _disabled = computed(() => this._accessorDisabled() || this.disabledInput());

  /** Whether the input is readonly. */
  readonly readonlyInput = input(false, { alias: 'readonly', transform: booleanAttribute });
  get readonly(): boolean {
    return this._readonly();
  }
  private readonly _controlReadonly = signal(false);
  protected readonly _readonly = computed(() => this._controlReadonly() || this.readonlyInput());

  /**
   * Whether an amount is required. Only sets the aria attribute, validation stays with the form.
   * If not set, uses whether the form control has `Validators.required`.
   */
  readonly requiredInput = input<boolean | undefined, unknown>(undefined, {
    alias: 'required',
    transform: booleanAttribute,
  });
  get required(): boolean {
    return (
      this.requiredInput() ?? this.ngControl?.control?.hasValidator(Validators.required) ?? false
    );
  }

  ngControl: NgControl | null = null;

  get empty(): boolean {
    return this._text() === '';
  }

  get focused(): boolean {
    return this._focused();
  }

  get errorState(): boolean {
    return this._errorState();
  }

  get elementRef(): ElementRef<HTMLInputElement> {
    return this._inputElement();
  }

  private readonly _injector = inject(Injector);
  private readonly _defaultLocale = inject(LOCALE_ID);
  private readonly _defaultCurrency = inject(NX_CURRENCY_DEFAULT_OPTIONS).currency;
  private readonly _errorStateMatcher = inject(ErrorStateMatcher);
  private readonly _parentForm =
    inject(NgForm, { optional: true }) ?? inject(FormGroupDirective, { optional: true });

  private readonly _locale = computed(() => this.locale() || this._defaultLocale);

  private readonly _decimals = computed(
    () =>
      this.decimals() ??
      new Intl.NumberFormat(this._locale(), {
        style: 'currency',
        currency: this.currency(),
      }).resolvedOptions().maximumFractionDigits!,
  );

  private readonly _currencyParts = computed(() =>
    _formatCurrencyParts(0, this._locale(), this.currency()),
  );
  protected readonly _currencySymbol = computed(() => this._currencyParts().currency);
  protected readonly _currencyAfterValue = computed(() => this._currencyParts().currencyAfterValue);
  protected readonly _currencyName = computed(() =>
    new Intl.DisplayNames(this._locale(), { type: 'currency' }).of(this.currency()),
  );

  protected readonly _text = linkedSignal(() => {
    const value = this.valueModel();
    return untracked(() => this._format(value, !this._focused()));
  });
  private readonly _parseError = linkedSignal({
    source: this.valueModel,
    computation: () => false,
  });
  private readonly _focused = signal(false);
  private readonly _describedByIds = signal<string[]>([]);
  protected readonly _ariaLabel = signal('');

  protected readonly _errorState = signal(false);

  protected readonly _currencyNameId = computed(() => `${this.idInput()}-currency`);
  protected readonly _describedBy = computed(() =>
    [this._currencyNameId(), ...this._describedByIds()].join(' '),
  );

  private readonly _inputElement = viewChild.required<ElementRef<HTMLInputElement>>('input');

  private readonly _state = computed(() => [
    this._focused(),
    this._text() === '',
    this._errorState(),
    this._disabled(),
    this._readonly(),
    this.requiredInput(),
    this.placeholderInput(),
  ]);

  readonly stateChanges = toObservable(this._state).pipe(map(() => undefined));

  private _onChange: (value: number | null) => void = () => {};
  private _onTouched: () => void = () => {};

  constructor() {
    effect(() => {
      this._locale();
      this._decimals();
      untracked(() => this._reformat(!this._focused()));
    });
  }

  ngOnInit(): void {
    this.ngControl = this._injector.get(NgControl, null, { self: true });
  }

  ngDoCheck(): void {
    // Form state and custom matchers are not signals, and parent form submits have no event.
    if (this.ngControl) {
      this._errorState.set(
        this._errorStateMatcher.isErrorState(this.ngControl.control, this._parentForm),
      );
    }
  }

  /** Focuses the input element. */
  focus(options?: FocusOptions): void {
    this._inputElement().nativeElement.focus(options);
  }

  setReadonly(value: boolean): void {
    this._controlReadonly.set(value);
  }

  writeValue(value: number | null): void {
    this.valueModel.set(value ?? null);
    this._parseError.set(false);
    this._text.set(this._format(this.valueModel(), !this._focused()));
  }

  registerOnChange(fn: (value: number | null) => void): void {
    this._onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this._onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this._accessorDisabled.set(isDisabled);
  }

  validate(): ValidationErrors | null {
    return this._parseError() ? { [NX_CURRENCY_INPUT_PARSE_ERROR]: { text: this._text() } } : null;
  }

  setDescribedByIds(ids: string[]): void {
    this._describedByIds.set(ids);
  }

  setAriaLabel(value: string): void {
    this._ariaLabel.set(value);
  }

  onContainerClick(): void {
    this.focus();
  }

  protected _onInput(text: string): void {
    const amount = parseAmount(text, this._locale(), this._decimals());
    // Set the model first: setting it after `_text` and `_parseError` would reset both.
    this.valueModel.set(amount ?? null);
    this._text.set(text);
    this._parseError.set(amount === undefined);
    this._onChange(this.valueModel());
  }

  protected _onFocus(): void {
    this._focused.set(true);
    this._reformat(false);
  }

  protected _onBlur(): void {
    this._focused.set(false);
    if (this._text().trim() === '') {
      this._text.set('');
    }
    this._reformat(true);
    this._onTouched();
  }

  private _reformat(grouped: boolean): void {
    const value = this.valueModel();
    if (value === null || this._parseError()) {
      return;
    }
    this._text.set(this._format(value, grouped));
  }

  private _format(amount: number | null, grouped: boolean): string {
    if (amount === null) {
      return '';
    }
    const decimals = this._decimals();
    return new Intl.NumberFormat(this._locale(), {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
      useGrouping: grouped,
    }).format(amount);
  }
}
