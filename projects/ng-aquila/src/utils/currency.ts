import { InjectionToken } from '@angular/core';

/** App-wide defaults for components that format amounts of money, e.g. `nx-price`. */
export interface NxCurrencyDefaultOptions {
  /** The ISO 4217 currency code used when a component does not set one, e.g. 'EUR'. */
  currency: string;
}

/** Defaults to `{ currency: 'USD' }`. */
export const NX_CURRENCY_DEFAULT_OPTIONS = new InjectionToken<NxCurrencyDefaultOptions>(
  'NX_CURRENCY_DEFAULT_OPTIONS',
  { providedIn: 'root', factory: () => ({ currency: 'USD' }) },
);

/** A formatted amount split into the parts that are rendered separately, e.g. by `nx-price`. */
export interface NxCurrencyParts {
  /** The integer part including group separators, e.g. '1.234'. */
  integer: string;
  /** The decimal separator and the fraction digits, e.g. ',56'. Empty without fraction digits. */
  decimal: string;
  /** The currency symbol, e.g. '€'. */
  currency: string;
  /** The complete formatted amount, e.g. '1.234,56 €'. */
  formatted: string;
  /** Whether the locale places the currency after the amount. */
  currencyAfterValue: boolean;
}

/**
 * Formats an amount with `Intl.NumberFormat` and splits it into the parts that are rendered separately.
 */
export function _formatCurrencyParts(
  value: number,
  locale: string,
  currency: string,
  options: Pick<Intl.NumberFormatOptions, 'minimumFractionDigits' | 'maximumFractionDigits'> = {},
): NxCurrencyParts {
  const formatter = new Intl.NumberFormat(locale, { ...options, style: 'currency', currency });
  const parts = formatter.formatToParts(value);

  let integer = '';
  let decimal = '';
  let currencySymbol = '';

  for (const part of parts) {
    switch (part.type) {
      case 'integer':
      case 'group':
        integer += part.value;
        break;
      case 'decimal':
      case 'fraction':
        decimal += part.value;
        break;
      case 'currency':
        currencySymbol = part.value;
        break;
    }
  }

  const currencyIndex = parts.findIndex((part) => part.type === 'currency');
  const firstNumberIndex = parts.findIndex(
    (part) => part.type === 'integer' || part.type === 'fraction',
  );

  return {
    integer: integer.trim(),
    decimal,
    currency: currencySymbol,
    formatted: formatter.format(value),
    currencyAfterValue:
      currencyIndex > firstNumberIndex && currencyIndex !== -1 && firstNumberIndex !== -1,
  };
}
