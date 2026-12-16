---
title: Price
description: Formatted price display with locale-aware currency formatting
category: components
a1Full: true
group: Data Display
---

### Overview

The Price component displays formatted prices with proper localization and currency formatting. It automatically handles different currency symbols, decimal separators, and thousand separators based on the provided locale using the `Intl.NumberFormat` API.

<!-- example(price-basic) -->

### Localization

The component automatically formats prices according to the specified locale and currency. Without a `locale` input it uses the application's `LOCALE_ID`. Without a `currency` input it uses the currency of `NX_CURRENCY_DEFAULT_OPTIONS`, which is `USD` by default.

Provide `NX_CURRENCY_DEFAULT_OPTIONS` from `@allianz/ng-aquila/utils` to set the currency for the whole application:

```ts
providers: [{ provide: NX_CURRENCY_DEFAULT_OPTIONS, useValue: { currency: 'EUR' } }];
```

To read the default currency in your own code, use `inject(NX_CURRENCY_DEFAULT_OPTIONS).currency`. The options are shared with the [currency input](./documentation/currency-input/overview).

**Examples:**

- `en-US` with `USD`: $99.99
- `de-DE` with `EUR`: 99,99€
- `en-GB` with `GBP`: £99.99

**Currency Codes:** Use standard ISO 4217 currency codes (USD, EUR, GBP, JPY, etc.).

**Locale Strings:** Use standard locale identifiers (en-US, de-DE, fr-FR, etc.). The locale affects:

- Decimal separator (`.` vs `,`)
- Thousand separator (`,` vs `.`)
- Currency symbol position (before or after the value)

<!-- example(price-locale) -->

### Sizes

The price component supports 9 size variants: default is `m` (Medium).
<!-- example(price-sizes) -->

### Prefix and Suffix

Add contextual text before or after the price using `prefix` and `suffix` inputs.

<!-- example(price-prefix-suffix) -->

### Superscript formatting

Use `superscript` to elevate and reduce the currency symbol and decimal portion for a compact, emphasized price layout. Supported only for sizes `2xl` and larger.

<!-- example(price-superscript) -->

### Vertical layout

Use `vertical` to stack the prefix, price and suffix.

<!-- example(price-vertical) -->

### Info icon

Project an `nx-info-icon` to show an info icon next to the price. It is placed after the suffix if there is one. In `vertical` mode with a prefix but no suffix it is placed after the prefix. Otherwise it follows the price.

<!-- example(price-info-icon) -->

### Inverse

Use the `inverse` input to apply inverse styling, suitable for dark backgrounds.

<!-- example(price-inverse) -->

### Color scheme

The price supports the `colorScheme` input, which takes `default` or `on-accent-attention` for use on an accent-colored surface. When not set, it follows the surface the price is placed on (see `nxSurface`).

<!-- example(price-accent-attention) -->

### Imposing size from a wrapper

A wrapping component (e.g. a card grid or a comparison table header) can provide `NX_PRICE_CONTEXT` to own the size of every `nx-price` rendered beneath it, overriding the consumer's `size` input. This keeps prices visually consistent across all usages of that wrapper, even if each usage sets a different `size`.

<!-- example(price-context) -->
