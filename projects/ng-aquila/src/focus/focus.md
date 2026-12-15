---
title: Focus
category: general
noApi: true
a1Full: true
---

By default, components only show their focus ring when they are focused with the keyboard. A mouse click or a tap focuses them as well, but without a visible ring.

Some applications want the focus ring to be visible no matter how an element was focused, for example to make the current position obvious in data-heavy forms. This can be configured once for the whole application.

### Always show the focus ring

Add `provideNxFocusOptions()` to the providers of your application:

```ts
import { provideNxFocusOptions } from '@allianz/ng-aquila/config/focus';

bootstrapApplication(AppComponent, {
  providers: [provideNxFocusOptions({ alwaysVisible: true })],
});
```

With `alwaysVisible: true` the focus ring is shown for every focus origin:

| Focus origin | Default | `alwaysVisible: true` |
| ------------ | ------- | --------------------- |
| Keyboard     | ✓       | ✓                     |
| Mouse        | –       | ✓                     |
| Touch        | –       | ✓                     |
| Programmatic | –       | ✓                     |

Programmatic focus includes focus that components move themselves, for example the first element inside a modal or a context menu when it opens.

### Toggle it at runtime

`alwaysVisible` also accepts a `Signal<boolean>`. Use it when the setting should follow a user preference:

```ts
import { provideNxFocusOptions } from '@allianz/ng-aquila/config/focus';
import { signal } from '@angular/core';

export const showFocusAlways = signal(localStorage.getItem('show-focus') === 'true');

bootstrapApplication(AppComponent, {
  providers: [provideNxFocusOptions({ alwaysVisible: showFocusAlways })],
});
```

Components update as soon as the signal changes. To try it on every page of this documentation, open the theme switcher in the header and select **Always show focus**.

### Example

The example scopes the setting to itself, so you can switch it on and off and click the components with the mouse.

<!-- example(focus-always-visible) -->

### What it does not change

The setting only changes how focus is displayed. Behaviour that depends on how an element was focused stays as it is: a tooltip or a popover with a hover trigger still only opens on keyboard focus, not when its trigger is clicked.

The setting covers the components of this library. Your own components keep their own focus styles.
