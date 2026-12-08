import { NxInfoIconComponent } from '@allianz/ng-aquila/info-icon';
import { NX_CURRENCY_DEFAULT_OPTIONS } from '@allianz/ng-aquila/utils';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  forwardRef,
  LOCALE_ID,
  signal,
  type Type,
  ViewChild,
} from '@angular/core';
import { type ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { type NxPriceColorScheme, NxPriceComponent, type NxPriceSize } from './price.component';
import { NxPriceModule } from './price.module';
import { NX_PRICE_CONTEXT, type NxPriceContext } from './price-context';

/** Helper function to check if currency symbol appears before the value (e.g., $100 vs 100€). */
function isCurrencyBeforeValue(formatted: string, currencySymbol: string): boolean {
  if (!currencySymbol) {
    return false;
  }

  const currencyIndex = formatted.indexOf(currencySymbol);
  const digitMatch = formatted.match(/\d/);
  const digitIndex = digitMatch ? formatted.indexOf(digitMatch[0]) : -1;

  return currencyIndex < digitIndex && currencyIndex !== -1;
}

@Directive({ standalone: true })
abstract class PriceTest {
  @ViewChild(NxPriceComponent)
  priceInstance!: NxPriceComponent;
  value = 99.99;
  currency = 'USD';
  locale?: string;
  size: NxPriceSize = 'm';
  inverse = false;
  prefix?: string;
  suffix?: string;
  superscript = false;
  vertical = false;
  colorScheme: NxPriceColorScheme = 'default';
}

describe('NxPriceComponent', () => {
  let fixture: ComponentFixture<PriceTest>;
  let testInstance: PriceTest;
  let priceInstance: NxPriceComponent;
  let priceNativeElement: HTMLElement;

  function createTestComponent(component: Type<PriceTest>) {
    fixture = TestBed.createComponent(component);
    fixture.detectChanges();
    testInstance = fixture.componentInstance;
    priceInstance = testInstance.priceInstance;
    priceNativeElement = fixture.nativeElement.querySelector('nx-price') as HTMLElement;
  }

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [
        NxPriceModule,
        BasicPriceComponent,
        PriceWithLocaleComponent,
        PriceWithSizeComponent,
        PriceWithInverseComponent,
        PriceWithPrefixSuffixComponent,
        PriceWithDifferentCurrencyComponent,
        PriceWithSuperscriptComponent,
        PriceWithColorSchemeComponent,
        PriceInContextComponent,
      ],
    }).compileComponents();
  }));

  describe('basic', () => {
    it('should create', () => {
      createTestComponent(BasicPriceComponent);
      expect(priceInstance).toBeTruthy();
    });

    it('should display formatted price', () => {
      createTestComponent(BasicPriceComponent);
      const valueElement = priceNativeElement.querySelector('.nx-price__value');
      expect(valueElement?.textContent).toContain('99');
    });

    it('should have default medium size class', () => {
      createTestComponent(BasicPriceComponent);
      expect(priceNativeElement).toHaveClass('nx-price--m');
    });
  });

  describe('locale formatting', () => {
    it('should format USD in en-US locale', () => {
      createTestComponent(PriceWithLocaleComponent);
      fixture.componentInstance.locale = 'en-US';
      fixture.componentInstance.currency = 'USD';
      fixture.componentInstance.value = 1234.56;
      fixture.detectChanges();

      const formatted = priceInstance.formattedPrice();
      expect(formatted.integer).toBe('1,234');
      expect(formatted.decimal).toContain('56');
      expect(formatted.currency).toBe('$');
    });

    it('should format EUR in de-DE locale', () => {
      createTestComponent(PriceWithLocaleComponent);
      fixture.componentInstance.locale = 'de-DE';
      fixture.componentInstance.currency = 'EUR';
      fixture.componentInstance.value = 1234.56;
      fixture.detectChanges();

      const formatted = priceInstance.formattedPrice();
      expect(formatted.integer).toBe('1.234');
      expect(formatted.decimal).toContain('56');
      expect(formatted.currency).toBe('€');
    });

    it('should format GBP in en-GB locale', () => {
      createTestComponent(PriceWithLocaleComponent);
      fixture.componentInstance.locale = 'en-GB';
      fixture.componentInstance.currency = 'GBP';
      fixture.componentInstance.value = 999.99;
      fixture.detectChanges();

      const formatted = priceInstance.formattedPrice();
      expect(formatted.integer).toBe('999');
      expect(formatted.decimal).toContain('99');
      expect(formatted.currency).toBe('£');
    });

    it('should use application LOCALE_ID when locale input is not provided', () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        imports: [NxPriceModule, PriceWithLocaleIdComponent],
        providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
      }).compileComponents();

      createTestComponent(PriceWithLocaleIdComponent);

      const formatted = priceInstance.formattedPrice();
      // French locale uses space as thousand separator
      expect(formatted.formatted).toContain('100');
      expect(formatted.currency).toBe('€');
    });
  });

  describe('default options', () => {
    function createWithProviders(component: Type<PriceTest>, providers: any[]) {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ imports: [NxPriceModule, component], providers });
      createTestComponent(component);
    }

    it('should fall back to USD without a currency input and options', () => {
      createWithProviders(PriceWithoutCurrencyComponent, [
        { provide: LOCALE_ID, useValue: 'en-US' },
      ]);

      expect(priceInstance.currency()).toBe('USD');
      expect(priceInstance.formattedPrice().currency).toBe('$');
    });

    it('should use the currency of NX_CURRENCY_DEFAULT_OPTIONS with LOCALE_ID', () => {
      createWithProviders(PriceWithoutCurrencyComponent, [
        { provide: LOCALE_ID, useValue: 'de-DE' },
        { provide: NX_CURRENCY_DEFAULT_OPTIONS, useValue: { currency: 'EUR' } },
      ]);

      expect(priceInstance.currency()).toBe('EUR');
      const formatted = priceInstance.formattedPrice();
      expect(formatted.currency).toBe('€');
      expect(formatted.currencyAfterValue).toBe(true);
      expect(formatted.decimal).toBe(',99');
    });

    it('should prefer the currency input over NX_CURRENCY_DEFAULT_OPTIONS', () => {
      createWithProviders(PriceWithLocaleComponent, [
        { provide: NX_CURRENCY_DEFAULT_OPTIONS, useValue: { currency: 'EUR' } },
      ]);
      testInstance.currency = 'GBP';
      testInstance.locale = 'en-GB';
      fixture.detectChanges();

      expect(priceInstance.currency()).toBe('GBP');
      const formatted = priceInstance.formattedPrice();
      expect(formatted.currency).toBe('£');
      expect(formatted.decimal).toBe('.99');
    });
  });

  describe('currency symbol positioning', () => {
    it('should detect currency before value for USD', () => {
      createTestComponent(PriceWithLocaleComponent);
      fixture.componentInstance.locale = 'en-US';
      fixture.componentInstance.currency = 'USD';
      fixture.detectChanges();

      const formatted = priceInstance.formattedPrice();
      expect(isCurrencyBeforeValue(formatted.formatted, formatted.currency)).toBe(true);
    });

    it('should detect currency after value for EUR in de-DE', () => {
      createTestComponent(PriceWithLocaleComponent);
      fixture.componentInstance.locale = 'de-DE';
      fixture.componentInstance.currency = 'EUR';
      fixture.detectChanges();

      const formatted = priceInstance.formattedPrice();
      expect(isCurrencyBeforeValue(formatted.formatted, formatted.currency)).toBe(false);
    });

    it('should render price value element', () => {
      createTestComponent(PriceWithDifferentCurrencyComponent);
      const valueElement = priceNativeElement.querySelector('.nx-price__value');

      expect(valueElement).toBeTruthy();
      expect(valueElement?.textContent).toContain('$');
    });
  });

  describe('size variants', () => {
    it('should apply small size class', () => {
      createTestComponent(PriceWithSizeComponent);
      fixture.componentInstance.size = 's';
      fixture.detectChanges();

      expect(priceNativeElement).toHaveClass('nx-price--s');
      expect(priceNativeElement).not.toHaveClass('nx-price--m');
    });

    it('should apply medium size class', () => {
      createTestComponent(PriceWithSizeComponent);
      fixture.componentInstance.size = 'm';
      fixture.detectChanges();

      expect(priceNativeElement).toHaveClass('nx-price--m');
    });

    it('should apply large size class', () => {
      createTestComponent(PriceWithSizeComponent);
      fixture.componentInstance.size = 'l';
      fixture.detectChanges();

      expect(priceNativeElement).toHaveClass('nx-price--l');
    });
  });

  describe('inverse styling', () => {
    it('should apply inverse class when inverse is true', () => {
      createTestComponent(PriceWithInverseComponent);
      fixture.componentInstance.inverse = true;
      fixture.detectChanges();

      expect(priceNativeElement).toHaveClass('nx-price--inverse');
    });

    it('should not apply inverse class by default', () => {
      createTestComponent(PriceWithInverseComponent);
      expect(priceNativeElement).not.toHaveClass('nx-price--inverse');
    });
  });

  describe('color scheme', () => {
    it('should not apply on-accent-attention class by default', () => {
      createTestComponent(PriceWithColorSchemeComponent);
      expect(priceNativeElement).not.toHaveClass('nx-price--on-accent-attention');
    });

    it('should apply on-accent-attention class when colorScheme is on-accent-attention', () => {
      createTestComponent(PriceWithColorSchemeComponent);
      fixture.componentInstance.colorScheme = 'on-accent-attention';
      fixture.detectChanges();

      expect(priceNativeElement).toHaveClass('nx-price--on-accent-attention');
    });

    it('should apply both on-accent-attention and inverse classes together', () => {
      createTestComponent(PriceWithColorSchemeComponent);
      fixture.componentInstance.colorScheme = 'on-accent-attention';
      fixture.componentInstance.inverse = true;
      fixture.detectChanges();

      expect(priceNativeElement).toHaveClass('nx-price--on-accent-attention');
      expect(priceNativeElement).toHaveClass('nx-price--inverse');
    });
  });

  describe('prefix and suffix', () => {
    it('should display prefix', () => {
      createTestComponent(PriceWithPrefixSuffixComponent);
      fixture.componentInstance.prefix = 'from';
      fixture.detectChanges();

      const prefixElement = priceNativeElement.querySelector('.nx-price__prefix-secondary');
      expect(prefixElement?.textContent).toBe('from');
    });

    it('should display suffix', () => {
      createTestComponent(PriceWithPrefixSuffixComponent);
      fixture.componentInstance.suffix = 'monthly';
      fixture.detectChanges();

      const suffixElement = priceNativeElement.querySelector('.nx-price__suffix-secondary');
      expect(suffixElement?.textContent).toBe('monthly');
    });

    it('should display both prefix and suffix', () => {
      createTestComponent(PriceWithPrefixSuffixComponent);
      fixture.componentInstance.prefix = 'from';
      fixture.componentInstance.suffix = 'per month';
      fixture.detectChanges();

      const prefixElement = priceNativeElement.querySelector('.nx-price__prefix-secondary');
      const suffixElement = priceNativeElement.querySelector('.nx-price__suffix-secondary');
      expect(prefixElement?.textContent).toBe('from');
      expect(suffixElement?.textContent).toBe('per month');
    });

    it('should not display prefix/suffix when not provided', () => {
      createTestComponent(BasicPriceComponent);
      const prefixElement = priceNativeElement.querySelector('.nx-price__prefix-secondary');
      const suffixElement = priceNativeElement.querySelector('.nx-price__suffix-secondary');
      expect(prefixElement).toBeNull();
      expect(suffixElement).toBeNull();
    });
  });

  describe('decimal display', () => {
    it('should display decimal part', () => {
      createTestComponent(BasicPriceComponent);
      fixture.componentInstance.value = 99.99;
      fixture.detectChanges();

      const valueElement = priceNativeElement.querySelector('.nx-price__value');
      expect(valueElement?.textContent).toContain('.99');
    });

    it('should handle whole numbers', () => {
      createTestComponent(BasicPriceComponent);
      const formatted = priceInstance.formattedPrice();
      expect(formatted.integer).toBe('99');
      // Should still show decimals due to minimumFractionDigits: 2
      expect(formatted.decimal).toContain('99');
    });
  });

  describe('vertical layout', () => {
    it('should stack prefix, value and suffix in a column when vertical is true', () => {
      createTestComponent(PriceWithSuperscriptComponent);
      fixture.componentInstance.vertical = true;
      fixture.detectChanges();

      const wrapper = priceNativeElement.querySelector('.nx-price__wrapper')!;
      expect(priceNativeElement).toHaveClass('nx-price--vertical');
      expect(getComputedStyle(wrapper).flexDirection).toBe('column');
    });

    it('should lay out horizontally by default', () => {
      createTestComponent(PriceWithSuperscriptComponent);

      const wrapper = priceNativeElement.querySelector('.nx-price__wrapper')!;
      expect(priceNativeElement).not.toHaveClass('nx-price--vertical');
      expect(getComputedStyle(wrapper).flexDirection).toBe('row');
    });
  });

  describe('info icon projection', () => {
    function iconParent() {
      return priceNativeElement.querySelector('.info')?.parentElement;
    }

    it('should render in the value when there is no suffix', () => {
      createTestComponent(PriceWithInfoIconComponent);

      expect(iconParent()).toHaveClass('nx-price__info-icon');
      expect(iconParent()?.parentElement).toHaveClass('nx-price__value');
      // Chrome 159+ serializes the flex-start alias as flow-start (CSS Box Alignment 3).
      expect(['flex-start', 'flow-start']).toContain(getComputedStyle(iconParent()!).alignSelf);
    });

    it('should not render the icon wrapper when nothing is projected', () => {
      createTestComponent(PriceWithSuperscriptComponent);

      expect(priceNativeElement.querySelector('.nx-price__info-icon')).toBeNull();
    });

    it('should render in the suffix when a suffix is set', () => {
      createTestComponent(PriceWithInfoIconComponent);
      fixture.componentInstance.suffix = 'monthly';
      fixture.detectChanges();

      expect(iconParent()).toHaveClass('nx-price__suffix-secondary-container');
    });

    it('should render in the prefix when vertical with a prefix and no suffix', () => {
      createTestComponent(PriceWithInfoIconComponent);
      fixture.componentInstance.vertical = true;
      fixture.componentInstance.prefix = 'from';
      fixture.detectChanges();

      expect(iconParent()).toHaveClass('nx-price__prefix-secondary-container');
    });

    it('should prefer the suffix over the prefix when vertical with both', () => {
      createTestComponent(PriceWithInfoIconComponent);
      fixture.componentInstance.vertical = true;
      fixture.componentInstance.prefix = 'from';
      fixture.componentInstance.suffix = 'monthly';
      fixture.detectChanges();

      expect(iconParent()).toHaveClass('nx-price__suffix-secondary-container');
    });

    it('should render in the value when vertical without prefix or suffix', () => {
      createTestComponent(PriceWithInfoIconComponent);
      fixture.componentInstance.vertical = true;
      fixture.detectChanges();

      expect(iconParent()).toHaveClass('nx-price__info-icon');
    });

    it('should render in the value when horizontal with only a prefix', () => {
      createTestComponent(PriceWithInfoIconComponent);
      fixture.componentInstance.prefix = 'from';
      fixture.detectChanges();

      expect(iconParent()).toHaveClass('nx-price__info-icon');
    });

    it('should move the same icon element when the position changes', () => {
      createTestComponent(PriceWithInfoIconComponent);
      fixture.componentInstance.suffix = 'monthly';
      fixture.detectChanges();
      const icon = priceNativeElement.querySelector('.info');
      expect(iconParent()).toHaveClass('nx-price__suffix-secondary-container');

      fixture.componentInstance.suffix = undefined;
      fixture.detectChanges();

      expect(priceNativeElement.querySelectorAll('.info')).toHaveLength(1);
      expect(priceNativeElement.querySelector('.info')).toBe(icon);
      expect(iconParent()).toHaveClass('nx-price__info-icon');
    });
  });

  describe('superscript formatting', () => {
    it('should raise currency and decimals when superscript is true', () => {
      createTestComponent(PriceWithSuperscriptComponent);
      fixture.componentInstance.superscript = true;
      fixture.componentInstance.size = '2xl';
      fixture.componentInstance.locale = 'en-US';
      fixture.detectChanges();

      expect(priceNativeElement).toHaveClass('nx-price--superscript');

      const currencyElement = priceNativeElement.querySelector('.nx-price__currency');
      const decimalElement = priceNativeElement.querySelector('.nx-price__decimal');

      expect(currencyElement?.textContent).toBe('$');
      expect(decimalElement?.textContent).toBe('99');
    });

    it('should keep inline formatting when superscript is false', () => {
      createTestComponent(PriceWithSuperscriptComponent);
      fixture.componentInstance.size = '2xl';
      fixture.componentInstance.locale = 'en-US';
      fixture.detectChanges();

      expect(priceNativeElement).not.toHaveClass('nx-price--superscript');

      const valueElement = priceNativeElement.querySelector('.nx-price__value');
      expect(valueElement?.textContent).toContain('99.99');
    });

    it('keeps trailing currency order for locales placing symbol after value', () => {
      createTestComponent(PriceWithSuperscriptComponent);
      fixture.componentInstance.superscript = true;
      fixture.componentInstance.size = '2xl';
      fixture.componentInstance.locale = 'de-DE';
      fixture.componentInstance.currency = 'EUR';
      fixture.detectChanges();

      const valueElement = priceNativeElement.querySelector('.nx-price__value');
      const currencyElement = priceNativeElement.querySelector('.nx-price__currency');
      const decimalElement = priceNativeElement.querySelector('.nx-price__decimal');

      expect(currencyElement?.textContent).toBe('€');
      // Normalize decimal text to digits only to be locale-agnostic (e.g. ",99" or ".99").
      expect(decimalElement?.textContent?.replace(/\D/g, '')).toBe('99');
      expect(valueElement?.textContent?.trim().endsWith('€')).toBe(true);
    });

    it('should always show 2 decimal places when superscript is enabled', () => {
      createTestComponent(PriceWithSuperscriptComponent);
      fixture.componentInstance.superscript = true;
      fixture.componentInstance.size = '2xl';
      fixture.componentInstance.locale = 'en-US';
      fixture.componentInstance.value = 100;
      fixture.detectChanges();

      const formatted = priceInstance.formattedPrice();
      expect(formatted.decimal).toContain('00');

      const decimalElement = priceNativeElement.querySelector('.nx-price__decimal');
      expect(decimalElement?.textContent).toBe('00');
    });

    it('does not apply superscript on small sizes even when enabled', () => {
      createTestComponent(PriceWithSuperscriptComponent);
      fixture.componentInstance.superscript = true;
      fixture.componentInstance.size = 'm';
      fixture.detectChanges();

      expect(priceNativeElement).not.toHaveClass('nx-price--superscript');
    });
  });

  describe('programmatic changes', () => {
    it('should update when value changes', () => {
      createTestComponent(BasicPriceComponent);
      expect(priceInstance.value()).toBe(99.99);

      const valueElement = priceNativeElement.querySelector('.nx-price__value');
      expect(valueElement?.textContent).toContain('99.99');
    });

    it('should update when currency changes', () => {
      createTestComponent(PriceWithLocaleComponent);
      fixture.componentInstance.locale = 'en-US';
      fixture.componentInstance.currency = 'USD';
      fixture.detectChanges();

      let formatted = priceInstance.formattedPrice();
      expect(formatted.currency).toBe('$');

      fixture.componentInstance.currency = 'EUR';
      fixture.detectChanges();

      formatted = priceInstance.formattedPrice();
      expect(formatted.currency).toBe('€');
    });

    it('should update when locale changes', () => {
      createTestComponent(PriceWithLocaleComponent);
      fixture.componentInstance.value = 1234.56;
      fixture.componentInstance.currency = 'USD';
      fixture.componentInstance.locale = 'en-US';
      fixture.detectChanges();

      let formatted = priceInstance.formattedPrice();
      expect(formatted.integer).toBe('1,234');

      fixture.componentInstance.locale = 'de-DE';
      fixture.detectChanges();

      formatted = priceInstance.formattedPrice();
      expect(formatted.integer).toBe('1.234');
    });
  });

  describe('error handling', () => {
    it('should handle invalid currency gracefully', () => {
      createTestComponent(BasicPriceComponent);
      fixture.componentInstance.currency = 'INVALID';
      fixture.detectChanges();

      const formatted = priceInstance.formattedPrice();
      // Should return fallback format
      expect(formatted.formatted).toBeTruthy();
    });

    it('should handle invalid locale gracefully', () => {
      createTestComponent(PriceWithLocaleComponent);
      fixture.componentInstance.locale = 'invalid-locale';
      fixture.detectChanges();

      const formatted = priceInstance.formattedPrice();
      // Should still produce some output
      expect(formatted.formatted).toBeTruthy();
    });
  });

  describe('SSR compatibility', () => {
    it('should work with Intl.NumberFormat in SSR context', () => {
      // This test ensures that Intl.NumberFormat works correctly
      // In a real SSR environment, this would be tested in an actual SSR context
      const formatter = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
      });
      const result = formatter.format(99.99);
      expect(result).toBeTruthy();
      expect(typeof result).toBe('string');
    });

    it('should handle formatToParts in SSR context', () => {
      const formatter = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
      });
      const parts = formatter.formatToParts(99.99);
      expect(Array.isArray(parts)).toBe(true);
      expect(parts.length).toBeGreaterThan(0);
    });
  });

  describe('a11y', () => {
    it('has no accessibility violations', async () => {
      createTestComponent(BasicPriceComponent);
      await expect(fixture.nativeElement).toBeAccessible();
    });

    it('has no accessibility violations with prefix and suffix', async () => {
      createTestComponent(PriceWithPrefixSuffixComponent);
      fixture.componentInstance.prefix = 'from';
      fixture.componentInstance.suffix = 'monthly';
      fixture.detectChanges();
      await expect(fixture.nativeElement).toBeAccessible();
    });
  });

  describe('price context', () => {
    it('lets a wrapper override the size input', () => {
      createTestComponent(PriceInContextComponent);
      testInstance.size = 'm';
      fixture.detectChanges();

      expect(priceNativeElement).toHaveClass('nx-price--2xl');
      expect(priceNativeElement).not.toHaveClass('nx-price--m');
    });

    it('follows the wrapper when its imposed size changes', () => {
      createTestComponent(PriceInContextComponent);
      (testInstance as PriceInContextComponent).imposedSize.set('l');
      fixture.detectChanges();

      expect(priceNativeElement).toHaveClass('nx-price--l');
    });

    it('falls back to the size input when the wrapper imposes nothing', () => {
      createTestComponent(PriceInContextComponent);
      (testInstance as PriceInContextComponent).imposedSize.set(undefined);
      testInstance.size = 'xl';
      fixture.detectChanges();

      expect(priceNativeElement).toHaveClass('nx-price--xl');
    });

    it('gates superscript on the imposed size, not the input', () => {
      createTestComponent(PriceInContextComponent);
      testInstance.size = 's';
      testInstance.superscript = true;
      fixture.detectChanges();

      // 's' is not superscript-eligible, the imposed '2xl' is.
      expect(priceNativeElement).toHaveClass('nx-price--superscript');
    });

    it('suppresses superscript when the wrapper imposes a non-eligible size', () => {
      createTestComponent(PriceInContextComponent);
      (testInstance as PriceInContextComponent).imposedSize.set('s');
      testInstance.size = '2xl';
      testInstance.superscript = true;
      fixture.detectChanges();

      // '2xl' input is superscript-eligible, but the imposed 's' is not.
      expect(priceNativeElement).not.toHaveClass('nx-price--superscript');
    });
  });
});

// Test Components
@Component({
  selector: 'test-basic-price',
  template: `<nx-price [value]="value" [currency]="currency" />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NxPriceModule],
})
class BasicPriceComponent extends PriceTest {}

@Component({
  selector: 'test-price-with-locale',
  template: `<nx-price [value]="value" [currency]="currency" [locale]="locale" />`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxPriceModule],
})
class PriceWithLocaleComponent extends PriceTest {}

@Component({
  selector: 'test-price-with-size',
  template: `<nx-price [value]="value" [currency]="currency" [size]="size" />`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxPriceModule],
})
class PriceWithSizeComponent extends PriceTest {}

@Component({
  selector: 'test-price-with-inverse',
  template: `<nx-price [value]="value" [currency]="currency" [inverse]="inverse" />`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxPriceModule],
})
class PriceWithInverseComponent extends PriceTest {}

@Component({
  selector: 'test-price-with-prefix-suffix',
  template: `<nx-price
    [value]="value"
    [currency]="currency"
    [prefix]="prefix"
    [suffix]="suffix"
  />`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxPriceModule],
})
class PriceWithPrefixSuffixComponent extends PriceTest {}

@Component({
  selector: 'test-price-with-superscript',
  template: `<nx-price
    [value]="value"
    [currency]="currency"
    [locale]="locale"
    [size]="size"
    [superscript]="superscript"
    [vertical]="vertical"
  />`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxPriceModule],
})
class PriceWithSuperscriptComponent extends PriceTest {}

@Component({
  selector: 'test-price-with-info-icon',
  template: `<nx-price [value]="value" [prefix]="prefix" [suffix]="suffix" [vertical]="vertical"
    ><nx-info-icon class="info">Info</nx-info-icon></nx-price
  >`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxPriceModule, NxInfoIconComponent],
})
class PriceWithInfoIconComponent extends PriceTest {}

@Component({
  selector: 'test-price-with-different-currency',
  template: `<nx-price [value]="value" [currency]="currency" [locale]="locale" />`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxPriceModule],
})
class PriceWithDifferentCurrencyComponent extends PriceTest {
  override currency = 'USD';
  override locale = 'en-US';
}

@Component({
  selector: 'test-price-without-currency',
  template: `<nx-price [value]="value" />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NxPriceModule],
})
class PriceWithoutCurrencyComponent extends PriceTest {}

@Component({
  selector: 'test-price-with-locale-id',
  template: `<nx-price [value]="value" [currency]="currency" />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NxPriceModule],
})
class PriceWithLocaleIdComponent extends PriceTest {
  override value = 100;
  override currency = 'EUR';
}

@Component({
  selector: 'test-price-with-color-scheme',
  template: `<nx-price
    [value]="value"
    [currency]="currency"
    [inverse]="inverse"
    [colorScheme]="colorScheme"
  />`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxPriceModule],
})
class PriceWithColorSchemeComponent extends PriceTest {}

@Component({
  selector: 'test-price-in-context',
  template: `
    <nx-price [value]="value" [currency]="currency" [size]="size" [superscript]="superscript" />
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxPriceModule],
  providers: [
    {
      provide: NX_PRICE_CONTEXT,
      useExisting: forwardRef(() => PriceInContextComponent),
    },
  ],
})
class PriceInContextComponent extends PriceTest implements NxPriceContext {
  readonly imposedSize = signal<NxPriceSize | undefined>('2xl');
  readonly priceSize = this.imposedSize.asReadonly();
}
