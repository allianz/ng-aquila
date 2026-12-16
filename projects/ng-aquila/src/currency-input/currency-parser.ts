import { Decimal } from 'decimal.js';

/** Error key for text the currency input cannot read. Signal forms use it as `kind`. */
export const NX_CURRENCY_INPUT_PARSE_ERROR = 'nxCurrencyInputParse';

interface LocaleSymbols {
  group: string;
  decimal: string;
  digits: string[];
  middleGroupSize: number;
}

const localeSymbols = new Map<string, LocaleSymbols>();

function getLocaleSymbols(locale: string): LocaleSymbols {
  let symbols = localeSymbols.get(locale);
  if (!symbols) {
    symbols = readLocaleSymbols(locale);
    localeSymbols.set(locale, symbols);
  }
  return symbols;
}

function readLocaleSymbols(locale: string): LocaleSymbols {
  const parts = new Intl.NumberFormat(locale).formatToParts(11111.1);
  const digitFormatter = new Intl.NumberFormat(locale, { useGrouping: false });
  const integerGroups = new Intl.NumberFormat(locale)
    .formatToParts(1234567)
    .filter((part) => part.type === 'integer');
  return {
    middleGroupSize: integerGroups.length > 2 ? integerGroups[1].value.length : 3,
    group: parts.find((part) => part.type === 'group')?.value ?? '',
    decimal: parts.find((part) => part.type === 'decimal')?.value ?? '.',
    digits: Array.from({ length: 10 }, (_, digit) => digitFormatter.format(digit)),
  };
}

// Whitespace, apostrophes and a locale group separator other than `.` or `,` all become this.
const GROUP_MARKER = ' ';

/** Reads typed text as an amount: `null` for empty text, `undefined` for text that is not an amount. */
export function parseAmount(
  text: string,
  locale: string,
  decimals: number,
): number | null | undefined {
  const symbols = getLocaleSymbols(locale);

  let normalized = text.trim();
  symbols.digits.forEach((digit, latin) => {
    normalized = normalized.replaceAll(digit, String(latin));
  });
  if (symbols.group && !'.,'.includes(symbols.group)) {
    normalized = normalized.replaceAll(symbols.group, GROUP_MARKER);
  }
  if (!'.,'.includes(symbols.decimal)) {
    normalized = normalized.replaceAll(symbols.decimal, '.');
  }
  normalized = normalized.replace(/[\s'’]/g, GROUP_MARKER);
  normalized = normalized.replace(/^0+(?=\d)/, '');

  if (normalized === '') {
    return null;
  }
  if (!/^[\d ,.]+$/.test(normalized) || !/\d/.test(normalized)) {
    return undefined;
  }

  const decimalIndex = findDecimalSeparator(normalized, symbols.group);
  const integerPart = decimalIndex === -1 ? normalized : normalized.slice(0, decimalIndex);
  const fractionPart = decimalIndex === -1 ? '' : normalized.slice(decimalIndex + 1);

  if (
    /\D/.test(fractionPart) ||
    !isValidGrouping(integerPart, normalized[decimalIndex], symbols.middleGroupSize)
  ) {
    return undefined;
  }

  const amount = new Decimal(
    `${integerPart.replace(/\D/g, '') || '0'}.${fractionPart || '0'}`,
  ).toDecimalPlaces(decimals, Decimal.ROUND_HALF_UP);
  return amount.greaterThan(Number.MAX_SAFE_INTEGER) ? undefined : amount.toNumber();
}

function findDecimalSeparator(text: string, localeGroup: string): number {
  const lastDot = text.lastIndexOf('.');
  const lastComma = text.lastIndexOf(',');

  if (lastDot !== -1 && lastComma !== -1) {
    return Math.max(lastDot, lastComma);
  }

  const index = Math.max(lastDot, lastComma);
  if (index === -1) {
    return -1;
  }

  const separator = text[index];
  if (text.indexOf(separator) !== index) {
    return -1;
  }
  const hasLeadingDigit = /[1-9]/.test(text.slice(0, index));
  const isLocaleGroup =
    hasLeadingDigit && separator === localeGroup && text.length - index - 1 === 3;
  return isLocaleGroup ? -1 : index;
}

// Middle groups have the locale's size (2 for Indian grouping like 12,34,567) or 3 everywhere.
function isValidGrouping(
  integerPart: string,
  decimalSeparator: string | undefined,
  middleGroupSize: number,
): boolean {
  const separators = new Set(integerPart.replace(/\d/g, ''));
  if (separators.size === 0) {
    return true;
  }
  if (separators.size > 1 || separators.has(decimalSeparator ?? '')) {
    return false;
  }

  const groups = integerPart.split(/\D/);
  const last = groups.length - 1;
  if (groups[0].startsWith('0')) {
    return false;
  }
  const middle = groups.slice(1, last);
  return (
    groups[0].length >= 1 &&
    groups[0].length <= 3 &&
    groups[last].length === 3 &&
    (middle.every((group) => group.length === middleGroupSize) ||
      middle.every((group) => group.length === 3))
  );
}
