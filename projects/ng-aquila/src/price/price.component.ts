import { NxInfoIconComponent } from '@allianz/ng-aquila/info-icon';
import { injectSurface } from '@allianz/ng-aquila/surface';
import {
  _formatCurrencyParts,
  NX_CURRENCY_DEFAULT_OPTIONS,
  NxCurrencyParts,
  nxOptionalBooleanAttribute,
} from '@allianz/ng-aquila/utils';
import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  inject,
  input,
  LOCALE_ID,
} from '@angular/core';

import { NX_PRICE_CONTEXT } from './price-context';

/** size of the text price */
export type NxPriceSize = 's' | 'm' | 'l' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl';

/** Color scheme of a price. Only relevant for the A1 Design. */
export type NxPriceColorScheme = 'default' | 'on-accent-attention';

const DEFAULT_COLOR_SCHEME: NxPriceColorScheme = 'default';

@Component({
  selector: 'nx-price',
  templateUrl: './price.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./price.component.scss'],
  host: {
    '[class]': '"nx-price--" + _size()',
    '[class.nx-price--inverse]': 'inverse()',
    '[class.nx-price--vertical]': 'vertical()',
    '[class.nx-price--superscript]': '_effectiveSuperscript()',
    '[class.nx-price--on-accent-attention]': 'colorScheme() === "on-accent-attention"',
  },
  imports: [NgTemplateOutlet],
  standalone: true,
})
export class NxPriceComponent {
  private readonly _defaultLocale = inject(LOCALE_ID);
  private readonly _defaultCurrency = inject(NX_CURRENCY_DEFAULT_OPTIONS).currency;
  private readonly _context = inject(NX_PRICE_CONTEXT, { optional: true });
  private readonly superscriptEligibleSizes: NxPriceSize[] = ['2xl', '3xl', '4xl', '5xl', '6xl'];

  /** The numeric price value to display. */
  readonly value = input<number>(0);

  /**
   * The ISO 4217 currency code (e.g., 'USD', 'EUR'). If not provided, uses the currency of
   * `NX_CURRENCY_DEFAULT_OPTIONS`, which is 'USD' by default.
   */
  readonly currencyInput = input<string | undefined>(undefined, { alias: 'currency' });

  /** Resolved currency: the `currency` input, otherwise the default currency. */
  readonly currency = computed(() => this.currencyInput() || this._defaultCurrency);

  /** The locale to use for formatting (e.g., 'en-US', 'de-DE'). If not provided, uses the application's LOCALE_ID. */
  readonly locale = input<string>();

  /**
   * The size of the price display. Default is 'm' (medium).
   *
   * A wrapping component providing `NX_PRICE_CONTEXT` (e.g. a comparison table header cell) owns the
   * size and overrides this input, so that its prices stay consistent.
   */
  readonly size = input<NxPriceSize>('m');

  /** The size actually rendered: the wrapper's, if one imposes it, otherwise the `size` input. */
  protected readonly _size = computed(() => this._context?.priceSize() ?? this.size());

  /**
   * Whether to apply inverse styling, suitable for dark backgrounds. When not set,
   * it follows the surface the price is placed on (see `nxSurface`).
   */
  readonly inverseInput = input<boolean | undefined, unknown>(undefined, {
    transform: nxOptionalBooleanAttribute,
    alias: 'inverse',
  });

  /** Whether to stack the prefix, price and suffix vertically. */
  readonly vertical = input(false, { transform: booleanAttribute });

  private readonly _surface = injectSurface();

  /**
   * Resolved inverse: an explicit input wins, then the surface the component sits on. An
   * `accent-attention` surface goes through `colorScheme` instead - the inverse tokens name A1's
   * pale accent fill, which no surface paints, so inverting there picks dark text on a dark fill.
   */
  readonly inverse = computed(() => this.inverseInput() ?? this._surface().surface === 'attention');

  /**
   * The color scheme of the price. Only relevant for the A1 Design. When not set,
   * it follows the surface the price is placed on (see `nxSurface`).
   */
  readonly colorSchemeInput = input<NxPriceColorScheme | undefined>(undefined, {
    alias: 'colorScheme',
  });

  /** Resolved color scheme: an explicit input wins, then the surface the component sits on. */
  readonly colorScheme = computed<NxPriceColorScheme>(
    () =>
      this.colorSchemeInput() ??
      (this._surface().surface === 'accent-attention'
        ? 'on-accent-attention'
        : DEFAULT_COLOR_SCHEME),
  );

  /** Whether to render the currency symbol and decimals as superscript. */
  readonly superscript = input(false, { transform: booleanAttribute });

  protected readonly _effectiveSuperscript = computed(
    () => this.superscript() && this.superscriptEligibleSizes.includes(this._size()),
  );

  /** Optional prefix text displayed before the price (e.g., 'from'). */
  readonly prefix = input<string>();

  /** Optional suffix text displayed after the price (e.g., 'monthly'). */
  readonly suffix = input<string>();

  private readonly _infoIcon = contentChild(NxInfoIconComponent);

  protected readonly _infoIconPosition = computed<'prefix' | 'price' | 'suffix' | null>(() => {
    if (!this._infoIcon()) {
      return null;
    }
    if (this.suffix()) {
      return 'suffix';
    }
    return this.vertical() && this.prefix() ? 'prefix' : 'price';
  });

  readonly formattedPrice = computed<NxCurrencyParts>(() => {
    const value = this.value();
    const currency = this.currency();
    const locale = this.locale() || this._defaultLocale;

    try {
      return _formatCurrencyParts(value, locale, currency, {
        minimumFractionDigits: this._effectiveSuperscript() ? 2 : 0,
        maximumFractionDigits: 2,
      });
    } catch (error) {
      console.error('Error formatting price:', error);
      return {
        integer: String(value),
        decimal: '',
        currency,
        formatted: `${currency} ${value}`,
        currencyAfterValue: false,
      };
    }
  });
}
