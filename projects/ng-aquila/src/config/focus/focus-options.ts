import {
  Directive,
  EnvironmentProviders,
  inject,
  InjectionToken,
  isSignal,
  makeEnvironmentProviders,
  Signal,
  signal,
} from '@angular/core';

export interface NxFocusOptions {
  /** Show the focus ring for every focus origin (mouse, touch, programmatic), not only for keyboard. */
  alwaysVisible: Signal<boolean>;
}

export const NX_FOCUS_OPTIONS = new InjectionToken<NxFocusOptions>('NX_FOCUS_OPTIONS');

/**
 * Configures focus highlighting app-wide.
 *
 * Pass a signal to toggle it at runtime, e.g. from a user accessibility setting.
 */
export function provideNxFocusOptions(options: {
  alwaysVisible: boolean | Signal<boolean>;
}): EnvironmentProviders {
  const alwaysVisible = isSignal(options.alwaysVisible)
    ? options.alwaysVisible
    : signal(options.alwaysVisible).asReadonly();

  return makeEnvironmentProviders([
    { provide: NX_FOCUS_OPTIONS, useValue: { alwaysVisible } satisfies NxFocusOptions },
  ]);
}

const NEVER = signal(false).asReadonly();

/**
 * Sets `nx-focus-always-visible` on the host while `NX_FOCUS_OPTIONS` asks for a focus ring on every
 * focus origin. The host's styles pair each `.cdk-keyboard-focused` rule with a
 * `:host(.nx-focus-always-visible) … .cdk-focused` one; form controls monitor their host with
 * `checkChildren` and give their label `tabindex="-1"`, so pressing the label keeps focus inside.
 * @docs-private
 */
@Directive({
  host: { '[class.nx-focus-always-visible]': '_alwaysVisible()' },
})
export class NxFocusAlwaysVisible {
  protected readonly _alwaysVisible =
    inject(NX_FOCUS_OPTIONS, { optional: true })?.alwaysVisible ?? NEVER;
}
