import { parseAmount } from './currency-parser';

const LOCALES = [
  'de-DE',
  'de-CH',
  'en-US',
  'en-GB',
  'en-IN',
  'hi-IN',
  'fr-FR',
  'fr-CH',
  'es-ES',
  'it-IT',
  'nl-NL',
  'pl-PL',
  'pt-BR',
  'sv-SE',
  'ja-JP',
  'zh-CN',
  'ar-EG',
  'fa-IR',
];

const AMOUNTS = [0, 0.25, 1, 12.34, 999, 1000, 1234.56, 12345.67, 1234567.89, 9876543210.12];

describe('parseAmount', () => {
  for (const locale of LOCALES) {
    for (const decimals of [0, 2, 3]) {
      it(`reads back what the currency input shows in ${locale} with ${decimals} decimals`, () => {
        for (const amount of AMOUNTS) {
          const expected = Number(amount.toFixed(decimals));
          for (const useGrouping of [true, false]) {
            const text = new Intl.NumberFormat(locale, {
              minimumFractionDigits: decimals,
              maximumFractionDigits: decimals,
              useGrouping,
            }).format(amount);

            expect(parseAmount(text, locale, decimals), `'${text}'`).toBe(expected);
          }
        }
      });
    }
  }
});
