// url=<A1_FILE>?node-id=21713-38530
// source=projects/ng-aquila/src/price/price.component.ts
// component=NxPriceComponent
/// <reference types="@figma/code-connect/figma-types-no-require" />
import type { InstanceHandle } from 'figma';
import figma from 'figma';

const instance = figma.selectedInstance;

function findPart(root: InstanceHandle, name: string): InstanceHandle | undefined {
  return root
    .findLayers((node) => node.type === 'INSTANCE' && node.name === name, {
      traverseInstances: true,
    })
    .find((node): node is InstanceHandle => node.type === 'INSTANCE');
}
function escape(text: string) {
  return text.replace(/"/g, '&quot;');
}

const currencyCodes: { [symbol: string]: string } = {
  $: 'USD',
  '€': 'EUR',
  '£': 'GBP',
  '¥': 'JPY',
  CHF: 'CHF',
};

const size =
  instance.getEnum('Size', {
    S: 's',
    M: 'm',
    L: 'l',
    XL: 'xl',
    '2XL': '2xl',
    '3XL': '3xl',
    '4XL': '4xl',
    '5XL': '5xl',
    '6XL': '6xl',
  }) ?? 'm';
const vertical = instance.getEnum('Layout', { Horizontal: false, Vertical: true });
// Figma draws the primary affix parts only from 2XL, like `superscript` in code.
const primaryEligible = ['2xl', '3xl', '4xl', '5xl', '6xl'].includes(size);

const showPrefix = instance.getBoolean('Prefix Secondary');
const showSuffix = instance.getBoolean('Suffix Secondary');
const prefix = showPrefix ? instance.getString('Prefix Secondary Text').trim() : '';
const suffix = showSuffix ? instance.getString('Suffix Secondary Text').trim() : '';

const showPrefixPrimary = primaryEligible && instance.getBoolean('Prefix Primary');
const showSuffixPrimary = primaryEligible && instance.getBoolean('Suffix Primary');
const prefixPrimary = showPrefixPrimary ? findPart(instance, 'Prefix Primary') : undefined;
const suffixPrimary = showSuffixPrimary ? findPart(instance, 'Suffix Primary') : undefined;

// The affix part draws its texts by its own Layout variant (Top, Bottom or Both).
function affixTexts(part: InstanceHandle | undefined): string[] {
  if (!part) {
    return [];
  }
  const layout = part.getEnum('Layout', { Top: 'top', Bottom: 'bottom', Both: 'both' });
  return [
    ...(layout !== 'bottom' ? [part.getString('Top Text')] : []),
    ...(layout !== 'top' ? [part.getString('Bottom Text')] : []),
  ]
    .map((text) => text.trim())
    .filter(Boolean);
}
const isSymbol = (text: string) => !/^\d+$/.test(text);
const affixParts = [...affixTexts(prefixPrimary), ...affixTexts(suffixPrimary)];
const affixDecimals = affixParts.find((text) => !isSymbol(text));
const affixSymbol = affixParts.find(isSymbol);

// Figma has the formatted text ("$42.99", "1.234,56 €"); code formats a number by locale.
const priceText = instance.getString('Price Text').trim();
const numberText = priceText.replace(/[^\d,.]/g, '');
const decimalMatch = numberText.match(/[,.](\d{1,2})$/);
const integerDigits = (decimalMatch ? numberText.slice(0, decimalMatch.index) : numberText).replace(
  /[,.]/g,
  '',
);
const decimals = affixDecimals ?? decimalMatch?.[1];
const value =
  integerDigits || decimals ? `${integerDigits || '0'}${decimals ? `.${decimals}` : ''}` : '';
const priceSymbol = priceText.replace(/[\s\d,.]/g, '');
const symbol = affixSymbol ?? priceSymbol;
const currency = symbol ? currencyCodes[symbol] : undefined;
const currencyAfterValue = affixSymbol
  ? affixTexts(suffixPrimary).some(isSymbol)
  : /\d\s*[^\s\d,.]+$/.test(priceText);

const prefixInfo = vertical && showPrefix && instance.getBoolean('Prefix Secondary Info');
const suffixInfo = showSuffix && instance.getBoolean('Suffix Secondary Info');
const priceInfo = instance.getBoolean('Info Primary');
const hasInfo = prefixInfo || suffixInfo || priceInfo;
// Code places the single info icon itself, see `_infoIconPosition` in price.component.ts.
const codeInfoPosition = suffix ? 'suffix' : vertical && prefix ? 'prefix' : 'price';
const figmaInfoPositions = [
  ...(prefixInfo ? ['prefix'] : []),
  ...(priceInfo ? ['price'] : []),
  ...(suffixInfo ? ['suffix'] : []),
];

const notes = [
  ...[
    ['Prefix Primary', showPrefixPrimary, prefixPrimary],
    ['Suffix Primary', showSuffixPrimary, suffixPrimary],
  ]
    .filter(([, shown, part]) => shown && !part)
    .map(([name]) => `<!-- Could not find ${name} in Figma. This snippet may be incomplete. -->`),
  ...(symbol && !currency
    ? [`<!-- Set currency to the ISO 4217 code of "${escape(symbol)}". -->`]
    : []),
  ...(!symbol
    ? [
        '<!-- Figma shows no currency. Code always shows one, by default from NX_CURRENCY_DEFAULT_OPTIONS. -->',
      ]
    : []),
  ...(currencyAfterValue
    ? [
        '<!-- The currency position follows the locale, set locale (e.g. "de-DE") to show it after the value. -->',
      ]
    : []),
  ...(hasInfo && (figmaInfoPositions.length > 1 || figmaInfoPositions[0] !== codeInfoPosition)
    ? [`<!-- Code shows one info icon, next to the ${codeInfoPosition}. -->`]
    : []),
];
const notesBlock = notes.length ? `${notes.join('\n')}\n` : '';

const attributes = [
  value ? `[value]="${value}"` : 'value=""',
  ...(currency ? [`currency="${currency}"`] : []),
  ...(size !== 'm' ? [`size="${size}"`] : []),
  ...(prefix ? [`prefix="${escape(prefix)}"`] : []),
  ...(suffix ? [`suffix="${escape(suffix)}"`] : []),
  ...(showPrefixPrimary || showSuffixPrimary ? ['superscript'] : []),
  ...(vertical ? ['vertical'] : []),
];
const content = hasInfo
  ? `>\n  <nx-info-icon><!-- info text --></nx-info-icon>\n</nx-price>`
  : ' />';

export default {
  example: figma.html`${notesBlock}<nx-price ${attributes.join(' ')}${content}`,
  imports: [
    "import { NxPriceComponent } from '@allianz/ng-aquila/price';",
    ...(hasInfo ? ["import { NxInfoIconComponent } from '@allianz/ng-aquila/info-icon';"] : []),
  ],
  id: 'nx-price',
  metadata: { nestable: true },
};
