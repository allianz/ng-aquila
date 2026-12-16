import { NxErrorComponent } from '@allianz/ng-aquila/base';
import { NxFormfieldComponent, NxFormfieldModule } from '@allianz/ng-aquila/formfield';
import { ErrorStateMatcher, NX_CURRENCY_DEFAULT_OPTIONS } from '@allianz/ng-aquila/utils';
import { ChangeDetectionStrategy, Component, LOCALE_ID, signal, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { disabled, form, FormField, readonly, required, validate } from '@angular/forms/signals';
import { By } from '@angular/platform-browser';

import { NxCurrencyInputComponent } from './currency-input.component';
import { NX_CURRENCY_INPUT_PARSE_ERROR } from './currency-parser';

@Component({
  selector: 'test-currency-input-signal-form-host',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormField, NxFormfieldModule, NxCurrencyInputComponent, NxErrorComponent],
  template: `
    <nx-formfield label="Amount">
      <nx-currency-input
        [formField]="amountForm.amount"
        [currency]="currency"
        [locale]="locale"
        [decimals]="decimals"
      />
      <nx-error nxFormfieldError>Please enter a valid amount</nx-error>
    </nx-formfield>
  `,
})
class SignalFormHost {
  currency = 'EUR';
  locale = 'de-DE';
  decimals: number | undefined;
  model = signal<{ amount: number | null }>({ amount: null });
  amountForm = form(this.model, (path) => {
    required(path.amount);
  });
}

@Component({
  selector: 'test-currency-input-disabled-host',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormField, NxFormfieldModule, NxCurrencyInputComponent],
  template: `
    <nx-formfield label="Amount">
      <nx-currency-input [formField]="amountForm.amount" />
    </nx-formfield>
  `,
})
class DisabledHost {
  model = signal({ amount: 10 as number | null });
  amountForm = form(this.model, (path) => {
    disabled(path.amount);
  });
}

@Component({
  selector: 'test-currency-input-defaults-host',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [ReactiveFormsModule, NxFormfieldModule, NxCurrencyInputComponent, NxErrorComponent],
  template: `
    <nx-formfield label="Amount">
      <nx-currency-input [formControl]="amount" />
      <nx-error nxFormfieldError>Please enter a valid amount</nx-error>
    </nx-formfield>
  `,
})
class DefaultsHost {
  amount = new FormControl<number | null>(1234.5);
}

@Component({
  selector: 'test-currency-input-required-reactive-host',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [ReactiveFormsModule, NxFormfieldModule, NxCurrencyInputComponent],
  template: `
    <nx-formfield label="Amount">
      <nx-currency-input [formControl]="amount" />
    </nx-formfield>
  `,
})
class RequiredReactiveHost {
  amount = new FormControl<number | null>(null, Validators.required);
}

@Component({
  selector: 'test-currency-input-no-form-host',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxFormfieldModule, NxCurrencyInputComponent],
  template: `
    <nx-formfield label="Amount">
      <nx-currency-input />
    </nx-formfield>
  `,
})
class NoFormHost {}

@Component({
  selector: 'test-currency-input-static-decimals-host',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxFormfieldModule, NxCurrencyInputComponent],
  template: `
    <nx-formfield label="Amount">
      <nx-currency-input currency="EUR" locale="de-DE" decimals="0" />
    </nx-formfield>
  `,
})
class StaticDecimalsHost {}

@Component({
  selector: 'test-currency-input-shared-value-host',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [ReactiveFormsModule, NxFormfieldModule, NxCurrencyInputComponent],
  template: `
    <nx-formfield label="Euro">
      <nx-currency-input [formControl]="amount" currency="EUR" locale="de-DE" />
    </nx-formfield>
    <nx-formfield label="Yen">
      <nx-currency-input [formControl]="amount" currency="JPY" locale="ja-JP" />
    </nx-formfield>
  `,
})
class SharedValueHost {
  amount = new FormControl<number | null>(1234.56);
}

@Component({
  selector: 'test-currency-input-on-push-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField, NxFormfieldModule, NxCurrencyInputComponent, NxErrorComponent],
  template: `
    <nx-formfield label="Amount">
      <nx-currency-input [formField]="amountForm.amount" currency="EUR" locale="de-DE" />
      <nx-error nxFormfieldError>Not allowed</nx-error>
    </nx-formfield>
  `,
})
class OnPushHost {
  readonly invalid = signal(false);
  readonly model = signal<{ amount: number | null }>({ amount: 10 });
  readonly amountForm = form(this.model, (path) => {
    validate(path.amount, () => (this.invalid() ? { kind: 'notAllowed' } : undefined));
  });
}

@Component({
  selector: 'test-currency-input-readonly-host',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormField, NxFormfieldModule, NxCurrencyInputComponent],
  template: `
    <nx-formfield label="Amount">
      <nx-currency-input [formField]="amountForm.amount" />
    </nx-formfield>
  `,
})
class ReadonlyHost {
  model = signal({ amount: 10 as number | null });
  amountForm = form(this.model, (path) => {
    readonly(path.amount);
  });
}

@Component({
  selector: 'test-currency-input-two-way-host',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxFormfieldModule, NxCurrencyInputComponent],
  template: `
    <nx-formfield label="Amount">
      <nx-currency-input [(value)]="amount" currency="EUR" locale="de-DE" />
    </nx-formfield>
  `,
})
class TwoWayHost {
  amount: number | null = 1234.5;
}

describe('NxCurrencyInputComponent', () => {
  let fixture: ComponentFixture<any>;

  function create<T>(host: Type<T>, providers: any[] = []) {
    TestBed.configureTestingModule({ providers });
    fixture = TestBed.createComponent(host);
    fixture.detectChanges();
    return fixture.componentInstance as T;
  }

  function inputElement(): HTMLInputElement {
    return fixture.debugElement.query(By.css('nx-currency-input input')).nativeElement;
  }

  function currencyInput(): HTMLElement {
    return fixture.debugElement.query(By.css('nx-currency-input')).nativeElement;
  }

  function formfield(): HTMLElement {
    return fixture.debugElement.query(By.directive(NxFormfieldComponent)).nativeElement;
  }

  function type(text: string) {
    const input = inputElement();
    input.dispatchEvent(new Event('focus'));
    input.value = text;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  function blur() {
    inputElement().dispatchEvent(new Event('blur'));
    fixture.detectChanges();
  }

  describe('formatting', () => {
    it('formats the model value with group separators and the currency decimals', () => {
      const host = create(SignalFormHost);
      host.model.set({ amount: 1234.5 });
      fixture.detectChanges();

      expect(inputElement().value).toBe('1.234,50');
    });

    it('shows the amount without group separators while focused', () => {
      const host = create(SignalFormHost);
      host.model.set({ amount: 1234.5 });
      fixture.detectChanges();

      inputElement().dispatchEvent(new Event('focus'));
      fixture.detectChanges();
      expect(inputElement().value).toBe('1234,50');

      blur();
      expect(inputElement().value).toBe('1.234,50');
    });

    it('keeps the typed text until blur', () => {
      const host = create(SignalFormHost);
      type('1234,5');

      expect(host.model().amount).toBe(1234.5);
      expect(inputElement().value).toBe('1234,5');

      blur();
      expect(inputElement().value).toBe('1.234,50');
    });

    it('rounds to the number of decimals', () => {
      const host = create(SignalFormHost);
      type('1,999999');
      blur();

      expect(host.model().amount).toBe(2);
      expect(inputElement().value).toBe('2,00');
    });

    it('rounds half up', () => {
      const host = create(SignalFormHost);
      type('1,005');

      expect(host.model().amount).toBe(1.01);
    });

    it('uses the decimals of the currency', () => {
      const host = create(SignalFormHost);
      host.currency = 'JPY';
      host.locale = 'ja-JP';
      fixture.detectChanges();
      type('1234.5');
      blur();

      expect(host.model().amount).toBe(1235);
      expect(inputElement().value).toBe('1,235');
    });

    it('uses the decimals input over the currency decimals', () => {
      const host = create(SignalFormHost);
      host.decimals = 0;
      fixture.detectChanges();
      type('12,4');
      blur();

      expect(host.model().amount).toBe(12);
      expect(inputElement().value).toBe('12');
    });

    it('accepts the decimals as a static attribute', () => {
      create(StaticDecimalsHost);
      type('12,4');
      blur();

      expect(inputElement().value).toBe('12');
    });

    it('accepts the decimals as a numeric string binding', () => {
      const host = create(SignalFormHost);
      host.decimals = '0' as unknown as number;
      fixture.detectChanges();
      type('12,4');
      blur();

      expect(host.model().amount).toBe(12);
      expect(inputElement().value).toBe('12');
    });

    it('keeps 0 decimals instead of falling back to the currency decimals', () => {
      const host = create(SignalFormHost);
      host.decimals = 0;
      fixture.detectChanges();
      type('1,6');

      expect(host.model().amount).toBe(2);
    });

    for (const invalid of [null, 'abc', '']) {
      it(`uses the decimals of the currency for the invalid decimals ${JSON.stringify(invalid)}`, () => {
        const host = create(SignalFormHost);
        host.decimals = invalid as unknown as number;
        fixture.detectChanges();
        type('1,999999');
        blur();

        expect(host.model().amount).toBe(2);
        expect(inputElement().value).toBe('2,00');
      });
    }

    it('does not change the model on focus or blur', () => {
      const host = create(SignalFormHost);
      host.model.set({ amount: 1234.5 + 0.0001 });
      fixture.detectChanges();

      inputElement().dispatchEvent(new Event('focus'));
      fixture.detectChanges();
      expect(inputElement().value).toBe('1234,50');
      blur();

      expect(inputElement().value).toBe('1.234,50');
      expect(host.model().amount).toBe(1234.5 + 0.0001);
      expect(host.amountForm.amount().dirty()).toBe(false);
    });

    it('shows a shared value without group separators in an input with fewer decimals', () => {
      const host = create(SharedValueHost);
      const yenInput: HTMLInputElement = fixture.debugElement.queryAll(By.css('input'))[1]
        .nativeElement;

      yenInput.dispatchEvent(new Event('focus'));
      fixture.detectChanges();
      expect(yenInput.value).toBe('1235');
      expect(host.amount.value).toBe(1234.56);

      yenInput.value = '123';
      yenInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      expect(host.amount.value).toBe(123);
    });

    it('clears text that is only whitespace on blur', () => {
      const host = create(SignalFormHost);
      type('   ');
      blur();

      expect(inputElement().value).toBe('');
      expect(host.model().amount).toBeNull();
      expect(formfield().classList).not.toContain('is-filled');
    });

    it('reformats when the locale changes', () => {
      const host = create(SignalFormHost);
      host.model.set({ amount: 1234.5 });
      fixture.detectChanges();

      host.locale = 'en-US';
      fixture.detectChanges();
      expect(inputElement().value).toBe('1,234.50');
    });
  });

  describe('parsing', () => {
    const cases: [locale: string, text: string, amount: number][] = [
      ['de-DE', '1.234,56', 1234.56],
      ['de-DE', '1234.56', 1234.56],
      ['de-DE', '1.234', 1234],
      ['de-DE', '1.5', 1.5],
      ['de-DE', '1.234.567', 1234567],
      ['de-DE', ' 12 ', 12],
      ['en-US', '1,234.56', 1234.56],
      ['en-US', '1234,56', 1234.56],
      ['en-US', '1,234', 1234],
      ['de-DE', '1,234', 1.23],
      ['en-US', '1.234', 1.23],
      ['fr-FR', '1.234', 1.23],
      ['en-US', '.5', 0.5],
      ['fr-FR', '1 234,56', 1234.56],
      ['de-CH', '1’234.56', 1234.56],
      ['hi-IN', '12,34,567.5', 1234567.5],
      ['de-DE', '.234', 0.23],
      ['en-US', ',500', 0.5],
      ['de-DE', "1'234,5", 1234.5],
      ['fr-FR', '1 234 567', 1234567],
      ['de-DE', '0.500', 0.5],
      ['en-US', '0,050', 0.05],
      ['hi-IN', '1,23,456', 123456],
      ['hi-IN', '1,234,567', 1234567],
      ['en-IN', '1,234,567.5', 1234567.5],
      ['de-DE', '01.500', 1500],
      ['de-DE', '00.500', 0.5],
    ];

    for (const [locale, text, amount] of cases) {
      it(`reads '${text}' in ${locale} as ${amount}`, () => {
        const host = create(SignalFormHost);
        host.locale = locale;
        fixture.detectChanges();
        type(text);

        expect(host.model().amount).toBe(amount);
        expect(
          host.amountForm
            .amount()
            .errors()
            .map((error) => error.kind),
        ).not.toContain(NX_CURRENCY_INPUT_PARSE_ERROR);
      });
    }

    it('sets the model to null for an empty input', () => {
      const host = create(SignalFormHost);
      host.model.set({ amount: 5 });
      fixture.detectChanges();
      type('');

      expect(host.model().amount).toBeNull();
    });

    const invalidTexts = [
      'abc',
      '12,3,4',
      '1.234,5.6',
      '1.23,456,7',
      '-5',
      '1.2.3',
      ',',
      '.',
      '12 34',
      "1'2'3",
      '1_000',
      '12345678901234567890',
      '1.23.456',
      '0.123.456',
      '1,234,56,789',
      ',234,567',
    ];

    for (const text of invalidTexts) {
      it(`reports a parse error for '${text}' and keeps the text`, () => {
        const host = create(SignalFormHost);
        host.model.set({ amount: 5 });
        fixture.detectChanges();
        type(text);
        blur();

        expect(host.model().amount).toBeNull();
        expect(inputElement().value).toBe(text);
        expect(host.amountForm.amount().errors()).toContainEqual(
          expect.objectContaining({ kind: NX_CURRENCY_INPUT_PARSE_ERROR }),
        );
      });
    }

    it('clears the text and the parse error on reset', () => {
      const host = create(SignalFormHost);
      type('abc');
      blur();

      host.amountForm.amount().reset();
      fixture.detectChanges();

      expect(inputElement().value).toBe('');
      expect(
        host.amountForm
          .amount()
          .errors()
          .map((error) => error.kind),
      ).not.toContain(NX_CURRENCY_INPUT_PARSE_ERROR);
    });

    it('clears the parse error once the text is valid', () => {
      const host = create(SignalFormHost);
      type('abc');
      type('12');

      expect(host.model().amount).toBe(12);
      expect(
        host.amountForm
          .amount()
          .errors()
          .map((error) => error.kind),
      ).not.toContain(NX_CURRENCY_INPUT_PARSE_ERROR);
    });
  });

  describe('currency symbol', () => {
    it('places the symbol after the amount in de-DE', () => {
      create(SignalFormHost);

      const suffix = currencyInput().querySelector('.nx-formfield__suffix');
      expect(suffix?.textContent?.trim()).toBe('€');
      expect(suffix?.getAttribute('aria-hidden')).toBe('true');
      expect(currencyInput().querySelector('.nx-formfield__prefix')).toBeNull();
    });

    it('places the symbol before the amount in en-US', () => {
      const host = create(SignalFormHost);
      host.locale = 'en-US';
      fixture.detectChanges();

      expect(currencyInput().querySelector('.nx-formfield__prefix')?.textContent?.trim()).toBe('€');
      expect(currencyInput().querySelector('.nx-formfield__suffix')).toBeNull();
    });

    it('describes the input with the currency name', () => {
      create(SignalFormHost);

      const ids = inputElement().getAttribute('aria-describedby')!.split(' ');
      const description = currencyInput().querySelector(`[id="${ids[0]}"]`);
      expect(description?.textContent?.trim()).toBe('Euro');
    });
  });

  describe('signal forms', () => {
    it('shows the formfield error after blur', () => {
      create(SignalFormHost);
      type('abc');
      expect(formfield().classList).not.toContain('has-error');

      blur();
      expect(formfield().classList).toContain('has-error');
      expect(inputElement().getAttribute('aria-invalid')).toBe('true');
      expect(inputElement().getAttribute('aria-describedby')).toContain(
        fixture.debugElement.query(By.directive(NxErrorComponent)).nativeElement.id,
      );
    });

    it('shows a validation error that appears later in an OnPush host', async () => {
      const host = create(OnPushHost);
      type('20');
      blur();
      await fixture.whenStable();
      expect(formfield().classList).not.toContain('has-error');

      host.invalid.set(true);
      await fixture.whenStable();
      fixture.detectChanges();

      expect(inputElement().getAttribute('aria-invalid')).toBe('true');
      expect(formfield().classList).toContain('has-error');
    });

    it('marks the field as touched on blur', () => {
      const host = create(SignalFormHost);
      type('1');
      blur();

      expect(host.amountForm.amount().touched()).toBe(true);
    });

    it('sets aria-required from the required validator', () => {
      create(SignalFormHost);

      expect(inputElement().getAttribute('aria-required')).toBe('true');
    });

    it('disables the input', () => {
      create(DisabledHost);

      expect(inputElement().disabled).toBe(true);
      expect(inputElement().classList).toContain('is-disabled');
      expect(formfield().classList).toContain('is-disabled');
    });

    it('makes the input readonly from the readonly rule', () => {
      create(ReadonlyHost);

      expect(inputElement().readOnly).toBe(true);
      expect(formfield().classList).toContain('is-readonly');
    });

    it('makes the input readonly with setReadonly()', () => {
      create(DefaultsHost);
      fixture.debugElement
        .query(By.directive(NxCurrencyInputComponent))
        .componentInstance.setReadonly(true);
      fixture.detectChanges();

      expect(inputElement().readOnly).toBe(true);
    });

    it('links the formfield label to the input', () => {
      create(SignalFormHost);

      const label = formfield().querySelector('label');
      expect(label?.getAttribute('for')).toBe(inputElement().id);
    });
  });

  describe('custom ErrorStateMatcher', () => {
    it('re-runs a matcher that reads plain state on every check', async () => {
      const matcher = { show: false, isErrorState: () => matcher.show };
      create(SignalFormHost, [{ provide: ErrorStateMatcher, useValue: matcher }]);
      expect(inputElement().getAttribute('aria-invalid')).toBe('false');

      matcher.show = true;
      fixture.detectChanges();
      expect(inputElement().getAttribute('aria-invalid')).toBe('true');

      await fixture.whenStable();
      fixture.detectChanges();
      expect(formfield().classList).toContain('has-error');
    });

    it('does not call the matcher without a form', () => {
      const matcher = { isErrorState: (control: { invalid: boolean }) => control.invalid };

      expect(() =>
        create(NoFormHost, [{ provide: ErrorStateMatcher, useValue: matcher }]),
      ).not.toThrow();
    });
  });

  describe('defaults', () => {
    function component(): NxCurrencyInputComponent {
      return fixture.debugElement.query(By.directive(NxCurrencyInputComponent)).componentInstance;
    }

    it('uses LOCALE_ID and USD without options', () => {
      create(DefaultsHost);

      expect(component().currency()).toBe('USD');
      expect(inputElement().value).toBe('1,234.50');
      expect(currencyInput().querySelector('.nx-formfield__prefix')?.textContent?.trim()).toBe('$');
    });

    it('uses LOCALE_ID and the currency of NX_CURRENCY_DEFAULT_OPTIONS', () => {
      create(DefaultsHost, [
        { provide: LOCALE_ID, useValue: 'de-DE' },
        { provide: NX_CURRENCY_DEFAULT_OPTIONS, useValue: { currency: 'EUR' } },
      ]);

      expect(component().currency()).toBe('EUR');
      expect(inputElement().value).toBe('1.234,50');
      expect(currencyInput().querySelector('.nx-formfield__suffix')?.textContent?.trim()).toBe('€');
    });

    it('prefers the currency input over NX_CURRENCY_DEFAULT_OPTIONS', () => {
      create(SignalFormHost, [
        { provide: NX_CURRENCY_DEFAULT_OPTIONS, useValue: { currency: 'GBP' } },
      ]);

      expect(component().currency()).toBe('EUR');
    });
  });

  describe('reactive forms', () => {
    it('writes the typed amount to the form control', () => {
      const host = create(DefaultsHost);
      type('99.5');

      expect(host.amount.value).toBe(99.5);
      expect(host.amount.dirty).toBe(true);
    });

    it('reports a parse error and shows it after blur', () => {
      const host = create(DefaultsHost);
      type('abc');

      expect(host.amount.value).toBeNull();
      expect(host.amount.hasError(NX_CURRENCY_INPUT_PARSE_ERROR)).toBe(true);
      expect(formfield().classList).not.toContain('has-error');

      blur();
      expect(host.amount.touched).toBe(true);
      expect(formfield().classList).toContain('has-error');
      expect(inputElement().getAttribute('aria-invalid')).toBe('true');
    });

    it('clears the text and the parse error on reset', () => {
      const host = create(DefaultsHost);
      type('abc');
      blur();

      host.amount.reset();
      fixture.detectChanges();

      expect(inputElement().value).toBe('');
      expect(host.amount.hasError(NX_CURRENCY_INPUT_PARSE_ERROR)).toBe(false);
    });

    it('sets aria-required from Validators.required', () => {
      create(RequiredReactiveHost);

      expect(inputElement().getAttribute('aria-required')).toBe('true');
    });

    it('disables the input', () => {
      const host = create(DefaultsHost);
      host.amount.disable();
      fixture.detectChanges();

      expect(inputElement().disabled).toBe(true);
      expect(formfield().classList).toContain('is-disabled');
    });
  });

  describe('two-way binding without a form', () => {
    it('shows the bound value', () => {
      create(TwoWayHost);

      expect(inputElement().value).toBe('1.234,50');
    });

    it('writes the typed amount to the bound property', () => {
      const host = create(TwoWayHost);
      type('99,5');

      expect(host.amount).toBe(99.5);
      expect(inputElement().value).toBe('99,5');
    });

    it('shows a value set from outside', () => {
      const host = create(TwoWayHost);
      host.amount = 5000;
      fixture.detectChanges();

      expect(inputElement().value).toBe('5.000,00');
    });

    it('replaces unreadable text with a value set from outside', () => {
      const host = create(TwoWayHost);
      type('abc');
      expect(host.amount).toBeNull();

      host.amount = 5000;
      fixture.detectChanges();
      blur();

      expect(inputElement().value).toBe('5.000,00');
    });
  });
});
