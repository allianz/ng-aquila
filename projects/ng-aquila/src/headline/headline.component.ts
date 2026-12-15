import { injectSurface } from '@allianz/ng-aquila/surface';
import { nxOptionalBooleanAttribute } from '@allianz/ng-aquila/utils';
import { BooleanInput, coerceBooleanProperty } from '@angular/cdk/coercion';
import { ChangeDetectionStrategy, Component, computed, inject, Input, input } from '@angular/core';

import { NX_HEADLINE_CONTEXT } from './headline-context';

/** Types of headlines */
export type HeadlineType =
  | 'page'
  | 'page-bold-caps'
  | 'section'
  | 'subsection-large'
  | 'subsection-medium'
  | 'subsection-small'
  | 'subsection-xsmall';
export type NxHeadlineType = 'primary' | 'secondary';
/** The headline sizes */
export type NxHeadlineSize =
  's' | 'm' | 'l' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl' | undefined;
/** Color scheme of a headline. Only relevant for the A1 Design. */
export type NxHeadlineColorScheme = 'default' | 'on-accent-attention';
const DEFAULT_TYPE = 'section';
const DEFAULT_COLOR_SCHEME: NxHeadlineColorScheme = 'default';

@Component({
  selector: '[nxHeadline]',
  template: `<ng-content></ng-content>`,
  styleUrls: ['headline.component.scss'],
  host: {
    '[class.nx-heading--page]': 'legacytype === "page"',
    '[class.nx-heading--page-bold-caps]': 'legacytype === "page-bold-caps"',
    '[class.nx-heading--section]': 'legacytype === "section"',
    '[class.nx-heading--subsection-large]': 'legacytype === "subsection-large"',
    '[class.nx-heading--subsection-medium]': 'legacytype === "subsection-medium"',
    '[class.nx-heading--subsection-small]': 'legacytype === "subsection-small"',
    '[class.nx-heading--subsection-xsmall]': 'legacytype === "subsection-xsmall"',
    '[class.nx-heading--new-api]': '_size() !== undefined',
    '[class.nx-heading--s]': '_size() === "s"',
    '[class.nx-heading--m]': '_size() === "m"',
    '[class.nx-heading--l]': '_size() === "l"',
    '[class.nx-heading--xl]': '_size() === "xl"',
    '[class.nx-heading--2xl]': '_size() === "2xl"',
    '[class.nx-heading--3xl]': '_size() === "3xl"',
    '[class.nx-heading--4xl]': '_size() === "4xl"',
    '[class.nx-heading--5xl]': '_size() === "5xl"',
    '[class.nx-heading--6xl]': '_size() === "6xl"',
    '[class.nx-heading--negative]': 'negative', // To be removed in favor of nx-heading--inverse in the future
    '[class.nx-heading--inverse]': 'inverse()',
    '[class.nx-heading--primary]': 'type() === "primary"',
    '[class.nx-heading--secondary]': 'type() === "secondary"',
    '[class.nx-heading--on-accent-attention]': 'colorScheme() === "on-accent-attention"',
  },
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
})
export class NxHeadlineComponent {
  private readonly _context = inject(NX_HEADLINE_CONTEXT, { optional: true });

  /**
   * Changes the type of the headline which affects the visual appearance.
   *
   * You can combine a HeadlineType and 'inverse'.
   */
  @Input('nxHeadline') set classNames(value: string) {
    if (this._classNames === value) {
      return;
    }
    this._classNames = value;

    // TODO kick null safe-guards after setter value or any calling input values are properly coerced as string
    const typeRegex =
      /page-bold-caps|page|section|subsection-large|subsection-medium|subsection-small|subsection-xsmall/;
    const [type = null] = this._classNames?.match(typeRegex) || [DEFAULT_TYPE];
    this.legacytype = type as any;

    this._negative = !!this._classNames?.match(/negative/);
  }
  get classNames(): string {
    return this._classNames;
  }
  private _classNames = '';

  /**
   * The size of the headline. A wrapping component providing `NX_HEADLINE_CONTEXT` overrides this
   * input.
   */
  readonly size = input<NxHeadlineSize>();

  /** The size actually rendered: the wrapper's, if one imposes it, otherwise the `size` input. */
  protected readonly _size = computed(() => this._context?.headlineSize() ?? this.size());

  /**
   * @deprecated The `negative` input is deprecated and will be removed in favor of `inverse`.
   * @deletion-target 23.0.0
   */
  @Input() set negative(value: BooleanInput) {
    this._negative = coerceBooleanProperty(value);
  }
  get negative() {
    return this._negative;
  }
  private _negative = false;

  /**
   * Whether the headline should use inverse (light-on-dark) colors.
   * Replaces the deprecated `negative` input. When not set, it follows the
   * surface the headline is placed on (see `nxSurface`).
   */
  readonly inverseInput = input<boolean | undefined, unknown>(undefined, {
    transform: nxOptionalBooleanAttribute,
    alias: 'inverse',
  });

  private readonly _surface = injectSurface();

  /**
   * Resolved inverse: an explicit input wins, then the surface the component sits
   * on. The accent hue is ignored - the headline has no on-accent-attention
   * tokens yet, so it just goes inverse regardless of hue.
   */
  readonly inverse = computed(() => {
    const { surface } = this._surface();
    return this.inverseInput() ?? (surface === 'attention' || surface === 'accent-attention');
  });

  readonly type = input<NxHeadlineType>('primary');

  /** The color scheme of the headline. Only relevant for the A1 Design. */
  readonly colorScheme = input<NxHeadlineColorScheme>(DEFAULT_COLOR_SCHEME);

  /** @docs-private */
  legacytype: HeadlineType = DEFAULT_TYPE;
}
