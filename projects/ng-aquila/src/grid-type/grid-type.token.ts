import {
  inject,
  InjectionToken,
  isSignal,
  Provider,
  Signal,
  signal,
  WritableSignal,
} from '@angular/core';

/** Grid layout of the application: `'functional'` uses the denser spacing for task-oriented interfaces. */
export type NxGridType = 'default' | 'functional';

/**
 * Injection token that provides the grid type of the application.
 * Provide it at application level, e.g. in `bootstrapApplication()` or the root module.
 * When not provided, the deprecated `LAYOUT_DEFAULT_OPTIONS` applies, otherwise `'default'`.
 */
export const NX_GRID_TYPE = new InjectionToken<Signal<NxGridType>>('NX_GRID_TYPE', {
  providedIn: 'root',
  // Keeps apps working that still set the deprecated LAYOUT_DEFAULT_OPTIONS themselves.
  factory: () =>
    inject(LAYOUT_DEFAULT_OPTIONS, { optional: true })?.appearance ?? signal('default'),
});

/**
 * Provides the grid type of the application. Use it at application level.
 * Pass a signal to switch the grid type at runtime.
 */
export function provideGridType(gridType: NxGridType | Signal<NxGridType>): Provider {
  return {
    provide: NX_GRID_TYPE,
    useValue: isSignal(gridType) ? gridType : signal(gridType),
  };
}

/**
 * @deprecated Use `provideGridType()` instead.
 * @deletion-target 23.0.0
 */
export interface LayoutDefaultOptions {
  appearance: WritableSignal<'default' | 'functional'>;
}

/**
 * @deprecated Use `provideGridType()` instead.
 * @deletion-target 23.0.0
 */
export const LAYOUT_DEFAULT_OPTIONS: InjectionToken<LayoutDefaultOptions> =
  new InjectionToken<LayoutDefaultOptions>('DEFAULT_LAYOUT_OPTIONS');
