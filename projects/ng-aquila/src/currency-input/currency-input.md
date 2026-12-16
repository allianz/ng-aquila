---
title: Currency Input
description: Input for amounts of money with locale-aware formatting
category: components
a1Full: true
group: Forms & Inputs
---

### Overview

The currency input is used inside an `nx-formfield` for amounts of money. The model is a `number`, or `null` while the input is empty. The component works with signal forms, reactive forms and template-driven forms. Without a form, bind the amount with `[(value)]`.

The amount is formatted when the input loses focus, e.g. `1234,5` becomes `1.234,50` in `de-DE`. While the input has focus, it shows the amount without group separators. It does not format while typing.

The formfield works as usual: label, hints, notes, errors and  prefix or suffix .

<!-- example(currency-input-basic) -->

### Validation

Use the validators of your form, e.g. `required`, `min` and `max`.

If the text cannot be read as an amount, the model becomes `null`, the text stays as it was typed and the field gets the error `nxCurrencyInputParse` (exported as `NX_CURRENCY_INPUT_PARSE_ERROR`). In signal forms this is the `kind` of the error. In reactive and template-driven forms it is the error key, e.g. `control.hasError(NX_CURRENCY_INPUT_PARSE_ERROR)`. The component does not render an error text: write it yourself in an `nx-error`, as in the example above.

To clear the field, use `reset()` of the field or the form, e.g. `amountForm.amount().reset()` in signal forms or `control.reset()` in reactive forms. In signal forms, setting the model to `null` does not clear text that could not be read, because the model is already `null` then.

Both `.` and `,` are accepted as decimal separator. When the text contains both, the last one is the decimal separator, e.g. `1.234,56` and `1,234.56` are both 1234.56. A single separator is a group separator only if it is the group separator of the locale and is followed by exactly three digits. So `1.234` is 1234 in `de-DE`, but 1.234 in `en-US`, which rounds to 1.23 with 2 decimals. Leading zeros are ignored, and a separator right after a single `0` is always the decimal separator. So `0.500` is 0.5 and `01.500` is 1500 in `de-DE`.

Spaces and apostrophes count as group separators, e.g. `1 234,56` or `1'234.56`. Group separators must match a real grouping: groups of 3 digits, or the grouping of the locale, e.g. `12,34,567` in `hi-IN`. So `12 34` and `1,234,56,789` give a parse error.

Negative amounts and amounts above `Number.MAX_SAFE_INTEGER` are not supported and give a parse error.

### Locale and currency

The currency symbol comes from the `Intl.NumberFormat` API, e.g. `€` for EUR or `CA$` for CAD in `en-US`. The locale decides whether it is shown before or after the amount. The symbol is hidden from screen readers. Instead, the input is described by the name of the currency, e.g. "Euro".

<!-- example(currency-input-locale) -->

### Decimals

By default the input uses the number of decimals of the currency, e.g. 2 for EUR and 0 for JPY. Use `decimals` to change it. The amount is rounded half up, e.g. `1,999` becomes `2,00`.

<!-- example(currency-input-decimals) -->

### Default currency and runtime locale

Without a `currency` input, the component uses the currency of `NX_CURRENCY_DEFAULT_OPTIONS` from `@allianz/ng-aquila/utils`, which is `USD` by default. The options are shared with [nx-price](./documentation/price/overview).

Without a `locale` input, the component uses the application's `LOCALE_ID`. `LOCALE_ID` cannot change at runtime. To switch the locale without a reload, e.g. for forms that are available in more than one language, bind the `locale` input to the active language of your app.

The locale and the currency are independent. The currency decides which symbol is shown. The locale decides the format, the position of the symbol and how the symbol is written, e.g. `£GB` in fr-FR. In the example below, the app provides EUR as the default currency.

<!-- example(currency-input-default-options) -->

### Accessibility

- The input has `inputmode="decimal"`, so mobile devices show a keyboard for numbers.
- The visible currency symbol has `aria-hidden="true"`. The input is described by the name of the currency via `aria-describedby`.
- The input is a `type="text"` input, so the scroll wheel never changes the amount.
