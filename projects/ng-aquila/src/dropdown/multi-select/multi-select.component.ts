import { NxBadgeComponent } from '@allianz/ng-aquila/badge';
import { ALLIANZ_ONE, AllianzOneOptions } from '@allianz/ng-aquila/config/allianz-one/token';
import {
  AppearanceType,
  NxFormfieldComponent,
  NxFormfieldControl,
  NxFormfieldModule,
} from '@allianz/ng-aquila/formfield';
import { NxIconModule } from '@allianz/ng-aquila/icon';
import { NxInputModule } from '@allianz/ng-aquila/input';
import { NxAbstractControl } from '@allianz/ng-aquila/shared';
import { NX_SURFACE } from '@allianz/ng-aquila/surface';
import { NxTooltipModule } from '@allianz/ng-aquila/tooltip';
import { ErrorStateMatcher, IdGenerationService, parseCssTimeToMs } from '@allianz/ng-aquila/utils';
import {
  NxVirtualFor,
  NxVirtualGroupOutlet,
  NxVirtualViewportComponent,
} from '@allianz/ng-aquila/virtual-scroll';
import { ActiveDescendantKeyManager, FocusOrigin } from '@angular/cdk/a11y';
import { BooleanInput, coerceBooleanProperty } from '@angular/cdk/coercion';
import {
  CdkConnectedOverlay,
  CdkOverlayOrigin,
  ConnectionPositionPair,
  FlexibleConnectedPositionStrategy,
} from '@angular/cdk/overlay';
import {
  afterNextRender,
  AfterRenderRef,
  AfterViewInit,
  booleanAttribute,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  DoCheck,
  ElementRef,
  EnvironmentInjector,
  EventEmitter,
  inject,
  Injector,
  Input,
  input,
  isDevMode,
  OnDestroy,
  Optional,
  Output,
  Self,
  signal,
  ViewChild,
  viewChild,
  viewChildren,
  WritableSignal,
} from '@angular/core';
import {
  ControlValueAccessor,
  FormControl,
  FormGroupDirective,
  FormsModule,
  NgControl,
  NgForm,
} from '@angular/forms';
import { Observable, Subject } from 'rxjs';
import { filter, map, take, takeUntil } from 'rxjs/operators';

import { DROPDOWN_DEFAULT_OPTIONS, NxDropdownIntl } from '../dropdown';
import {
  getOverlayOffsetYForNonOutlineAppearance,
  getOverlayOffsetYForOutlineAppearance,
  getPositions,
} from '../dropdown-position';
import { NxMultiSelectAllComponent } from './multi-select-all.component';
import { NxMultiSelectOptionComponent } from './multi-select-option.component';

const OVERLAY_MIN_WIDTH = 260;

/** `groupLabel` is only passed when the multi select is `grouped`. */
export type NxMultiSelectFilterFn = (query: string, label: string, groupLabel?: string) => boolean;

const _defaultFilterFn: NxMultiSelectFilterFn = (query, label, groupLabel) => {
  const lowerCaseQuery = query.toLowerCase();
  return (
    label.toLowerCase().includes(lowerCaseQuery) ||
    !!groupLabel?.toLowerCase().includes(lowerCaseQuery)
  );
};

interface NxMultiSelectGroupView<S> {
  id: string;
  label: string;
  options: S[];
}

/** What is highlighted in the open panel: select all, the option with a value, or nothing. */
type NxMultiSelectHighlight<T> = 'selectAll' | { value: T } | null;

interface NxMultiSelectListItem<S> {
  option: S;
  /** Index in all options, before filtering and sorting. */
  sourceIndex: number;
}

type NxMultiSelectVirtualRow<S> =
  | {
      option: S;
      /** Index in `listItems`. */
      index: number;
      divider: boolean;
      /** Position and size of the set of options, counted per group if the option is in one. */
      posinset: number;
      setsize: number;
      optionGroup?: NxMultiSelectGroupView<S>;
      group?: undefined;
    }
  | { group: NxMultiSelectGroupView<S>; divider: boolean; option?: undefined; index?: undefined };

/**
 * Multi Select component.
 * @typeParam S Type of the items in the options array
 * @typeParam T Type of the ngModel value
 */
@Component({
  selector: 'nx-multi-select',
  templateUrl: './multi-select.component.html',
  styleUrls: ['./multi-select.component.scss'],
  providers: [
    { provide: NxFormfieldControl, useExisting: NxMultiSelectComponent },
    { provide: NxAbstractControl, useExisting: NxMultiSelectComponent },
    { provide: NX_SURFACE, useValue: undefined },
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.is-readonly]': 'readonly',
    '[class.is-open]': '_isOpen && !isClosing',
    '[attr.readonly]': 'readonly || null',
  },
  imports: [
    CdkOverlayOrigin,
    NxTooltipModule,
    NxIconModule,
    CdkConnectedOverlay,
    NxMultiSelectAllComponent,
    NxFormfieldModule,
    NxInputModule,
    FormsModule,
    NxMultiSelectOptionComponent,
    NxBadgeComponent,
    NxVirtualViewportComponent,
    NxVirtualFor,
    NxVirtualGroupOutlet,
  ],
})
export class NxMultiSelectComponent<S, T>
  implements
    ControlValueAccessor,
    NxFormfieldControl<T[]>,
    NxAbstractControl,
    DoCheck,
    OnDestroy,
    AfterViewInit
{
  get value(): T[] {
    return this._flatOptions()
      .filter((option) => this._isOptionSelected(option))
      .map((option) => this._selectValue(option));
  }

  get _isOutline() {
    return this._appearance === 'outline';
  }

  get _appearance(): AppearanceType {
    return this._formFieldComponent?.appearance as unknown as AppearanceType; // TODO this is not ideal
  }

  get _overlayLabel(): string | null | undefined {
    return this._formFieldComponent?.label();
  }

  /**
   * Whether the value is empty.
   */
  get empty(): boolean {
    return this.selectedItems.size === 0;
  }

  get focused(): boolean {
    return this._isOpen || this._inputFocused;
  }

  // @Input()
  // selectValue(value: string | () )

  @Input() set required(value: boolean) {
    this._required = value;
  }
  get required() {
    return this._required;
  }
  private _required = false;

  /** Whether the multi select is disabled. */
  @Input() set disabled(value: boolean) {
    this._disabled = value;
  }
  get disabled() {
    return this._disabled;
  }
  private _disabled = false;

  /** Whether the multi select should be read only. */
  @Input() set readonly(value: BooleanInput) {
    this._readonly = coerceBooleanProperty(value);
    this.stateChanges.next();
  }
  get readonly(): boolean {
    return this._readonly;
  }
  private _readonly = false;

  /** Sets the readonly state programmatically. */
  setReadonly(value: boolean): void {
    this.readonly = value;
    this._cdr.markForCheck();
  }

  /** The placeholder shown in the multi select field. */
  @Input() set placeholder(value: string) {
    this._placeholder = value;
    this.stateChanges.next();
  }
  get placeholder() {
    return this._placeholder;
  }
  private _placeholder = '';

  /**
   * Whether this multi select can be filtered.
   */
  @Input() set filter(value: BooleanInput) {
    this._filter = coerceBooleanProperty(value);
  }
  get filter(): boolean {
    return this._filter;
  }
  private _filter = false;

  /** Whether the (select all / clear all) should be disabled and hidden. */
  @Input() set disableSelectAll(value: BooleanInput) {
    const coercedValue = coerceBooleanProperty(value);
    if (this.#disableSelectAll !== coercedValue) {
      this.#disableSelectAll = coercedValue;
      this._cdr.markForCheck();
    }
  }
  get disableSelectAll(): boolean {
    return this.#disableSelectAll;
  }
  #disableSelectAll = false;

  /**
   * Function to be used when the user types into the search filter. The first argument is the user input,
   * the second argument is the dropdown item value as displayed. When `grouped` is set, the third argument
   * is the label of the option's group. The dropdown items will use this function
   * to set their visibility state. A boolean should be returned.
   *
   * Defaults to lower case inclusion, matching either the option label or the group label.
   */
  @Input() set filterFn(value: NxMultiSelectFilterFn | null | undefined) {
    this.#filterFn = value;
  }
  get filterFn(): NxMultiSelectFilterFn {
    return this.#filterFn ?? _defaultFilterFn;
  }
  #filterFn?: NxMultiSelectFilterFn | null;

  @Input() set tabIndex(value: number) {
    // If the specified tabIndex value is null or undefined, fall back to the default value.
    this._tabIndex = value ?? 0;
  }
  get tabIndex(): number {
    return this.disabled ? -1 : this._tabIndex;
  }
  private _tabIndex = 0;

  /** @docs-private */
  get shouldLabelFloat(): boolean {
    return this.focused || !this.empty || !!(this.placeholder && this.placeholder.length > 0);
  }

  /** @docs-private */
  get elementRef(): ElementRef {
    return this._elementRef;
  }

  /**
   * Whether all *enabled* options are selected. Used to decide whether clicking
   * "select all" should select or clear the enabled options. Disabled options are
   * never touched by "select all", so they are excluded from this decision.
   */
  get _allSelected(): boolean {
    const enabledOptions = this._flatOptions().filter((option) => !this._isDisabled(option));
    return (
      enabledOptions.length > 0 && enabledOptions.every((option) => this._isOptionSelected(option))
    );
  }

  get _someSelected(): boolean {
    return this.selectedItems.size > 0 && !this._allSelected;
  }

  /** Number of options that are both disabled and pre-selected (locked selections). */
  get _lockedSelectedCount(): number {
    return this._flatOptions().filter(
      (option) => this._isDisabled(option) && this._isOptionSelected(option),
    ).length;
  }

  private readonly _options = viewChildren<
    NxMultiSelectAllComponent<T> | NxMultiSelectOptionComponent<T>
  >('selectAllCheckbox,option');
  @ViewChild('selectAllCheckbox') private readonly _selectAll!: NxMultiSelectAllComponent<T>;

  /** Event emitted when the select panel has been toggled. */
  @Output() readonly openedChange = new EventEmitter<boolean>();

  /** Event emitted when the select has been opened. */
  @Output('opened') readonly _openedStream: Observable<void> = this.openedChange.pipe(
    filter((o) => o),
    map(() => {}),
  );

  /** Event emitted when the select has been closed. */
  @Output('closed') readonly _closedStream: Observable<void> = this.openedChange.pipe(
    filter((o) => !o),
    map(() => {}),
  );
  private _openedBy: FocusOrigin = 'mouse';

  /** @docs-private */
  _divider = 0;

  @ViewChild('trigger') private readonly _trigger?: ElementRef;
  @ViewChild('origin') private readonly _origin?: CdkOverlayOrigin;

  get overlayOrigin(): ElementRef | CdkOverlayOrigin {
    return this._formFieldComponent
      ? this._formFieldComponent.getConnectedOverlayOrigin()
      : this._origin!;
  }
  @ViewChild('filterInput') private readonly _filterInput?: ElementRef;
  @ViewChild('itemsList') private readonly _optionsList?: ElementRef;
  @ViewChild('panelHeader') private readonly _panelHeader?: ElementRef;
  @ViewChild('panelContent') private readonly _panelContent?: ElementRef;
  private readonly _virtualViewport = viewChild<NxVirtualViewportComponent>('virtualViewport');

  @ViewChild(CdkConnectedOverlay, { static: true })
  private readonly _overlayDir?: CdkConnectedOverlay;

  /** Event emitted when the selected value has been changed. */
  @Output() readonly selectionChange = new EventEmitter<T[]>();

  /** Event emitted when the select panel has been focus out. */
  @Output() readonly focusOut = new EventEmitter<boolean>();

  /** Event emitted when the user types in the filter input. */
  @Output('filterInput') readonly filterChanges = new EventEmitter<any>();

  /** @docs-private */
  readonly controlType: string = 'nx-multi-select';

  readonly disableAutomaticLabeling = true;

  /** @docs-private */
  errorState = false;

  _positions: ConnectionPositionPair[] = getPositions('auto', 0);

  _inputFocused = false;

  _ariaDescribedby = '';

  /** Width of the overlay panel. */
  _width: string | number = '';

  /** Min-width of the overlay panel. */
  _minWidth: string | number = '';

  _filterValue = '';

  protected _tooltipText = signal('');

  listItems: S[] = [];

  /** Index of each of `listItems` in all options, so that a virtual option keeps its id while filtering. */
  private _listItemSourceIndices: number[] = [];

  protected _listGroups: NxMultiSelectGroupView<S>[] = [];

  selectedItems = new Set<T>();

  id = inject(IdGenerationService).nextId('nx-multi-select');
  private readonly _injector = inject(Injector);
  private readonly _environmentInjector = inject(EnvironmentInjector);

  _comboboxId = `${this.id}-combobox`;

  /** Id of the visually-hidden hint describing locked (disabled & pre-selected) options. */
  _lockedHintId = `${this.id}-locked-hint`;

  readonly stateChanges = new Subject<void>();

  _keyManager!: ActiveDescendantKeyManager<
    NxMultiSelectOptionComponent<T> | NxMultiSelectAllComponent<T>
  >;

  protected _focusOrigin: WritableSignal<FocusOrigin> = signal<FocusOrigin>(null);

  /** The minimal space between the viewport and the overlay */
  _overlayViewportMargin: number = 16;

  /**
   * List of options to choose from, or list of groups when `grouped` is set.
   */
  @Input() set options(value: S[]) {
    this._rawOptions.set(value);
    // Read the control when the write runs: `ngModel` sets it a microtask after its own input changes.
    this._writeValueDeferred(() => this.ngControl?.value);
    if (this._isOpen) {
      const highlight = this._getHighlight();
      this._updateListItems(this._filterValue);
      this._restoreHighlight(highlight);
    }
  }
  get options(): S[] {
    return this._rawOptions();
  }
  private readonly _rawOptions = signal<S[]>([]);

  /**
   * Whether `options` contains groups instead of options.
   * Use `selectGroupLabel` and `selectGroupOptions` to define how to read a group.
   */
  readonly grouped = input(false, { transform: booleanAttribute });

  /**
   * Selector to get the label of a group. Only used when `grouped` is set.
   * Can be either a property name or a selector function.
   */
  readonly selectGroupLabel = input<string | ((group: S) => string)>('label');

  /**
   * Selector to get the options of a group. Only used when `grouped` is set.
   * Can be either a property name or a selector function.
   */
  readonly selectGroupOptions = input<string | ((group: S) => unknown[])>('options');

  private readonly _groups = computed<NxMultiSelectGroupView<S>[]>(() => {
    if (!this.grouped()) {
      return [];
    }
    return this._rawOptions().map((group, index) => ({
      id: `${this.id}-group-${index}`,
      label: this._selectGroupLabel(group),
      options: this._selectGroupOptions(group),
    }));
  });

  private readonly _flatOptions = computed<S[]>(() =>
    this.grouped() ? this._groups().flatMap((group) => group.options) : this._rawOptions(),
  );

  /**
   * Option for each value, so writing a value does not search all options for each selected value.
   * Rebuilt when the options or `selectValue` change.
   */
  private readonly _optionsByValue = computed(
    () => new Map<T, S>(this._flatOptions().map((option) => [this._selectValue(option), option])),
  );

  /**
   * Placeholder for the filter input.
   */
  readonly filterPlaceholder = input('Type to filter');

  /**
   * Selector to get the value of an option.
   * Can be either a property name or a selector function.
   * When providing objects as options, it is recommended to set selectValue to specify a unique identifier for each option. If selectValue is empty, the whole object is used for selection, which may cause issues if object references change.
   */
  readonly selectValue = input<string | ((option: S) => T)>('');

  /**
   * Selector to get the label of an option.
   * Can be either a property name or a selector function.
   * When empty the whole option is treated as the label.
   */
  readonly selectLabel = input<string | ((option: S) => string)>('');

  /**
   * Selector to get the disabled state of an option.
   * Can be either a property name or a selector function.
   */
  readonly selectDisabled = input<string | ((option: S) => boolean)>();

  /**
   * panelGrow: true means the overlay can grow larger than the trigger and grows with the longest label
   * panelGrow: false means the overlay is the size of the trigger
   */
  readonly panelGrow = input(false, { transform: booleanAttribute });

  /* panelMaxWidth accepts a number for pixel values or a string for any css value */
  readonly panelMaxWidth = input<string | number>();

  /**
   * Enable virtual scrolling. Only the visible options are rendered, which keeps long lists fast.
   */
  readonly virtualScroll = input(
    inject(DROPDOWN_DEFAULT_OPTIONS, { optional: true })?.virtualScroll ?? false,
    { transform: booleanAttribute },
  );

  protected readonly _virtualRows = signal<NxMultiSelectVirtualRow<S>[]>([]);

  /** Maps an index in `listItems` to its index in `_virtualRows`. */
  private readonly _virtualRowIndices = computed(() =>
    this._virtualRows().flatMap((row, rowIndex) => (row.group ? [] : [rowIndex])),
  );

  /** Active item in virtual scroll mode, counted like the items of the key manager: select all first. */
  private readonly _virtualActiveIndex = signal(-1);

  protected readonly _virtualRowGroup = (
    row: NxMultiSelectVirtualRow<S>,
  ): NxMultiSelectGroupView<S> | undefined => row.group ?? row.optionGroup;

  protected readonly _trackVirtualRow = (_: number, row: NxMultiSelectVirtualRow<S>): string =>
    row.group ? row.group.id : this._virtualOptionId(row.index);

  _isOpen = false;
  isClosing = false;
  private _closeAnimationTimeoutId: ReturnType<typeof setTimeout> | null = null;

  private readonly _destroyed = new Subject<void>();
  private _isDestroyed = false;

  private readonly _allianzOneOptions = inject<AllianzOneOptions | null>(ALLIANZ_ONE, {
    optional: true,
  });
  protected readonly _isA1 = computed(() => this._allianzOneOptions?.enabled?.() ?? false);

  constructor(
    readonly _intl: NxDropdownIntl,
    private readonly _elementRef: ElementRef,
    private readonly _errorStateMatcher: ErrorStateMatcher,
    private readonly _cdr: ChangeDetectorRef,
    @Optional() private readonly _formFieldComponent: NxFormfieldComponent | null,
    @Optional() @Self() readonly ngControl: NgControl | null,
    @Optional() private readonly _parentForm: NgForm | null,
    @Optional() private readonly _parentFormGroup: FormGroupDirective | null,
  ) {
    if (this.ngControl) {
      // Note: we provide the value accessor through here, instead of
      // the `providers` to avoid running into a circular import.
      this.ngControl.valueAccessor = this;
    }
    this._isDisabled = this._isDisabled.bind(this);

    _intl.changes.pipe(takeUntil(this._destroyed)).subscribe(() => _cdr.markForCheck());
  }

  ngOnDestroy(): void {
    this._isDestroyed = true;
    this._clearVirtualTypeahead();
    this._tooltipUpdateRef?.destroy();
    this._clearCloseAnimationTimeout();
    this._destroyed.next();
    this._destroyed.complete();
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
    this._cdr.markForCheck();
    this.stateChanges.next();
  }

  private _onChange: (value: T[]) => void = () => {};

  private _onTouched: () => void = () => {};

  private readonly sortSelectedToTop = (a: S, b: S) => {
    const aSelected = this._isOptionSelected(a);
    const bSelected = this._isOptionSelected(b);
    if (aSelected && !bSelected) {
      return -1;
    } else if (!aSelected && bSelected) {
      return 1;
    }
    return 0;
  };

  _selectValue(option: S): T {
    const selectValue = this.selectValue();
    if (!selectValue) {
      return option as unknown as T;
    }

    if (typeof selectValue === 'string') {
      return (option as any)[selectValue] as T;
    }

    return selectValue(option);
  }

  _selectLabel(option: S): string {
    const selectLabel = this.selectLabel();
    if (!selectLabel) {
      return String(this._selectValue(option));
    }

    if (typeof selectLabel === 'string') {
      return String((option as any)[selectLabel]);
    }

    return selectLabel(option);
  }

  private _selectGroupLabel(group: S): string {
    const selectGroupLabel = this.selectGroupLabel();
    const label: unknown =
      typeof selectGroupLabel === 'string'
        ? (group as { [key: string]: unknown })[selectGroupLabel]
        : selectGroupLabel(group);

    if (label == null) {
      if (isDevMode()) {
        console.warn('NxMultiSelect: Group has no label', group);
      }
      return '';
    }
    return String(label);
  }

  private _selectGroupOptions(group: S): S[] {
    const selectGroupOptions = this.selectGroupOptions();
    const options: unknown =
      typeof selectGroupOptions === 'string'
        ? (group as { [key: string]: unknown })[selectGroupOptions]
        : selectGroupOptions(group);

    if (!Array.isArray(options)) {
      if (isDevMode()) {
        console.warn('NxMultiSelect: Options of group are not an array', group);
      }
      return [];
    }
    return options;
  }

  private _updatePositions() {
    if (this._formFieldComponent) {
      let offset;
      if (this._formFieldComponent.appearance !== 'outline') {
        offset = getOverlayOffsetYForNonOutlineAppearance(
          this._elementRef.nativeElement,
          this._formFieldComponent.elementRef.nativeElement,
          this._panelHeader?.nativeElement,
        );
      } else {
        offset = getOverlayOffsetYForOutlineAppearance(this.overlayOrigin);
      }

      this._positions = getPositions(this._appearance, offset);
    }
  }

  _isDisabled(option: S): boolean {
    const selectDisabled = this.selectDisabled();
    if (typeof selectDisabled === 'string') {
      return (option as any)[selectDisabled];
    }

    if (typeof selectDisabled === 'function') {
      return selectDisabled(option);
    }

    return false;
  }

  /**
   * Returns the html id used to label the combobox / panel / filter input.
   *
   * We label with the formfield label only. The combobox already exposes its rendered
   * value through its own text content, so referencing its own id here would make the
   * selected options be announced twice - once as the combobox value and once as part
   * of its accessible name. Fall back to the combobox id only when no label exists, so
   * the control still has an accessible name.
   */
  _getAriaLabelledBy(valueId = this.id): string {
    return this._formFieldComponent?.labelId ?? valueId;
  }

  /** @docs-private */
  setDescribedByIds(ids: string[]): void {
    this._ariaDescribedby = ids.join(' ');
  }

  /** Takes focus onto the trigger and opens the panel. */
  onContainerClick(event: MouseEvent): void {
    this._trigger?.nativeElement.focus();
    this._open(event, 'mouse');
  }

  ngAfterViewInit(): void {
    this._initKeyManager();
  }

  open($event: Event, origin: FocusOrigin) {
    this._open($event, origin);
  }

  _open($event: Event, origin: FocusOrigin) {
    this._focusOrigin.set(origin);
    if (this._isOpen || this.disabled || this.readonly) {
      return;
    }

    this._clearCloseAnimationTimeout();
    this.isClosing = false;
    // If the multi select takes upp 100% of the width of the window, don't add margin
    if (
      this._formFieldComponent?.elementRef.nativeElement.getBoundingClientRect().width ===
      window.innerWidth
    ) {
      this._overlayViewportMargin = 0;
    }

    $event.preventDefault();
    this._filterValue = '';
    this.getOverlayWidth();

    this._isOpen = true;
    // The highlight of the last opening must not carry over, `_onAttach` sets the first one.
    this._virtualActiveIndex.set(-1);
    this._keyManager.updateActiveItem(-1);
    this._updateListItems('');
    this._openedBy = origin;

    this._cdr.markForCheck();
  }

  private getOverlayWidth() {
    const triggerWidth = Math.max(
      OVERLAY_MIN_WIDTH,
      this._trigger?.nativeElement.getBoundingClientRect().width,
    );

    const panelGrow = this.panelGrow();
    if (panelGrow) {
      // If panelGrow is set to true, the overlay will receive a
      // min-width the size of the trigger to be able to grow
      this._minWidth = triggerWidth;
    } else if (!panelGrow) {
      // If panelGrow is set to false, the overlay will receive a
      // fixed width the size of the trigger
      this._width = triggerWidth;
    }
  }

  _close() {
    if (!this._isOpen || this.isClosing) {
      return;
    }

    this.isClosing = true;
    this._clearCloseAnimationTimeout();
    this.openedChange.emit(false);

    const duration = this._getOverlayAnimationDuration();
    const doClose = () => {
      this._isOpen = false;
      this.isClosing = false;
      this._closeAnimationTimeoutId = null;
      this._scheduleTooltipUpdate();
      this._trigger?.nativeElement.focus();
      this._cdr.markForCheck();
    };
    if (duration > 0) {
      this._closeAnimationTimeoutId = setTimeout(doClose, duration);
    } else {
      doClose();
    }
  }

  _onSelect(option: S, selected: boolean) {
    if (selected) {
      this._addOptionToSelection(option);
    } else {
      this._removeOptionFromSelection(option);
    }
    this._onChange(this.value);
    this.selectionChange.emit(this.value);
  }

  _onKeydown($event: KeyboardEvent) {
    if (this.disabled || this.readonly) {
      return;
    }
    this._focusOrigin.set('keyboard');
    const altKey = $event.altKey;
    const ctrlKey = $event.ctrlKey;
    const metaKey = $event.metaKey;
    const key = $event.key;
    const isCharacterKey = key.length === 1 && !ctrlKey && !metaKey && !altKey;
    const isArrowKey =
      key === 'ArrowDown' || key === 'ArrowUp' || key === 'ArrowLeft' || key === 'ArrowRight';

    if (this._filterInput && $event.target === this._filterInput.nativeElement && isCharacterKey) {
      return;
    }

    if (!this._isOpen) {
      // Checked first, as SPACE also counts as a character key.
      if ((key === 'Enter' || key === ' ') && !altKey && !ctrlKey && !metaKey && !$event.shiftKey) {
        this._open($event, 'keyboard');
        return;
      }
      if ((altKey && isArrowKey) || isArrowKey || key === 'Home') {
        this._open($event, 'keyboard');
        $event.preventDefault();
      }
      if (key === 'End') {
        this._open($event, 'keyboard');
        setTimeout(() => {
          if (this.virtualScroll()) {
            this._setVirtualActiveIndex(
              this._findEnabledVirtualIndex(this._virtualItemCount() - 1, -1),
            );
          } else {
            this._keyManager.setLastItemActive();
          }
          this._cdr.markForCheck();
        });
        $event.preventDefault();
      }
      if (isCharacterKey) {
        this._open($event, 'keyboard');

        if (this.filter) {
          this._filterValue = key;
          this._onFilterChange(key);
        } else {
          this._onNavigationKeydown($event);
        }
      }
    } else {
      if (key === 'ArrowUp' || key === 'ArrowDown' || key === 'Home' || key === 'End') {
        this._onNavigationKeydown($event);
        this._scrollActiveOptionIntoView();
        $event.preventDefault();
      }

      if (
        (window.navigator.platform.match('Mac') ? $event.metaKey : $event.ctrlKey) &&
        key === 'a'
      ) {
        this._onSelectAll();
        $event.preventDefault();
      }

      if (key === 'Tab') {
        this._onNavigationKeydown($event);
      }

      if (key === 'Enter' || (this._filterValue.trim() === '' && key === ' ')) {
        this._selectActiveItem();
        $event.preventDefault();
      }
      if (isCharacterKey) {
        this._onNavigationKeydown($event);
      }
    }
  }

  _onTriggerBlur() {
    if (!this._isOpen && !this.disabled && !this.readonly) {
      this._onTouched();
      this.focusOut.emit(true);
    }
  }

  _onFocusWithinOverlay($event: Event) {
    // Keeps focus on the filter when clicking around in the overlay
    if (this._filterInput && $event.target !== this._filterInput.nativeElement) {
      this._filterInput.nativeElement.focus();
    }
  }

  _getAriaActiveDescendant(): string | null {
    if (this.virtualScroll()) {
      const index = this._virtualActiveIndex();
      if (index < 0) {
        return null;
      }
      return index < this._virtualOffset
        ? (this._selectAll?.id ?? null)
        : this._virtualOptionId(index - this._virtualOffset);
    }

    if (this._keyManager.activeItem) {
      return this._keyManager.activeItem.id;
    }

    return null;
  }

  _onFilterChange(query: string | null | undefined) {
    this.filterChanges.next(query);
    this._updateListItems(query);

    if (this.virtualScroll()) {
      this._setFirstVirtualOptionActive();
    } else {
      // The rendered options are only queried after the next change detection.
      setTimeout(() => this._setFirstOptionActive());
      this._optionsList?.nativeElement.scrollTo(0, 0);
    }
  }

  private _updateListItems(query: string | null | undefined) {
    const bySelected = (a: NxMultiSelectListItem<S>, b: NxMultiSelectListItem<S>) =>
      this.sortSelectedToTop(a.option, b.option);
    let items: NxMultiSelectListItem<S>[];
    if (this.grouped()) {
      let sourceIndex = 0;
      // Selected options move up within their group instead of out of it.
      const groups = this._groups()
        .map((group) => ({
          group,
          items: group.options
            .map((option) => ({ option, sourceIndex: sourceIndex++ }))
            .filter(
              ({ option }) =>
                !query || this.filterFn(query, this._selectLabel(option), group.label),
            )
            .sort(bySelected),
        }))
        .filter((group) => group.items.length > 0);
      this._listGroups = groups.map((view) => ({
        ...view.group,
        options: view.items.map((item) => item.option),
      }));
      items = groups.flatMap((view) => view.items);
      this._divider = -1;
    } else {
      items = this._flatOptions()
        .map((option, sourceIndex) => ({ option, sourceIndex }))
        .filter(({ option }) => !query || this.filterFn(query, this._selectLabel(option)))
        .sort(bySelected);
      this._divider = items.filter(({ option }) => this._isOptionSelected(option)).length - 1;
    }
    this.listItems = items.map((item) => item.option);
    this._listItemSourceIndices = items.map((item) => item.sourceIndex);
    this._virtualRows.set(this.virtualScroll() ? this._createVirtualRows() : []);
  }

  private _createVirtualRows(): NxMultiSelectVirtualRow<S>[] {
    if (this.grouped()) {
      let index = 0;
      return this._listGroups.flatMap<NxMultiSelectVirtualRow<S>>((group, groupIndex) => [
        { group, divider: groupIndex > 0 },
        ...group.options.map((option, positionInGroup) => ({
          option,
          index: index++,
          divider: false,
          posinset: positionInGroup + 1,
          setsize: group.options.length,
          optionGroup: group,
        })),
      ]);
    }

    const offset = this._virtualListCountsSelectAll ? 1 : 0;
    return this.listItems.map((option, index) => ({
      option,
      index,
      divider: this._divider === index,
      posinset: index + 1 + offset,
      setsize: this.listItems.length + offset,
    }));
  }

  _getValueText() {
    return this._flatOptions()
      .filter((option) => this._isOptionSelected(option))
      .map((option) => this._selectLabel(option))
      .join(', ');
  }

  _onAttach() {
    this._overlayDir?.positionChange.pipe(take(1)).subscribe(() => {
      const overlayRef = this._overlayDir!.overlayRef;
      const positionStrategy = overlayRef.getConfig()
        .positionStrategy as FlexibleConnectedPositionStrategy;

      overlayRef.updateSize({ maxWidth: this.panelMaxWidth() });
      this._updatePositions();
      positionStrategy.withPositions(this._positions);
      overlayRef.updatePosition();

      // Focus the element using FocusMonitor to apply CDK classes
      if (this.filter) {
        this._filterInput?.nativeElement.focus();
      } else {
        this._panelContent?.nativeElement.focus();
      }
      if (this.virtualScroll()) {
        // A letter typed on the closed trigger has already filtered and highlighted the first match.
        if (!this._filterValue) {
          const first = this._virtualOffset && this.selectedItems.size > 0 ? 1 : 0;
          this._setVirtualActiveIndex(this._findEnabledVirtualIndex(first, 1), false);
        }
      } else if (this._selectAll && this.selectedItems.size > 0) {
        this._keyManager.setActiveItem(1);
      } else {
        this._keyManager.setFirstItemActive();
      }
      this._scrollActiveOptionIntoView();
      this.openedChange.emit(true);
      this._cdr.markForCheck();
    });
  }

  _onDetach() {
    // clean up focus monitoring
    this._clearVirtualTypeahead();
    this._close();
  }

  _onSelectAll() {
    if (this._filterValue) {
      const filterList = this.listItems.filter((option) => !this._isDisabled(option));
      const isSelectAll = filterList.every((option) => this._isOptionSelected(option));
      if (isSelectAll) {
        filterList.forEach((option) => this._removeOptionFromSelection(option));
      } else {
        filterList.forEach((option) => this._addOptionToSelection(option));
      }
    } else if (this._allSelected) {
      this.listItems
        .filter((option) => !this._isDisabled(option))
        .forEach((option) => this._removeOptionFromSelection(option));
    } else {
      this.listItems
        .filter((option) => !this._isDisabled(option))
        .forEach((option) => this._addOptionToSelection(option));
    }
    this._onChange(this.value);
    this.selectionChange.emit(this.value);
  }

  _clear() {
    this.selectedItems.clear();
    this._onChange(this.value);
    this.selectionChange.emit(this.value);
  }

  _clearFilter() {
    this._filterValue = '';
    this._onFilterChange(this._filterValue);
  }

  writeValue(value: T[]): void {
    this._writeValueDeferred(() => value);
  }

  private _writeValueDeferred(readValue: () => T[] | null | undefined): void {
    setTimeout(() => {
      const value = readValue();
      this.selectedItems.clear();

      if (Array.isArray(value)) {
        const optionsByValue = this._optionsByValue();
        for (const item of value) {
          const optionToBeSelected = optionsByValue.get(item);
          if (optionToBeSelected) {
            this._addOptionToSelection(optionToBeSelected);
          } else {
            console.warn(
              'NxMultiSelect: Model contains value that does not exist in given options',
              item,
            );
          }
        }
      }
      this._scheduleTooltipUpdate();
      this._cdr.markForCheck();
    });
  }

  registerOnChange(fn: any): void {
    this._onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this._onTouched = fn;
  }

  ngDoCheck(): void {
    if (this.ngControl) {
      this.updateErrorState();
    }
  }

  updateErrorState() {
    const oldState = this.errorState;
    const parent = this._parentFormGroup || this._parentForm;
    const control = this.ngControl ? (this.ngControl.control as FormControl) : null;
    const newState = this._errorStateMatcher.isErrorState(control, parent);

    if (newState !== oldState) {
      this.errorState = newState;
      this.stateChanges.next();
    }
  }

  private _tooltipUpdateRef: AfterRenderRef | null = null;

  private _scheduleTooltipUpdate() {
    // The environment injector can be destroyed before ngOnDestroy runs, e.g. on TestBed teardown.
    if (this._isDestroyed || this._environmentInjector.destroyed) {
      return;
    }

    this._tooltipUpdateRef?.destroy();
    this._tooltipUpdateRef = afterNextRender(
      () => {
        this._tooltipUpdateRef = null;
        this._updateTooltipText();
      },
      { injector: this._injector },
    );
  }

  private _updateTooltipText() {
    if (!this._trigger) {
      return;
    }

    const [label, suffix, icon] = this._trigger.nativeElement.children;
    const { paddingLeft, paddingRight } = getComputedStyle(this._trigger.nativeElement);
    const triggerContentWidth =
      this._trigger.nativeElement.clientWidth -
      parseInt(paddingLeft, 10) -
      parseInt(paddingRight, 10);

    this._tooltipText.set(
      triggerContentWidth - suffix.offsetWidth - icon.offsetWidth < label.scrollWidth
        ? this._getValueText()
        : '',
    );
  }

  private _scrollActiveOptionIntoView() {
    if (this.virtualScroll()) {
      this._scrollVirtualActiveItemIntoView();
      return;
    }

    if (!this._keyManager.activeItem) {
      return;
    }

    const activeItem = this._keyManager.activeItem.elementRef.nativeElement;
    const list = this._optionsList?.nativeElement;
    const listTopScrollPosition = list.scrollTop;
    const listHeight = list.clientHeight;
    const itemTop = activeItem.offsetTop;
    const itemBottom = activeItem.offsetTop + activeItem.offsetHeight;

    // item half or less visible on top
    if (itemTop < listTopScrollPosition) {
      list.scrollTop = itemTop;
      // item half or less visible on bottom
    } else if (itemBottom > listTopScrollPosition + listHeight) {
      list.scrollTop = itemBottom - listHeight;
    }
  }

  /** Highlights the first enabled option of new rows, also when select all was highlighted, and scrolls to it. */
  private _setFirstVirtualOptionActive() {
    this._setVirtualActiveIndex(this._findEnabledVirtualIndex(this._virtualOffset, 1), false);
    // The viewport only receives the new rows with the next change detection.
    afterNextRender(
      () => {
        this._virtualViewport()?.scrollToIndex(0);
        this._scrollVirtualActiveItemIntoView();
      },
      { injector: this._injector },
    );
  }

  private _getHighlight(): NxMultiSelectHighlight<T> {
    if (this.virtualScroll()) {
      const index = this._virtualActiveIndex();
      if (index < 0) {
        return null;
      }
      return index < this._virtualOffset
        ? 'selectAll'
        : { value: this._selectValue(this.listItems[index - this._virtualOffset]) };
    }
    const item = this._keyManager.activeItem;
    if (!item) {
      return null;
    }
    return item instanceof NxMultiSelectAllComponent ? 'selectAll' : { value: item.value() as T };
  }

  /** Keeps the highlight on the same option or select all when the options are replaced, otherwise highlights the first one. */
  private _restoreHighlight(highlight: NxMultiSelectHighlight<T>) {
    if (this.virtualScroll()) {
      const index = this._findVirtualIndex(highlight);
      if (index < 0) {
        this._setFirstVirtualOptionActive();
        return;
      }
      this._setVirtualActiveIndex(index, false);
      // The viewport only receives the new rows with the next change detection.
      afterNextRender(() => this._scrollVirtualActiveItemIntoView(), { injector: this._injector });
      return;
    }

    // The rendered options are only queried after the next change detection.
    afterNextRender(
      () => {
        if (!this._isOpen) {
          return;
        }
        const index = this._options().findIndex((item) => this._isHighlighted(item, highlight));
        if (index < 0) {
          this._setFirstOptionActive();
        } else {
          this._keyManager.setActiveItem(index);
        }
      },
      { injector: this._injector },
    );
  }

  private _findVirtualIndex(highlight: NxMultiSelectHighlight<T>): number {
    if (highlight === 'selectAll') {
      return this._virtualOffset > 0 ? 0 : -1;
    }
    if (!highlight) {
      return -1;
    }
    const index = this.listItems.findIndex(
      (option) => this._selectValue(option) === highlight.value && !this._isDisabled(option),
    );
    return index < 0 ? -1 : index + this._virtualOffset;
  }

  private _isHighlighted(
    item: NxMultiSelectAllComponent<T> | NxMultiSelectOptionComponent<T>,
    highlight: NxMultiSelectHighlight<T>,
  ): boolean {
    if (item instanceof NxMultiSelectAllComponent) {
      return highlight === 'selectAll';
    }
    return (
      highlight !== null &&
      highlight !== 'selectAll' &&
      !item.disabled &&
      item.value() === highlight.value
    );
  }

  private _setFirstOptionActive() {
    const index = this._options().findIndex(
      (item) => !(item instanceof NxMultiSelectAllComponent) && !item.disabled,
    );
    if (index === -1) {
      this._keyManager.activeItem?.setInactiveStyles();
      this._keyManager.updateActiveItem(-1);
    } else {
      this._keyManager.setActiveItem(index);
    }
    this._cdr.markForCheck();
  }

  private get _hasVirtualSelectAll(): boolean {
    return this._isOutline && !this.disableSelectAll;
  }

  /** Whether select all counts as the first option, which only the flat list without filter does: groups count their own. */
  protected get _virtualListCountsSelectAll(): boolean {
    return this.virtualScroll() && !this.grouped() && !this.filter && this._hasVirtualSelectAll;
  }

  /** Number of items in front of the options in virtual scroll mode: the select all checkbox. */
  private get _virtualOffset(): number {
    return this._hasVirtualSelectAll ? 1 : 0;
  }

  /** Id of the virtual option at `index` in `listItems`. */
  protected _virtualOptionId(index: number): string {
    return `${this.id}-option-${this._listItemSourceIndices[index]}`;
  }

  protected _isVirtualActive(index: number): boolean {
    return this._virtualActiveIndex() === index + this._virtualOffset;
  }

  private _virtualItemCount(): number {
    return this._virtualOffset + this.listItems.length;
  }

  private _isVirtualItemDisabled(index: number): boolean {
    const option = this.listItems[index - this._virtualOffset];
    return option !== undefined && this._isDisabled(option);
  }

  private _virtualItemLabel(index: number): string {
    return index < this._virtualOffset
      ? this._intl.selectAll
      : this._selectLabel(this.listItems[index - this._virtualOffset]);
  }

  /** Index of the next enabled item in `step` direction, starting at `index`, or -1. */
  private _findEnabledVirtualIndex(index: number, step: 1 | -1): number {
    const count = this._virtualItemCount();
    for (let i = index; i >= 0 && i < count; i += step) {
      if (!this._isVirtualItemDisabled(i)) {
        return i;
      }
    }
    return -1;
  }

  private _setVirtualActiveIndex(index: number, scroll = true) {
    if (this._selectAll) {
      this._selectAll.active = this._virtualOffset > 0 && index === 0;
    }
    this._virtualActiveIndex.set(index);
    if (scroll) {
      this._scrollVirtualActiveItemIntoView();
    }
    this._cdr.markForCheck();
  }

  private _scrollVirtualActiveItemIntoView() {
    const viewport = this._virtualViewport();
    const index = this._virtualActiveIndex();
    if (!viewport || index < 0) {
      return;
    }
    if (index < this._virtualOffset) {
      viewport.scrollToIndex(0);
      return;
    }
    const rowIndex = this._virtualRowIndices()[index - this._virtualOffset];
    if (rowIndex === undefined) {
      return;
    }
    if (this._virtualRows()[rowIndex - 1]?.group) {
      // Bring the group header along when reaching the first option of a group.
      viewport.scrollIntoView(rowIndex - 1);
    }
    viewport.scrollIntoView(rowIndex);
  }

  /** Handles the keys that move the highlight. */
  private _onNavigationKeydown(event: KeyboardEvent) {
    if (!this.virtualScroll()) {
      this._keyManager.onKeydown(event);
      return;
    }

    const { key } = event;
    if (key === 'Tab') {
      this._close();
    } else if (key.length === 1) {
      if (!event.altKey && !event.ctrlKey && !event.metaKey) {
        this._typeVirtual(key);
      }
    } else if (!event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
      const active = this._virtualActiveIndex();
      let target: number | undefined;
      switch (key) {
        case 'ArrowDown':
          target = this._findEnabledVirtualIndex(active + 1, 1);
          break;
        case 'ArrowUp':
          target = this._findEnabledVirtualIndex(active - 1, -1);
          break;
        case 'Home':
          target = this._findEnabledVirtualIndex(0, 1);
          break;
        case 'End':
          target = this._findEnabledVirtualIndex(this._virtualItemCount() - 1, -1);
          break;
      }
      this._clearVirtualTypeahead();
      // Like the key manager, stay on the current item at the ends of the list.
      if (target !== undefined && target !== -1) {
        this._setVirtualActiveIndex(target);
      }
    }
  }

  private _typeaheadBuffer = '';
  private _typeaheadTimeoutId: ReturnType<typeof setTimeout> | null = null;

  /** Highlights the next item that starts with the typed letters, once typing pauses. */
  private _typeVirtual(key: string) {
    this._typeaheadBuffer += key.toLocaleUpperCase();
    if (this._typeaheadTimeoutId !== null) {
      clearTimeout(this._typeaheadTimeoutId);
    }
    this._typeaheadTimeoutId = setTimeout(() => {
      const search = this._typeaheadBuffer;
      this._clearVirtualTypeahead();
      const count = this._virtualItemCount();
      const start = this._virtualActiveIndex();
      for (let i = 1; i <= count; i++) {
        const index = (start + i) % count;
        if (
          !this._isVirtualItemDisabled(index) &&
          this._virtualItemLabel(index).toLocaleUpperCase().trim().startsWith(search)
        ) {
          this._setVirtualActiveIndex(index);
          return;
        }
      }
    }, 500);
  }

  private _clearVirtualTypeahead() {
    this._typeaheadBuffer = '';
    if (this._typeaheadTimeoutId !== null) {
      clearTimeout(this._typeaheadTimeoutId);
      this._typeaheadTimeoutId = null;
    }
  }

  private _selectActiveItem() {
    if (!this.virtualScroll()) {
      this._keyManager.activeItem?.selectViaInteraction();
      return;
    }

    const index = this._virtualActiveIndex();
    if (index < 0) {
      return;
    }
    if (index < this._virtualOffset) {
      this._selectAll?.selectViaInteraction();
      return;
    }
    const option = this.listItems[index - this._virtualOffset];
    if (option !== undefined && !this._isDisabled(option)) {
      this._onSelect(option, !this._isOptionSelected(option));
      this._cdr.markForCheck();
    }
  }

  /**
   * Scrolls to the option at the given index, counted in the order the options are currently displayed.
   * Only has an effect after the panel has opened. With virtual scrolling, the option is rendered asynchronously.
   */
  scrollToIndex(index: number, behavior: ScrollBehavior = 'auto'): void {
    if (!this._isOpen || this.listItems[index] === undefined) {
      return;
    }

    if (this.virtualScroll()) {
      const rowIndex = this._virtualRowIndices()[index];
      if (rowIndex !== undefined) {
        this._virtualViewport()?.scrollToIndex(rowIndex, behavior);
      }
      return;
    }

    const items = this._options().filter(
      (item): item is NxMultiSelectOptionComponent<T> =>
        item instanceof NxMultiSelectOptionComponent,
    );
    items[index]?.elementRef.nativeElement.scrollIntoView({ block: 'nearest', behavior });
  }

  /** Scrolls to the option with the given value. */
  scrollToValue(value: T, behavior: ScrollBehavior = 'auto'): void {
    const index = this.listItems.findIndex((option) => this._selectValue(option) === value);
    if (index !== -1) {
      this.scrollToIndex(index, behavior);
    }
  }

  private _getOverlayAnimationDuration(): number {
    return parseCssTimeToMs(
      getComputedStyle(this._elementRef.nativeElement).getPropertyValue('--dropdown-anim-duration'),
    );
  }

  private _clearCloseAnimationTimeout() {
    if (this._closeAnimationTimeoutId) {
      clearTimeout(this._closeAnimationTimeoutId);
      this._closeAnimationTimeoutId = null;
    }
  }

  private _initKeyManager() {
    this._keyManager = new ActiveDescendantKeyManager<
      NxMultiSelectAllComponent<T> | NxMultiSelectOptionComponent<T>
    >(this._options, this._injector)
      .withTypeAhead(500)
      .withHomeAndEnd()
      .withVerticalOrientation()
      .withHorizontalOrientation('ltr')
      .skipPredicate((item) => item?.disabled);

    this._keyManager.tabOut.pipe(takeUntil(this._destroyed)).subscribe(() => this._close());

    this._keyManager.change.pipe(takeUntil(this._destroyed)).subscribe(() => {
      this._scrollActiveOptionIntoView();
      // Re-render the bound `aria-activedescendant` so screen readers announce the
      // newly active option as the user arrows through the list (OnPush component).
      this._cdr.markForCheck();
    });
  }

  private _addOptionToSelection(option: S): void {
    this.selectedItems.add(this._selectValue(option));
  }

  private _removeOptionFromSelection(option: S): void {
    this.selectedItems.delete(this._selectValue(option));
  }

  protected _isOptionSelected(option: S): boolean {
    return this.selectedItems.has(this._selectValue(option));
  }
}
