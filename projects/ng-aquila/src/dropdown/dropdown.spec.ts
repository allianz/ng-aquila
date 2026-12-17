import { NxFormfieldComponent, NxFormfieldModule } from '@allianz/ng-aquila/formfield';
import { fakeScrollStrategyFunction } from '@allianz/ng-aquila/utils';
import {
  A,
  B,
  C,
  D,
  DOWN_ARROW,
  END,
  ENTER,
  HOME,
  LEFT_ARROW,
  P,
  RIGHT_ARROW,
  SPACE,
  TAB,
  UP_ARROW,
  V,
} from '@angular/cdk/keycodes';
import { MutationObserverFactory } from '@angular/cdk/observers';
import { OverlayContainer, OverlayModule, ScrollStrategy } from '@angular/cdk/overlay';
import { _getFocusedElementPierceShadowDom } from '@angular/cdk/platform';
import { ComponentHarness, LocatorFactory } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { AsyncPipe, CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  createComponent,
  createEnvironmentInjector,
  Directive,
  EnvironmentInjector,
  Inject,
  QueryList,
  Type,
  ViewChild,
  ViewChildren,
} from '@angular/core';
import {
  ComponentFixture,
  fakeAsync,
  flush,
  flushMicrotasks,
  inject,
  TestBed,
  tick,
} from '@angular/core/testing';
import {
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
  UntypedFormBuilder,
  UntypedFormControl,
  UntypedFormGroup,
  Validators,
} from '@angular/forms';
import { By } from '@angular/platform-browser';
import { of } from 'rxjs';
import { delay } from 'rxjs/operators';
import { onTestFinished } from 'vitest';

import { createFakeEvent, dispatchFakeEvent, dispatchKeyboardEvent } from '../cdk-test-utils';
import {
  DROPDOWN_DEFAULT_OPTIONS,
  NX_DROPDOWN_SCROLL_STRATEGY,
  NxDropdownCompareWithFn,
  NxDropdownComponent,
  NxDropdownIntl,
  NxDropdownPanelMinWidth,
  VerticalAlignCheckmark,
} from './dropdown';
import { NxDropdownModule } from './dropdown.module';
import { NxDropdownItemComponent } from './item/dropdown-item';
import { SelectOnFocusDirective } from './select-on-focus.directive';

class CustomIntl extends NxDropdownIntl {
  selectAll = 'Test select all';
  clearAll = 'Test clear all';
}

class DropdownHarness extends ComponentHarness {
  static hostSelector = 'nx-dropdown';

  private readonly documentRootLocator: LocatorFactory = this.documentRootLocatorFactory();

  getOptions = this.documentRootLocator.locatorForAll('nx-dropdown-item');

  async pressKey(key: string, keyCode?: number, altKey?: boolean) {
    const dropdown = await this.host();
    dropdown.dispatchEvent('keydown', { key, keyCode, altKey });
  }
}

describe('NxDropdownComponent', () => {
  let fixture: ComponentFixture<DropdownTest>;
  let testInstance: DropdownTest;
  let dropdownInstance: NxDropdownComponent;
  let overlayContainer: OverlayContainer;
  let trigger: HTMLDivElement;
  let renderedResult: HTMLDivElement;
  let dropdownElement: HTMLElement;

  /**
   * Configures the test module for NxDropdown with the given declarations. This is broken out so
   * that we're only compiling the necessary test components for each test in order to speed up
   * overall test time.
   * @param declarations Components to declare for this block.
   */
  function configureNxDropdownTestingModule(imports: any[]) {
    TestBed.configureTestingModule({
      imports: [
        CommonModule,
        OverlayModule,
        NxDropdownModule,
        FormsModule,
        ReactiveFormsModule,
        NxFormfieldModule,
        ...imports,
      ],
    }).compileComponents();

    inject([OverlayContainer], (oc: OverlayContainer) => {
      overlayContainer = oc;
    })();
  }

  function createTestComponent(component: Type<DropdownTest>) {
    fixture = TestBed.createComponent(component);
    fixture.detectChanges();
    testInstance = fixture.componentInstance;
    dropdownInstance = testInstance.dropdown;
    trigger = fixture.nativeElement.querySelector('.nx-dropdown__container') as HTMLDivElement;
    renderedResult = fixture.nativeElement.querySelector(
      '.nx-dropdown__rendered',
    ) as HTMLDivElement;
    dropdownElement = fixture.debugElement.query(By.css('nx-dropdown')).nativeElement;
  }

  afterEach(() => {
    overlayContainer.ngOnDestroy();
  });

  function openDropdownByClick() {
    trigger.click();
    fixture.detectChanges();
    flush();
  }

  function openDropdownByKeyboard() {
    dispatchKeyboardEvent(dropdownElement, 'keydown', ENTER);
    fixture.detectChanges();
    flush();
  }

  function clickOnBackdrop() {
    getBackdrop().click();
    fixture.detectChanges();
    flush();
  }

  function getDropdown() {
    return overlayContainer.getContainerElement().querySelector('.nx-dropdown__panel');
  }

  function getOverlayPane() {
    return overlayContainer.getContainerElement().querySelector('.cdk-overlay-pane') as HTMLElement;
  }

  function getBackdrop() {
    return overlayContainer
      .getContainerElement()
      .querySelector('.cdk-overlay-backdrop') as HTMLDivElement;
  }

  function getDropdownItems(): NodeListOf<Element> {
    return overlayContainer
      .getContainerElement()
      .querySelectorAll('.nx-dropdown-results__option-label');
  }

  function getVisibleItems(): NodeListOf<Element> {
    return overlayContainer
      .getContainerElement()
      .querySelectorAll('nx-dropdown-item:not(.nx-hidden)');
  }

  function getMultiselectCheckboxesElements(): HTMLElement[] {
    return Array.from(overlayContainer.getContainerElement().querySelectorAll('.nx-checkbox'));
  }

  function getMultiselectCheckboxes(): HTMLInputElement[] {
    return Array.from(
      overlayContainer.getContainerElement().querySelectorAll('.nx-checkbox__input'),
    ).map((item) => item as HTMLInputElement);
  }

  function getMultiselectCheckboxeStates(): boolean[] {
    return getMultiselectCheckboxes().map((input) => input.checked);
  }

  function getFilterInput(): HTMLInputElement {
    return overlayContainer
      .getContainerElement()
      .querySelector('.nx-dropdown__filter-input') as HTMLInputElement;
  }

  function clickOnItem(index: number) {
    const items: NodeListOf<Element> = getDropdownItems();
    (items.item(index) as HTMLDivElement).click();
    fixture.detectChanges();
    flush();
  }

  function getNotificationInfo(): HTMLElement {
    return fixture.nativeElement.querySelector('.c-notification--info');
  }

  function getNotificationError(): HTMLElement {
    return fixture.nativeElement.querySelector('.c-notification--error');
  }

  function getDropdownGroups(): NodeListOf<Element> {
    return overlayContainer.getContainerElement().querySelectorAll('.nx-dropdown-results__group');
  }

  function expectDropdownOpen() {
    expect(getDropdown()).toBeTruthy();
  }

  function expectDropdownClose() {
    expect(getDropdown()).toBeFalsy();
  }

  /** Records the filter input's `aria-activedescendant` each time it receives focus. */
  function recordActiveDescendantOnFilterFocus() {
    const values: (string | null)[] = [];
    const listener = (event: FocusEvent) => {
      const target = event.target as HTMLElement;
      if (target.classList.contains('nx-dropdown__filter-input')) {
        values.push(target.getAttribute('aria-activedescendant'));
      }
    };
    document.addEventListener('focusin', listener, true);
    onTestFinished(() => document.removeEventListener('focusin', listener, true));
    return values;
  }

  function expectItemsHighlighted(highlightedIndexes: number[]) {
    let check = true;

    testInstance.dropdownItems.forEach(
      (
        item: {
          isActive(): boolean;
        },
        itemIndex: number,
      ) => {
        if (highlightedIndexes.includes(itemIndex) && !item.isActive()) {
          check = false;
        }
        if (!highlightedIndexes.includes(itemIndex) && item.isActive()) {
          check = false;
        }
      },
    );
    expect(check).toBe(true);
  }

  function expectItemsHighlightedOnFilter(activeItem: Element) {
    let check = true;
    const activeItems = testInstance.dropdownItems.filter((item: { isActive(): boolean }) =>
      item.isActive(),
    );

    // don't allow more than one active item
    if (activeItems.length > 1) {
      check = false;
    }

    // the active item in the view and internally should be the same
    if (activeItem.textContent!.trim() !== activeItems[0].viewValue) {
      check = false;
    }

    expect(check).toBe(true);
  }

  describe('basic dropdown', () => {
    beforeEach(fakeAsync(() => {
      configureNxDropdownTestingModule([
        SimpleDropdownComponent,
        DynamicDropdownComponent,
        CustomClosedLabelComponent,
        ReactiveDropdownUpdateOnBlurComponent,
        IntlOverrideDropdown,
        OverlayFallbackOriginDropdownComponent,
        DeferredTestComponent,
      ]);
    }));

    it('should open the dropdown by click and close it by click on the backdrop', fakeAsync(() => {
      createTestComponent(SimpleDropdownComponent);
      openDropdownByClick();
      const panelBody = getDropdown()?.querySelector('.nx-dropdown__panel-body');
      expect(panelBody).not.toHaveClass('keyboard-focused');

      expectDropdownOpen();
      clickOnBackdrop();
      expectDropdownClose();
    }));

    it('should add a class to the form field', fakeAsync(() => {
      createTestComponent(SimpleDropdownComponent);
      fixture.detectChanges();
      tick();
      const formField = fixture.debugElement.query(By.css('.nx-formfield')).nativeElement;
      expect(formField).toHaveClass('nx-formfield--type-nx-dropdown');
    }));

    it('should not float label', () => {
      createTestComponent(SimpleDropdownComponent);
      expect(dropdownInstance.shouldLabelFloat).toBe(false);
    });

    it('should float label on focus', fakeAsync(() => {
      createTestComponent(SimpleDropdownComponent);
      const hostElement: HTMLElement = fixture.nativeElement.querySelector('nx-dropdown');
      hostElement.focus();
      fixture.detectChanges();
      tick();
      flush();
      expect(dropdownInstance.shouldLabelFloat).toBe(true);
    }));

    it('should not point the formfield label at the non-labelable dropdown', () => {
      createTestComponent(SimpleDropdownComponent);

      expect(fixture.nativeElement.querySelector('.nx-formfield__label').hasAttribute('for')).toBe(
        false,
      );
    });

    // `<label for>` cannot reach the host, since the id sits on the nx-dropdown element.
    // A mouse user can do nothing with a focused dropdown, so the label opens it as well.
    it('should open the panel when the floated label is clicked', fakeAsync(() => {
      createTestComponent(SimpleDropdownComponent);
      const formfield = fixture.debugElement.query(By.css('nx-formfield'))
        .componentInstance as NxFormfieldComponent;
      formfield.floatLabel = 'always';
      fixture.detectChanges();
      tick();

      fixture.nativeElement.querySelector('.nx-formfield__label').click();
      fixture.detectChanges();
      tick();
      flush();

      expectDropdownOpen();
      // The label is a mouse interaction, so the panel must not show the keyboard focus ring.
      expect(getDropdown()?.querySelector('.nx-dropdown__panel-body')).not.toHaveClass(
        'keyboard-focused',
      );
    }));

    it('should only focus a readonly dropdown when its label is clicked', fakeAsync(() => {
      createTestComponent(SimpleDropdownComponent);
      const formfield = fixture.debugElement.query(By.css('nx-formfield'))
        .componentInstance as NxFormfieldComponent;
      formfield.floatLabel = 'always';
      dropdownInstance.readonly = true;
      fixture.detectChanges();
      tick();

      fixture.nativeElement.querySelector('.nx-formfield__label').click();
      fixture.detectChanges();
      tick();
      flush();

      expect(_getFocusedElementPierceShadowDom()).toBe(dropdownElement);
      expectDropdownClose();
    }));

    it('should restore focus to the host element', fakeAsync(() => {
      createTestComponent(SimpleDropdownComponent);
      openDropdownByClick();
      clickOnBackdrop();
      const dropdown = fixture.debugElement.nativeElement.querySelector('nx-dropdown');
      expect(_getFocusedElementPierceShadowDom(), 'Expected host element to be focused.').toBe(
        dropdown,
      );
    }));

    it('should float label on opening overlay', fakeAsync(() => {
      createTestComponent(SimpleDropdownComponent);
      openDropdownByClick();
      fixture.detectChanges();
      tick();
      expect(dropdownInstance.shouldLabelFloat).toBe(true);
    }));

    it('should use formfield label as the overlay label', fakeAsync(() => {
      createTestComponent(SimpleDropdownComponent);
      openDropdownByClick();
      fixture.detectChanges();
      tick();

      const overlayLabel = overlayContainer
        .getContainerElement()
        .querySelector('.nx-dropdown__panel-header');
      expect(overlayLabel!.textContent!.trim()).toBe('Car brand');
    }));

    it('should be possible to override the overlay label', fakeAsync(() => {
      createTestComponent(SimpleDropdownComponent);
      (testInstance as SimpleDropdownComponent).overlayLabel = 'My custom label';
      fixture.detectChanges();
      tick();
      openDropdownByClick();
      fixture.detectChanges();
      tick();

      const overlayLabel = overlayContainer
        .getContainerElement()
        .querySelector('.nx-dropdown__panel-header');
      expect(overlayLabel!.textContent!.trim()).toBe('My custom label');
    }));

    it('should name the filter input with the formfield label', fakeAsync(() => {
      createTestComponent(SimpleDropdownComponent);
      testInstance.showFilter = true;
      fixture.detectChanges();
      openDropdownByClick();

      const filterInput = getFilterInput();
      expect(filterInput.getAttribute('aria-label')).toBe('Car brand');
      expect(filterInput.hasAttribute('aria-labelledby')).toBe(false);
    }));

    it('should show the correct label for truthy and falsy values', fakeAsync(() => {
      createTestComponent(DynamicDropdownComponent);
      testInstance.items = [{ value: '0' }, { value: '1' }, { value: 'true' }, { value: 'false' }];
      fixture.detectChanges();
      openDropdownByClick();
      clickOnItem(0);
      fixture.detectChanges();
      flush();
      expect(renderedResult.textContent).toBe('0');
      expect(dropdownInstance.shouldLabelFloat).toBe(true);

      openDropdownByClick();
      clickOnItem(1);
      expect(renderedResult.textContent).toBe('1');
      expect(dropdownInstance.shouldLabelFloat).toBe(true);

      openDropdownByClick();
      clickOnItem(2);
      expect(renderedResult.textContent).toBe('true');
      expect(dropdownInstance.shouldLabelFloat).toBe(true);

      openDropdownByClick();
      clickOnItem(3);
      expect(renderedResult.textContent).toBe('false');
      expect(dropdownInstance.shouldLabelFloat).toBe(true);
    }));

    it('should create when the items are built in a ngFor loop', fakeAsync(() => {
      createTestComponent(DynamicDropdownComponent);
      flush();
      fixture.detectChanges();
      tick();
      expect(testInstance).toBeTruthy();
      expect(renderedResult.textContent).toBe('BMW');
    }));

    it('should not render checkboxes in singleselect mode in the dropdown', fakeAsync(() => {
      createTestComponent(SimpleDropdownComponent);
      openDropdownByClick();
      fixture.detectChanges();
      tick();
      expect(getMultiselectCheckboxesElements()).toHaveLength(0);
    }));

    it('should not throw if triggerValue accessed with no selected value', fakeAsync(() => {
      createTestComponent(SimpleDropdownComponent);
      fixture.detectChanges();
      tick();
      expect(() => fixture.componentInstance.dropdown.triggerValue).not.toThrow();
    }));

    it('should display the custom element as dropdown label', fakeAsync(() => {
      createTestComponent(CustomClosedLabelComponent);
      flush();
      fixture.detectChanges();
      flush();
      const customElement = renderedResult.querySelector('i');
      expect(customElement).toBeTruthy();
      expect(customElement!.textContent).toBe('BMW');
    }));

    it('should display the correct trigger value with nxValue options', fakeAsync(() => {
      createTestComponent(DynamicDropdownComponent);
      testInstance.items = [
        { value: 'BMW', label: undefined },
        { value: 'Audi', label: undefined },
      ];
      fixture.detectChanges();
      openDropdownByClick();
      clickOnItem(1);
      expect(fixture.componentInstance.dropdown.triggerValue).toBe('Audi');
      expect(renderedResult.textContent).toBe('Audi');
    }));

    it('should display the items in the dropdown correctly without content projection', fakeAsync(() => {
      createTestComponent(DynamicDropdownComponent);
      testInstance.items = [
        { value: 'BMW', label: undefined },
        { value: 'Audi', label: undefined },
      ];
      fixture.detectChanges();
      openDropdownByClick();
      const items: NodeListOf<Element> = getDropdownItems();
      expect(items.item(0).textContent!.trim()).toBe('BMW');
      expect(items.item(1).textContent!.trim()).toBe('Audi');
    }));

    it('should update the trigger when the selected option label is changed', fakeAsync(() => {
      createTestComponent(DynamicDropdownComponent);
      testInstance.items[0].label = 'BMW';
      fixture.detectChanges();
      flush();
      fixture.detectChanges();
      expect(trigger.textContent!.trim()).toBe('BMW');

      testInstance.items[0].label = 'BayMoWerk';
      fixture.detectChanges();
      flush();
      fixture.detectChanges();
      expect(trigger.textContent!.trim()).toBe('BayMoWerk');
    }));

    it('should go into error state when error state matcher is true', fakeAsync(() => {
      createTestComponent(DynamicDropdownComponent);
      fixture.detectChanges();
      const spy = vi.fn();
      const stateChangesSubscription = dropdownInstance.stateChanges.subscribe(spy);
      // quick hack to replace the default matcher without any large
      // TestBed magic

      (dropdownInstance['_errorStateMatcher'] as any) = { isErrorState: () => true }; // workaround: accessing private class member
      fixture.detectChanges();
      flush();
      expect(dropdownInstance.errorState).toBe(true);
      expect(spy).toHaveBeenCalled();

      stateChangesSubscription.unsubscribe();
    }));

    it('should update the item label when projected content is deferred', fakeAsync(() => {
      TestBed.resetTestingModule()
        .configureTestingModule({
          imports: [
            CommonModule,
            OverlayModule,
            NxDropdownModule,
            FormsModule,
            ReactiveFormsModule,
            NxFormfieldModule,
            DeferredTestComponent,
          ],
        })
        .compileComponents();

      inject([OverlayContainer], (oc: OverlayContainer) => {
        overlayContainer = oc;
      })();

      createTestComponent(DeferredTestComponent);

      trigger.click();
      fixture.detectChanges();

      let items: NodeListOf<Element> = getDropdownItems();
      expect(items.item(0).textContent!.trim()).toBe('value');

      tick(100);
      fixture.detectChanges();

      items = getDropdownItems();

      expect(items.item(0).textContent!.trim()).toBe('deferred label');
    }));

    it('should display the items in the dropdown correctly for content projection', fakeAsync(() => {
      createTestComponent(SimpleDropdownComponent);
      openDropdownByClick();

      const items: NodeListOf<Element> = getDropdownItems();
      expect(items.item(0).textContent!.trim()).toBe('B');
      expect(items.item(1).textContent!.trim()).toBe('A');
      expect(items.item(2).textContent!.trim()).toBe('V');
      expect(items.item(3).textContent!.trim()).toBe('M');

      clickOnItem(2);

      flush();
      expect(fixture.componentInstance.dropdown.triggerValue).toBe('V');
      expect(renderedResult.textContent).toBe('V');
    }));

    it('should trigger valueChange if you select a new value', fakeAsync(() => {
      createTestComponent(SimpleDropdownComponent);

      openDropdownByClick();

      let changed = false;
      dropdownInstance.valueChange.subscribe(() => {
        changed = true;
      });

      clickOnItem(0);
      expect(changed).toBeTruthy();

      // if you select the same value twice, there should no event be triggered
      changed = false;
      openDropdownByClick();
      clickOnItem(0);
      expect(changed).toBeFalsy();
    }));

    it('should trigger touched event on open and close the dropdown without selecting element', fakeAsync(() => {
      createTestComponent(SimpleDropdownComponent);
      let touched = false;
      dropdownInstance.registerOnTouched(() => {
        touched = true;
      });
      openDropdownByClick();
      expect(touched).toBeFalsy();
      clickOnBackdrop();
      expect(touched).toBeTruthy();
    }));

    it('should trigger touched event on open and close the dropdown with selecting element', fakeAsync(() => {
      createTestComponent(SimpleDropdownComponent);
      let touched = false;
      dropdownInstance.registerOnTouched(() => {
        touched = true;
      });
      openDropdownByClick();
      expect(touched).toBeFalsy();
      clickOnItem(0);
      expect(touched).toBeTruthy();
    }));

    it('should should select the value by clicking on a dropdown item and close the dropdown', fakeAsync(() => {
      createTestComponent(SimpleDropdownComponent);
      openDropdownByClick();

      const items: NodeListOf<Element> = getDropdownItems();
      (items.item(0) as HTMLDivElement).click();
      fixture.detectChanges();
      flush();

      expectDropdownClose();
      expect(dropdownInstance.value).toBe('BMW');
    }));

    it('overlay should have same min width as the formfield', fakeAsync(() => {
      createTestComponent(SimpleDropdownComponent);
      const formfieldElement = fixture.debugElement.query(By.css('nx-formfield')).nativeElement;
      formfieldElement.style.width = '400px';
      openDropdownByClick();

      expect(getOverlayPane()!.clientWidth).toBe(400);
    }));

    it('should not autofill monitor dropdown', () => {
      createTestComponent(SimpleDropdownComponent);
      const autofillTriggerEvent: any = createFakeEvent('animationstart');
      autofillTriggerEvent.animationName = 'cdk-text-field-autofill-start';
      // Dispatch an "animationstart" event on the input to trigger the
      // autofill monitor.
      dropdownElement.dispatchEvent(autofillTriggerEvent);
      expect(dropdownElement).not.toHaveClass('cdk-text-field-autofilled');
    });

    it('should be able to override the scroll strategy in parent injector', () => {
      TestBed.resetTestingModule()
        .configureTestingModule({
          imports: [SimpleDropdownComponent, NxDropdownModule, NxFormfieldModule],
          providers: [
            {
              provide: NX_DROPDOWN_SCROLL_STRATEGY,
              useFactory: () => fakeScrollStrategyFunction,
            },
          ],
        })
        .compileComponents();
      createTestComponent(SimpleDropdownComponent);
      expect((testInstance as SimpleDropdownComponent).scrollStrategy).toBe(
        fakeScrollStrategyFunction,
      );
    });

    it('should enable virtual scroll globally via DROPDOWN_DEFAULT_OPTIONS', fakeAsync(() => {
      TestBed.resetTestingModule()
        .configureTestingModule({
          imports: [SimpleDropdownComponent, NxDropdownModule, NxFormfieldModule],
          providers: [
            {
              provide: DROPDOWN_DEFAULT_OPTIONS,
              useValue: { virtualScroll: true },
            },
          ],
        })
        .compileComponents();
      createTestComponent(SimpleDropdownComponent);
      expect(dropdownInstance.virtualScroll()).toBe(true);
    }));
  });

  describe('with placeholder', () => {
    beforeEach(fakeAsync(() => {
      configureNxDropdownTestingModule([DynamicDropdownComponent]);
    }));

    it('should show placeholder', () => {
      createTestComponent(DynamicDropdownComponent);
      expect(renderedResult.textContent).toBe('Choose a car');
    });

    it('should not show placeholder when item is selected', fakeAsync(() => {
      createTestComponent(DynamicDropdownComponent);
      openDropdownByClick();
      clickOnItem(0);
      fixture.detectChanges();
      flush();
      expect(renderedResult.textContent).toBe('BMW');
    }));

    it('should show placeholder when selection is reset', fakeAsync(() => {
      createTestComponent(DynamicDropdownComponent);
      tick();
      expect(fixture.nativeElement.querySelector('.nx-dropdown__rendered')).not.toBe(
        'Choose a car',
      );
      testInstance.selected = '';
      fixture.detectChanges();
      tick();
      fixture.detectChanges();
      tick();
      expect(renderedResult.textContent).toBe('Choose a car');
    }));
  });

  describe('in form field with outline', () => {
    beforeEach(fakeAsync(() => {
      configureNxDropdownTestingModule([DropdownInOutlineFieldComponent]);
      createTestComponent(DropdownInOutlineFieldComponent);
      openDropdownByClick();
      fixture.detectChanges();
      tick();
      fixture.detectChanges();
      tick(500);
      flush();
    }));

    it('should adapt to the outline style of the formfield', fakeAsync(() => {
      const dropdownOverlayDiv = getDropdown();
      expect(dropdownOverlayDiv).toHaveClass('nx-dropdown__panel--in-outline-field');
    }));

    it('should name the filter input with the formfield label', fakeAsync(() => {
      testInstance.showFilter = true;
      fixture.detectChanges();

      const filterInput = getFilterInput();
      expect(filterInput.hasAttribute('aria-label')).toBe(false);
      expect(filterInput.getAttribute('aria-labelledby')).toBe(testInstance.formfield.labelId);
    }));

    it('should name the filter input with overlayLabel without showing the panel header', fakeAsync(() => {
      const outlineInstance = testInstance as DropdownInOutlineFieldComponent;
      outlineInstance.showFilter = true;
      outlineInstance.overlayLabel = 'Area code';
      outlineInstance.ariaLabelledBy = '';
      fixture.detectChanges();

      const filterInput = getFilterInput();
      expect(filterInput.getAttribute('aria-label')).toBe('Area code');
      expect(filterInput.hasAttribute('aria-labelledby')).toBe(false);
      expect(
        overlayContainer.getContainerElement().querySelector('.nx-dropdown__panel-header'),
      ).toBeNull();
    }));
  });

  describe('overlay width with long option label', () => {
    beforeEach(fakeAsync(() => {
      configureNxDropdownTestingModule([LongOptionLabelDropdownComponent]);
      createTestComponent(LongOptionLabelDropdownComponent);
      dropdownElement.style.width = '200px';
    }));

    it('should map panelMinWidth "none" to panelGrow true if panelGrow has not been set', fakeAsync(() => {
      testInstance.panelMinWidth = 'none';
      fixture.detectChanges();
      openDropdownByClick();
      expect(dropdownInstance.panelGrow).toBe(true);
    }));

    it('should map panelMinWidth "trigger" to panelGrow true if panelGrow has not been set', fakeAsync(() => {
      testInstance.panelMinWidth = 'trigger';
      fixture.detectChanges();
      openDropdownByClick();
      expect(dropdownInstance.panelGrow).toBe(true);
    }));
  });

  describe('ignoreItemTruncation', () => {
    beforeEach(fakeAsync(() => {
      configureNxDropdownTestingModule([ignoreItemTruncationDropdownComponent]);
      createTestComponent(ignoreItemTruncationDropdownComponent);
      dropdownElement.style.width = '200px';
    }));

    it('should map ignoreItemTruncation to panelGrow if panelGrow has not been set', fakeAsync(() => {
      testInstance.ignoreItemTruncation = true;
      fixture.detectChanges();
      openDropdownByClick();
      fixture.detectChanges();
      expect(dropdownInstance.panelGrow).toBe(true);
    }));

    it('should be larger than the trigger if ignoreItemTruncation is set to true', fakeAsync(() => {
      testInstance.ignoreItemTruncation = true;
      fixture.detectChanges();
      openDropdownByClick();
      fixture.detectChanges();
      expect(getOverlayPane()!.clientWidth).toBeGreaterThan(trigger.clientWidth);
    }));
  });

  describe('overlay width with long option label and panelGrow', () => {
    beforeEach(fakeAsync(() => {
      configureNxDropdownTestingModule([LongOptionLabelPanelgrowDropdownComponent]);
      createTestComponent(LongOptionLabelPanelgrowDropdownComponent);
      dropdownElement.style.width = '200px';
    }));

    it('should not map panelMinWidth to panelGrow if panelGrow has been set', fakeAsync(() => {
      testInstance.panelGrow = false;
      testInstance.panelMinWidth = 'trigger';
      fixture.detectChanges();
      openDropdownByClick();
      expect(dropdownInstance.panelGrow).toBe(false);
    }));

    it('should have the width of the trigger if panelGrow is set to false', fakeAsync(() => {
      testInstance.panelGrow = false;
      fixture.detectChanges();
      openDropdownByClick();
      fixture.detectChanges();
      flush();
      expect(getDropdown()!.clientWidth).toBe(200);
    }));

    it('should not have a min width if panelgrow is set to false', fakeAsync(() => {
      testInstance.panelGrow = false;
      fixture.detectChanges();
      openDropdownByClick();
      fixture.detectChanges();
      expect(getOverlayPane()!.style.minWidth).toBeFalsy();
    }));

    it('should have a width if panelgrow is set to false', fakeAsync(() => {
      testInstance.panelGrow = false;
      fixture.detectChanges();
      openDropdownByClick();
      fixture.detectChanges();
      expect(getOverlayPane()!.style.width).toBeTruthy();
    }));

    it('should have a min width if panelgrow is set to true', fakeAsync(() => {
      testInstance.panelGrow = true;
      fixture.detectChanges();
      openDropdownByClick();
      fixture.detectChanges();
      expect(getOverlayPane()!.style.minWidth).toBeTruthy();
    }));

    it('should not have a width if panelgrow is set to true', fakeAsync(() => {
      testInstance.panelGrow = true;
      fixture.detectChanges();
      openDropdownByClick();
      fixture.detectChanges();
      expect(getOverlayPane()!.style.width).toBeFalsy();
    }));

    it('should be larger than the trigger if panelGrow is set to true', fakeAsync(() => {
      testInstance.panelGrow = true;
      fixture.detectChanges();
      openDropdownByClick();
      fixture.detectChanges();
      expect(getOverlayPane()!.clientWidth).toBeGreaterThan(trigger.clientWidth);
    }));

    it('should have a max width when panelMaxWidth is set', fakeAsync(() => {
      testInstance.panelGrow = true;
      testInstance.panelMaxWidth = '400px';
      fixture.detectChanges();
      openDropdownByClick();
      fixture.detectChanges();
      expect(getOverlayPane()!.clientWidth).toBe(400);
    }));
  });

  describe('with overlayFallbackOrigin', () => {
    beforeEach(fakeAsync(() => {
      configureNxDropdownTestingModule([OverlayFallbackOriginDropdownComponent]);
      createTestComponent(OverlayFallbackOriginDropdownComponent);
    }));

    it('should use overlayFallbackOrigin as origin', fakeAsync(() => {
      const formfieldElement = fixture.debugElement.query(By.css('nx-formfield')).nativeElement;
      formfieldElement.style.width = '600px';
      dropdownElement.style.width = '400px';
      testInstance.panelGrow = false;
      fixture.detectChanges();
      openDropdownByClick();
      fixture.detectChanges();
      flush();
      expect(getOverlayPane()!.clientWidth).toBe(400);
    }));
  });

  describe('without overlayFallbackOrigin', () => {
    beforeEach(fakeAsync(() => {
      configureNxDropdownTestingModule([SimpleDropdownComponent]);
      createTestComponent(SimpleDropdownComponent);
    }));

    it('should use formfield as origin', fakeAsync(() => {
      const formfieldElement = fixture.debugElement.query(By.css('nx-formfield')).nativeElement;
      formfieldElement.style.width = '600px';
      dropdownElement.style.width = '400px';
      testInstance.panelGrow = false;
      fixture.detectChanges();
      openDropdownByClick();
      fixture.detectChanges();
      flush();
      expect(getOverlayPane()!.clientWidth).toBe(600);
    }));
  });

  describe('with scrolling', () => {
    beforeEach(fakeAsync(() => {
      configureNxDropdownTestingModule([ScrollingTestComponent]);
    }));

    it('should scroll the selected item in the middle of the panel on dropdown opening', fakeAsync(() => {
      createTestComponent(ScrollingTestComponent);
      openDropdownByKeyboard();
      flush();
      fixture.detectChanges();
      tick(1);

      const panelBodyEl = dropdownInstance.panelBody!.nativeElement as HTMLElement;
      const selectedItem = Array.from(panelBodyEl.querySelectorAll('nx-dropdown-item')).find((i) =>
        i.classList.contains('nx-selected'),
      ) as HTMLElement;

      const expectedScrollTop = Math.round(
        selectedItem.offsetTop - (panelBodyEl.clientHeight - selectedItem.offsetHeight) / 2,
      );

      expect(panelBodyEl.scrollTop).toBe(expectedScrollTop);
    }));

    it('should scroll the selected item in the middle of the panel on dropdown change', fakeAsync(() => {
      createTestComponent(ScrollingTestComponent);
      openDropdownByClick();
      flush();
      fixture.detectChanges();
      tick(1);

      const panelBodyEl = dropdownInstance.panelBody!.nativeElement as HTMLElement;
      const selectedItem = Array.from(panelBodyEl.querySelectorAll('nx-dropdown-item')).find((i) =>
        i.classList.contains('nx-selected'),
      ) as HTMLElement;

      const expectedScrollTop = Math.round(
        selectedItem.offsetTop - (panelBodyEl.clientHeight - selectedItem.offsetHeight) / 2,
      );

      expect(panelBodyEl.scrollTop).toBe(expectedScrollTop);
    }));
  });

  describe('multiselect dropdown', () => {
    beforeEach(fakeAsync(() => {
      configureNxDropdownTestingModule([
        MultiSelectDropdownComponent,
        MultiselectReactiveBinding,
        MultiSelectDropdownContentProjectionComponent,
        MultiSelectDropdownRenderFunctionComponent,
      ]);
    }));

    it('should render checkboxes in multiselect mode in the dropdown', fakeAsync(() => {
      createTestComponent(MultiSelectDropdownComponent);
      openDropdownByClick();
      expect(getMultiselectCheckboxesElements()).toHaveLength(4);
    }));

    it('should not close the dropdown if a element is selected in multiselect', fakeAsync(() => {
      createTestComponent(MultiSelectDropdownComponent);
      openDropdownByClick();
      clickOnItem(0);
      expect(getDropdown()).toBeTruthy();
    }));

    it('should not check the checkboxes in multiselect if nothing is selected', fakeAsync(() => {
      createTestComponent(MultiSelectDropdownComponent);
      openDropdownByClick();
      getMultiselectCheckboxeStates().forEach((state) => expect(state).toBeFalsy());
    }));

    it('should select and deselect the checkboxes correctly in multiselect', fakeAsync(() => {
      createTestComponent(MultiSelectDropdownComponent);
      openDropdownByClick();

      clickOnItem(0);
      expect(getMultiselectCheckboxeStates()).toEqual([true, false, false, false]);

      clickOnItem(0);
      expect(getMultiselectCheckboxeStates()).toEqual([false, false, false, false]);
    }));

    it('should render the selected values correctly in multiselect for default rendering', fakeAsync(() => {
      createTestComponent(MultiSelectDropdownComponent);
      openDropdownByClick();

      clickOnItem(0);
      clickOnItem(1);
      getBackdrop().click();
      flush();

      expect(fixture.componentInstance.dropdown.triggerValue).toBe('BMW, Audi');
      expect(renderedResult.textContent).toBe('BMW, Audi');
    }));

    it('should support binding in reactive forms for multiselect', fakeAsync(() => {
      createTestComponent(MultiselectReactiveBinding);
      openDropdownByClick();
      clickOnItem(3);
      expect((testInstance as MultiselectReactiveBinding).testForm.controls.dropdown.value).toEqual(
        ['Audi'],
      );
      clickOnItem(0);
      expect((testInstance as MultiselectReactiveBinding).testForm.controls.dropdown.value).toEqual(
        ['BMW', 'Audi'],
      );
    }));

    it('should render the selected values correctly in multiselect for content projection', fakeAsync(() => {
      createTestComponent(MultiSelectDropdownContentProjectionComponent);
      openDropdownByClick();

      clickOnItem(0);
      clickOnItem(1);
      getBackdrop().click();
      flush();

      expect(fixture.componentInstance.dropdown.triggerValue).toBe('B, A');
      expect(renderedResult.textContent).toBe('B, A');
    }));

    it('should render the selected values correctly in multiselect for custom rendering', fakeAsync(() => {
      createTestComponent(MultiSelectDropdownRenderFunctionComponent);
      openDropdownByClick();

      clickOnItem(0);
      clickOnItem(1);
      getBackdrop().click();
      flush();

      expect(fixture.componentInstance.dropdown.triggerValue).toBe('BMW, AUDI');
      expect(renderedResult.textContent).toBe('BMW, AUDI');
    }));
  });

  describe('filter dropdown', () => {
    beforeEach(fakeAsync(() => {
      configureNxDropdownTestingModule([
        FilterDropdownComponent,
        CustomFilterDropdownComponent,
        FilterDropdownNoLabelComponent,
      ]);
    }));

    it('should not carry aria-activedescendant over to the filter input on reopen', fakeAsync(() => {
      createTestComponent(FilterDropdownComponent);
      const atFocus = recordActiveDescendantOnFilterFocus();

      openDropdownByClick();
      clickOnBackdrop();
      openDropdownByClick();

      expect(atFocus).toEqual([null, null]);
    }));

    it('should have aria-expanded on filter input', fakeAsync(() => {
      createTestComponent(FilterDropdownComponent);
      openDropdownByClick();

      const filterInput = getFilterInput();
      expect(filterInput.getAttribute('aria-expanded')).toBe('true');
    }));

    it('should handle filtering correctly', fakeAsync(() => {
      createTestComponent(FilterDropdownComponent);
      openDropdownByClick();
      expectDropdownOpen();

      const filterInput = getFilterInput();
      expect(filterInput).toBeTruthy();

      let items: NodeListOf<Element> = getVisibleItems();
      expect(items).toHaveLength(5);

      filterInput.value = 'G';
      dispatchFakeEvent(filterInput, 'input');
      fixture.detectChanges();

      items = getVisibleItems();
      expect(items).toHaveLength(1);
      expect(items.item(0).textContent!.trim()).toBe('Germany');

      filterInput.value = '';
      dispatchFakeEvent(filterInput, 'input');
      fixture.detectChanges();

      items = getVisibleItems();
      expect(items).toHaveLength(5);
    }));

    it('should pass explicit label provided by user', fakeAsync(() => {
      createTestComponent(FilterDropdownComponent);
      // `filterFn` is a getter/setter pair, and `vi.spyOn` mistakes the getter for Vite's
      // SSR wrapper and invokes it unbound. Assign the mock through the setter instead.
      const filterFn = vi.fn().mockName('filterFn');
      dropdownInstance.filterFn = filterFn;
      openDropdownByClick();
      const filterInput = getFilterInput();
      filterInput.value = 'Ge';
      dispatchFakeEvent(filterInput, 'input');
      fixture.detectChanges();
      expect(filterFn).toHaveBeenCalledWith('Ge', 'Germany');
    }));

    it('should pass formatted value if no label is given', fakeAsync(() => {
      createTestComponent(FilterDropdownNoLabelComponent);
      // `filterFn` is a getter/setter pair, and `vi.spyOn` mistakes the getter for Vite's
      // SSR wrapper and invokes it unbound. Assign the mock through the setter instead.
      const filterFn = vi.fn().mockName('filterFn');
      dropdownInstance.filterFn = filterFn;
      openDropdownByClick();
      const filterInput = getFilterInput();
      filterInput.value = 'Ge';
      dispatchFakeEvent(filterInput, 'input');
      fixture.detectChanges();
      expect(filterFn).toHaveBeenCalledWith('Ge', 'DE');
    }));

    it('should focus filterInput after dropdown is opened', fakeAsync(() => {
      createTestComponent(FilterDropdownComponent);
      openDropdownByClick();
      const filterInput = getFilterInput();
      expect(_getFocusedElementPierceShadowDom()).toBe(filterInput);
    }));

    it('should not throw when selected value is hidden by filter', fakeAsync(() => {
      createTestComponent(FilterDropdownComponent);
      openDropdownByClick();
      clickOnItem(1);
      openDropdownByClick();

      const filterInput = getFilterInput();
      expect(() => {
        filterInput.value = 'G';
        dispatchFakeEvent(filterInput, 'input');
        fixture.detectChanges();
        flush();
      }).not.toThrow();
    }));

    it('should emit visible items on filter change', fakeAsync(() => {
      createTestComponent(FilterDropdownComponent);
      openDropdownByClick();
      const instance = testInstance as FilterDropdownComponent;
      vi.spyOn(instance, 'filterResultChanged').mockReturnValue(undefined);
      const filterInput = getFilterInput();
      expect(_getFocusedElementPierceShadowDom()).toBe(filterInput);
      filterInput.value = 'i';
      dispatchFakeEvent(filterInput, 'input');
      fixture.detectChanges();
      flush();
      const visibleItems = instance.dropdownItems.filter((item: { _hidden: any }) => !item._hidden);
      expect(visibleItems).toHaveLength(2);
      expect(instance.filterResultChanged).toHaveBeenCalledWith(visibleItems);
    }));

    it('should reset hidden states after dropdown is closed', fakeAsync(() => {
      createTestComponent(FilterDropdownComponent);
      openDropdownByClick();
      const filterInput = getFilterInput();
      filterInput.value = 'asdf';
      dispatchFakeEvent(filterInput, 'input');
      fixture.detectChanges();
      flush();
      let visibleItems = getVisibleItems();
      expect(visibleItems).toHaveLength(0);
      clickOnBackdrop();
      openDropdownByClick();
      visibleItems = getVisibleItems();
      expect(visibleItems.length).toBe(fixture.componentInstance.dropdownItems.length);
    }));

    it('should support custom filter functions', fakeAsync(() => {
      // custom function filters by start of string
      createTestComponent(CustomFilterDropdownComponent);
      openDropdownByClick();
      const filterInput = getFilterInput();
      filterInput.value = 'MW';
      dispatchFakeEvent(filterInput, 'input');
      fixture.detectChanges();
      let visibleItems = getVisibleItems();
      expect(visibleItems).toHaveLength(0);
      filterInput.value = 'BM';
      dispatchFakeEvent(filterInput, 'input');
      fixture.detectChanges();
      visibleItems = getVisibleItems();
      flush();
      expect(visibleItems).toHaveLength(1);
      expect(visibleItems[0].textContent!.trim()).toBe('BMW');
    }));

    it('should set filter input type if filterInputType is present', fakeAsync(() => {
      createTestComponent(FilterDropdownComponent);
      openDropdownByClick();
      dropdownInstance.filterInputType = 'tel';
      fixture.detectChanges();
      const filterInput = getFilterInput();

      expect(filterInput.getAttribute('type')).toBe('tel');
    }));

    it('should be text type by default for filter input', fakeAsync(() => {
      createTestComponent(FilterDropdownComponent);
      openDropdownByClick();
      const filterInput = getFilterInput();

      expect(filterInput.getAttribute('type')).toBe('text');
    }));

    it('should filter space', fakeAsync(() => {
      createTestComponent(FilterDropdownComponent);
      openDropdownByClick();

      const dropdownOverlayDiv = getDropdown();
      const filterInput = getFilterInput();
      filterInput.value = ' ';
      // simulate the users keypress to see if the dropdown closes (it shouldn't)
      dispatchKeyboardEvent(filterInput, 'keydown', SPACE);
      dispatchFakeEvent(filterInput, 'input');
      fixture.detectChanges();
      flush();
      tick(300);
      expectDropdownOpen();
      expect(getVisibleItems()).toHaveLength(1);
    }));

    it('should not move item focus on LEFT and RIGHT arrow keys', fakeAsync(() => {
      createTestComponent(FilterDropdownComponent);
      openDropdownByClick();
      const filterInput = getFilterInput();
      dispatchKeyboardEvent(getDropdown()!, 'keydown', RIGHT_ARROW);

      fixture.detectChanges();
      flush();
      tick(300);
      expectItemsHighlighted([0]);

      dispatchKeyboardEvent(getDropdown()!, 'keydown', LEFT_ARROW);

      fixture.detectChanges();
      flush();
      tick(300);
      expectItemsHighlighted([0]);

      filterInput.value = 'E';
      dispatchFakeEvent(filterInput, 'input');
      fixture.detectChanges();
      flush();
      tick(300);
      dispatchKeyboardEvent(getDropdown()!, 'keydown', RIGHT_ARROW);

      fixture.detectChanges();
      flush();
      tick(300);
      expectItemsHighlighted([0]);

      dispatchKeyboardEvent(getDropdown()!, 'keydown', LEFT_ARROW);

      fixture.detectChanges();
      flush();
      tick(300);
      expectItemsHighlighted([0]);
    }));

    it('should not move item focus with HOME AND END keys', fakeAsync(() => {
      createTestComponent(FilterDropdownComponent);
      openDropdownByClick();
      const filterInput = getFilterInput();
      dispatchKeyboardEvent(getDropdown()!, 'keydown', HOME);
      fixture.detectChanges();
      flush();
      tick(300);
      expectItemsHighlighted([0]);

      dispatchKeyboardEvent(getDropdown()!, 'keydown', END);
      // dispatchFakeEvent(filterInput, 'input');
      fixture.detectChanges();
      flush();
      tick(300);
      expectItemsHighlighted([0]);

      filterInput.value = 'E';
      dispatchFakeEvent(filterInput, 'input');
      dispatchKeyboardEvent(getDropdown()!, 'keydown', HOME);
      fixture.detectChanges();
      flush();
      tick(300);
      dispatchKeyboardEvent(getDropdown()!, 'keydown', HOME);
      fixture.detectChanges();
      flush();
      tick(300);
      expectItemsHighlighted([0]);

      dispatchKeyboardEvent(getDropdown()!, 'keydown', END);
      fixture.detectChanges();
      flush();
      tick(300);
      expectItemsHighlighted([0]);
    }));
  });

  describe('group dropdown', () => {
    beforeEach(fakeAsync(() => {
      configureNxDropdownTestingModule([GroupDropdownComponent]);
    }));

    it('should display dropdown groups correctly', fakeAsync(() => {
      createTestComponent(GroupDropdownComponent);
      openDropdownByClick();

      const dropdownGroups = getDropdownGroups();
      expect(dropdownGroups).toHaveLength(2);

      let groupLabel = dropdownGroups
        .item(0)
        .querySelector('.nx-dropdown-results__group-label')!
        .textContent?.trim();
      expect(groupLabel).toBe('German');

      groupLabel = dropdownGroups
        .item(1)
        .querySelector('.nx-dropdown-results__group-label')!
        .textContent?.trim();
      expect(groupLabel).toBe('Swedish');
    }));
  });

  describe('with value formatting', () => {
    beforeEach(fakeAsync(() => {
      configureNxDropdownTestingModule([DropdownCustomToTextFunctionComponent]);
    }));

    it('should apply a custom to text function', fakeAsync(() => {
      createTestComponent(DropdownCustomToTextFunctionComponent);
      openDropdownByClick();

      const items: NodeListOf<Element> = getDropdownItems();
      expect(items.item(0).textContent!.trim()).toBe('BMW');
      expect(items.item(1).textContent!.trim()).toBe('AUDI');
      expect(items.item(2).textContent!.trim()).toBe('VOLVO');
      expect(items.item(3).textContent!.trim()).toBe('MINI');
    }));
  });

  describe('with simple binding', () => {
    beforeEach(fakeAsync(() => {
      configureNxDropdownTestingModule([SimpleBindingDropdownComponent, MultiSelectSimpleBinding]);
    }));

    it('should support simple value binding by nxValue', fakeAsync(() => {
      createTestComponent(SimpleBindingDropdownComponent);
      openDropdownByClick();
      expect(dropdownInstance.value).toBe('BMW');

      clickOnItem(3);
      expect(dropdownInstance.value).toBe('Mini');
    }));

    it('should set initial values with nxValue for multiselect', fakeAsync(() => {
      createTestComponent(MultiSelectSimpleBinding);
      flush();
      expect(testInstance.dropdownItems.toArray()[1].selected).toBe(true);
      expect(testInstance.dropdownItems.toArray()[3].selected).toBe(true);
    }));

    it('should support binding with nxValue for multiselect', fakeAsync(() => {
      createTestComponent(MultiSelectSimpleBinding);
      openDropdownByClick();
      clickOnItem(3);
      expect((testInstance as MultiSelectSimpleBinding).value).toEqual(['Audi']);
      clickOnItem(0);
      expect((testInstance as MultiSelectSimpleBinding).value).toEqual(['BMW', 'Audi']);
    }));

    it('should throw an error when value is no array for multiselect', fakeAsync(async () => {
      createTestComponent(MultiSelectSimpleBinding);
      (testInstance as MultiSelectSimpleBinding).value = 'string';
      fixture.detectChanges();

      // Vitest rejects with the error itself; Karma/Jasmine wrapped it in `.rejection`.
      return new Promise(() => flush()).catch((error: Error) => {
        expect(error.message).toBe('Value must be an array in multiselect mode.');
      });
    }));
  });

  describe('with ngModel', () => {
    beforeEach(fakeAsync(() => {
      configureNxDropdownTestingModule([MultiSelectTemplateBinding, PreselectedTestComponent]);
    }));

    it('should support binding with ngModel for multiselect', fakeAsync(() => {
      createTestComponent(MultiSelectTemplateBinding);
      openDropdownByClick();
      clickOnItem(3);
      expect((testInstance as MultiSelectTemplateBinding).value).toEqual(['Audi']);
      clickOnItem(0);
      expect((testInstance as MultiSelectTemplateBinding).value).toEqual(['BMW', 'Audi']);
    }));

    it('should set the correct class when a value is preselected', fakeAsync(() => {
      createTestComponent(PreselectedTestComponent);
      flush();
      fixture.detectChanges();
      tick();
      expect(dropdownElement).toHaveClass('is-filled');
    }));
  });

  describe('with duplicate items', () => {
    beforeEach(fakeAsync(() => {
      configureNxDropdownTestingModule([DuplicateItemsDropdownComponent]);
    }));

    it('should select all matching items when duplicate values exist', fakeAsync(() => {
      createTestComponent(DuplicateItemsDropdownComponent);
      flush();
      fixture.detectChanges();
      tick();
      expect(testInstance.dropdownItems.toArray()[0].selected).toBe(true);
      expect(testInstance.dropdownItems.toArray()[1].selected).toBe(true);
    }));

    it('should deselect all duplicates when selecting a different item', fakeAsync(() => {
      createTestComponent(DuplicateItemsDropdownComponent);
      flush();
      fixture.detectChanges();
      tick();

      openDropdownByClick();
      clickOnItem(2); // select Audi
      fixture.detectChanges();
      tick();

      expect(testInstance.dropdownItems.toArray()[0].selected).toBe(false);
      expect(testInstance.dropdownItems.toArray()[1].selected).toBe(false);
      expect(testInstance.dropdownItems.toArray()[2].selected).toBe(true);
      expect(renderedResult.textContent!.trim()).toBe('Audi');
    }));

    it('should select the duplicate item and show correct trigger value', fakeAsync(() => {
      createTestComponent(DuplicateItemsDropdownComponent);
      flush();
      fixture.detectChanges();
      tick();

      openDropdownByClick();
      clickOnItem(1); // select BMW (duplicate)
      fixture.detectChanges();
      tick();

      expect(testInstance.dropdownItems.toArray()[0].selected).toBe(true);
      expect(testInstance.dropdownItems.toArray()[1].selected).toBe(true);
      expect(renderedResult.textContent!.trim()).toBe('BMW (duplicate)');
    }));
  });

  describe('with reactive forms', () => {
    beforeEach(fakeAsync(() => {
      configureNxDropdownTestingModule([ReactiveBindingDropdownComponent]);
    }));

    it('should set initial value with reactive forms', fakeAsync(() => {
      createTestComponent(ReactiveBindingDropdownComponent);
      tick();
      expect(testInstance.dropdownItems.toArray()[0].selected).toBe(true);
    }));

    it('should support reactive forms binding', fakeAsync(() => {
      createTestComponent(ReactiveBindingDropdownComponent);
      openDropdownByClick();
      fixture.detectChanges();
      tick();

      clickOnItem(3);
      expect(
        (testInstance as ReactiveBindingDropdownComponent).testForm.controls.dropdown.value,
      ).toBe('Mini');
    }));
  });

  describe('inside a form', () => {
    it('should not log an NG01354 warning for the internal filter input', fakeAsync(() => {
      configureNxDropdownTestingModule([FilterDropdownInFormComponent]);
      createTestComponent(FilterDropdownInFormComponent);
      const warnSpy = vi.spyOn(console, 'warn');

      openDropdownByClick();
      tick();

      expect(warnSpy).not.toHaveBeenCalledWith(expect.stringContaining('NG01354'));
    }));
  });

  describe('with a disabled item', () => {
    beforeEach(fakeAsync(() => {
      configureNxDropdownTestingModule([
        DisabledItemDropdown,
        DisabledItemMultiDropdown,
        DropdownOnPush,
      ]);
    }));

    it('should correctly reflect disabled styles on disabled change in standard dropdown', fakeAsync(() => {
      createTestComponent(DisabledItemDropdown);
      openDropdownByClick();
      fixture.detectChanges();
      tick(300);

      const dropdownItem = overlayContainer
        .getContainerElement()
        .querySelectorAll('nx-dropdown-item')
        .item(0) as HTMLElement;
      expect(dropdownItem).toHaveClass('nx-dropdown-item--disabled');
      expect(dropdownItem.getAttribute('tabindex')).toBe('-1');
      expect(dropdownItem.getAttribute('aria-disabled')).toBe('true');

      (testInstance as DisabledItemDropdown).disabled = false;
      fixture.detectChanges();
      expect(dropdownItem).not.toHaveClass('nx-dropdown-item--disabled');
      expect(dropdownItem.getAttribute('tabindex')).toBe('0');
      expect(dropdownItem.getAttribute('aria-disabled')).toBe('false');
    }));

    it('should not select disabled items on click', fakeAsync(() => {
      createTestComponent(DisabledItemDropdown);
      openDropdownByClick();
      fixture.detectChanges();
      tick();

      clickOnItem(0);
      fixture.detectChanges();

      expect(dropdownInstance.value).toBeUndefined();
    }));

    it('should correctly reflect disabled styles on disabled change in multi dropdown', fakeAsync(() => {
      createTestComponent(DisabledItemMultiDropdown);
      openDropdownByClick();
      fixture.detectChanges();
      tick();

      const dropdownItem = overlayContainer
        .getContainerElement()
        .querySelectorAll('nx-dropdown-item')
        .item(0) as HTMLElement;
      const checkboxItem = overlayContainer
        .getContainerElement()
        .querySelectorAll('.nx-checkbox')
        .item(0) as HTMLElement;
      expect(dropdownItem).toHaveClass('nx-dropdown-item--disabled');
      expect(checkboxItem).toHaveClass('disabled');
      expect(dropdownItem.getAttribute('tabindex')).toBe('-1');
      expect(dropdownItem.getAttribute('aria-disabled')).toBe('true');

      (testInstance as DisabledItemMultiDropdown).disabled = false;
      fixture.detectChanges();
      expect(dropdownItem).not.toHaveClass('nx-dropdown-item--disabled');
      expect(checkboxItem).not.toHaveClass('disabled');

      expect(dropdownItem.getAttribute('tabindex')).toBe('0');
      expect(dropdownItem.getAttribute('aria-disabled')).toBe('false');
    }));

    it('should correctly reflect disabled styles on programmatic disabled change', fakeAsync(() => {
      createTestComponent(DropdownOnPush);
      openDropdownByClick();
      fixture.detectChanges();
      tick();

      const dropdownItem = overlayContainer
        .getContainerElement()
        .querySelectorAll('nx-dropdown-item')
        .item(0) as HTMLElement;
      expect(dropdownItem).not.toHaveClass('nx-dropdown-item--disabled');
      expect(dropdownItem.getAttribute('tabindex')).toBe('0');
      expect(dropdownItem.getAttribute('aria-disabled')).toBe('false');

      Array.from(dropdownInstance.dropdownItems)[0].disabled = true;
      fixture.detectChanges();
      expect(dropdownItem).toHaveClass('nx-dropdown-item--disabled');
      expect(dropdownItem.getAttribute('tabindex')).toBe('-1');
      expect(dropdownItem.getAttribute('aria-disabled')).toBe('true');
    }));
  });

  describe('with readonly state', () => {
    beforeEach(fakeAsync(() => {
      configureNxDropdownTestingModule([DropdownOnPush]);
    }));

    it('should correctly reflect readonly styles on programmatic setReadonly change', fakeAsync(() => {
      createTestComponent(DropdownOnPush);
      tick();

      dropdownInstance.setReadonly(true);
      fixture.detectChanges();
      expect(dropdownElement).toHaveClass('is-readonly');
      expect(dropdownElement.getAttribute('aria-disabled')).toBe('true');
      expect(dropdownElement.getAttribute('readonly')).toBe('true');

      flush();

      dropdownInstance.setReadonly(false);
      fixture.detectChanges();
      expect(dropdownElement).not.toHaveClass('is-readonly');
      expect(dropdownElement.getAttribute('aria-disabled')).toBe('false');
      expect(dropdownElement.getAttribute('readonly')).toBeNull();
    }));
  });

  describe('with formfield', () => {
    beforeEach(fakeAsync(() => {
      configureNxDropdownTestingModule([FormFieldDropdownComponent]);
    }));

    it('should support formfield features', fakeAsync(() => {
      createTestComponent(FormFieldDropdownComponent);
      expect(getNotificationInfo()).toBeTruthy();
      openDropdownByClick();
      clickOnItem(0);
      flush();
      expect(getNotificationInfo()).toBeTruthy();
      expect(getNotificationError()).toBeFalsy();
    }));
  });

  describe('utils', () => {
    beforeEach(fakeAsync(() => {
      configureNxDropdownTestingModule([TestSelectOnFocus]);
    }));

    it('should select text when focused', fakeAsync(() => {
      createTestComponent(TestSelectOnFocus);
      const mockRange = {
        selectNodeContents: vi.fn().mockName('Range.selectNodeContents'),
      };
      const mockSelection = {
        removeAllRanges: vi.fn().mockName('Selection.removeAllRanges'),
        addRange: vi.fn().mockName('Selection.addRange'),
      };
      vi.spyOn(document, 'createRange').mockReturnValue(mockRange as unknown as Range);
      vi.spyOn(window, 'getSelection').mockReturnValue(mockSelection as unknown as Selection);

      Object.defineProperty(dropdownElement, 'select', { value: undefined });
      dropdownElement.dispatchEvent(new FocusEvent('focusin'));
      dropdownElement.focus();

      expect(mockRange.selectNodeContents).toHaveBeenCalledWith(dropdownElement);
      expect(mockSelection.removeAllRanges).toHaveBeenCalled();
      expect(mockSelection.addRange).toHaveBeenCalledWith(mockRange);
    }));
  });

  describe('keyboard support', () => {
    beforeEach(fakeAsync(() => {
      configureNxDropdownTestingModule([
        SimpleDropdownComponent,
        FilterDropdownComponent,
        MultiSelectDropdownComponent,
      ]);
    }));

    it('should clear the highlight on close', fakeAsync(() => {
      createTestComponent(SimpleDropdownComponent);
      openDropdownByKeyboard();
      dispatchKeyboardEvent(getDropdown()!, 'keydown', DOWN_ARROW);
      fixture.detectChanges();
      flush();
      expectItemsHighlighted([1]);

      clickOnBackdrop();
      expectItemsHighlighted([]);

      openDropdownByKeyboard();
      fixture.detectChanges();

      expectItemsHighlighted([0]);
    }));

    it('should make the selected option active again after reopening', fakeAsync(() => {
      createTestComponent(SimpleDropdownComponent);
      openDropdownByClick();
      clickOnItem(2);
      expectDropdownClose();

      openDropdownByKeyboard();
      fixture.detectChanges();
      const items = overlayContainer.getContainerElement().querySelectorAll('nx-dropdown-item');
      expect(dropdownInstance.panelBody?.nativeElement.getAttribute('aria-activedescendant')).toBe(
        items.item(2).id,
      );
      expectItemsHighlighted([2]);

      dispatchKeyboardEvent(getDropdown()!, 'keydown', ENTER);
      fixture.detectChanges();
      flush();
      expect(dropdownInstance.value).toBe('Volvo');
    }));

    it('should close the dropdown on TAB if opened', fakeAsync(() => {
      createTestComponent(SimpleDropdownComponent);
      openDropdownByClick();
      const dropdownOverlayDiv = getDropdown();
      dispatchKeyboardEvent(dropdownOverlayDiv as Node, 'keydown', TAB);
      fixture.detectChanges();
      flush();
      expectDropdownClose();
    }));

    it('should set aria-activedescendant based on the focused option', fakeAsync(() => {
      createTestComponent(SimpleDropdownComponent);
      openDropdownByClick();
      fixture.detectChanges();
      tick(300);
      const items = overlayContainer.getContainerElement().querySelectorAll('nx-dropdown-item');
      expect(dropdownInstance.panelBody?.nativeElement.getAttribute('aria-activedescendant')).toBe(
        items.item(0).id,
      );

      dispatchKeyboardEvent(getDropdown()!, 'keydown', DOWN_ARROW);
      fixture.detectChanges();
      tick(300);

      dispatchKeyboardEvent(getDropdown()!, 'keydown', DOWN_ARROW);
      fixture.detectChanges();
      tick(300);

      expect(dropdownInstance.panelBody?.nativeElement.getAttribute('aria-activedescendant')).toBe(
        items.item(2).id,
      );

      dispatchKeyboardEvent(getDropdown()!, 'keydown', UP_ARROW);
      fixture.detectChanges();
      tick(300);

      expect(dropdownInstance.panelBody?.nativeElement.getAttribute('aria-activedescendant')).toBe(
        items.item(1).id,
      );
    }));

    it('should set aria-activedescendant to the re-created option when the items are replaced', fakeAsync(() => {
      createTestComponent(DynamicDropdownComponent);
      openDropdownByClick();
      fixture.detectChanges();
      const bmw = overlayContainer.getContainerElement().querySelector('nx-dropdown-item')!;

      testInstance.items = testInstance.items.map((item) => ({ ...item }));
      fixture.detectChanges();
      flush();
      fixture.detectChanges();

      const items = overlayContainer.getContainerElement().querySelectorAll('nx-dropdown-item');
      expect(items.item(0)).not.toBe(bmw);
      expect(dropdownInstance.panelBody?.nativeElement.getAttribute('aria-activedescendant')).toBe(
        items.item(0).id,
      );
    }));

    it('should not pass the null reset value to compareWith when the items are replaced', fakeAsync(() => {
      createTestComponent(DynamicDropdownComponent);
      const dynamicInstance = testInstance as DynamicDropdownComponent;
      dynamicInstance.compareWith = (a: string, b: string | null) =>
        a.toLowerCase() === b?.toLowerCase();
      dynamicInstance.items = [{ value: 'BMW' }, { value: null, label: 'None' }];
      dynamicInstance.selected = '';
      fixture.detectChanges();
      flush();
      openDropdownByClick();
      dispatchKeyboardEvent(getDropdown()!, 'keydown', DOWN_ARROW);
      fixture.detectChanges();

      dynamicInstance.items = dynamicInstance.items.map((item) => ({ ...item }));
      fixture.detectChanges();
      flush();
      fixture.detectChanges();

      const items = overlayContainer.getContainerElement().querySelectorAll('nx-dropdown-item');
      expect(dropdownInstance.panelBody?.nativeElement.getAttribute('aria-activedescendant')).toBe(
        items.item(1).id,
      );
    }));

    it('should not change the value when the items are replaced while closed', fakeAsync(() => {
      createTestComponent(DynamicDropdownComponent);
      openDropdownByClick();
      dropdownInstance.closePanel();
      fixture.detectChanges();
      flush();
      const selectionChange = vi.fn();
      dropdownInstance.selectionChange.subscribe(selectionChange);

      testInstance.items = [{ value: 'Audi' }, { value: 'Volvo' }];
      fixture.detectChanges();
      flush();

      expect(testInstance.selected).toBe('BMW');
      expect(selectionChange).not.toHaveBeenCalled();
    }));

    it('should highlight options via UP/DOWN arrows', fakeAsync(() => {
      createTestComponent(SimpleDropdownComponent);
      openDropdownByKeyboard();
      const dropdownOverlayDiv = getDropdown();
      dispatchKeyboardEvent(dropdownOverlayDiv as Node, 'keydown', DOWN_ARROW);
      fixture.detectChanges();
      tick(300);
      flush();
      expectItemsHighlighted([1]);
    }));

    it('should not move over item array boundaries', fakeAsync(() => {
      createTestComponent(SimpleDropdownComponent);
      openDropdownByKeyboard();
      fixture.detectChanges();
      tick(300);
      const dropdownOverlayDiv = getDropdown();
      dispatchKeyboardEvent(dropdownOverlayDiv as Node, 'keydown', UP_ARROW);
      fixture.detectChanges();
      tick(300);
      expectItemsHighlighted([0]);
      dispatchKeyboardEvent(dropdownOverlayDiv as Node, 'keydown', DOWN_ARROW);
      fixture.detectChanges();
      tick(300);
      expectItemsHighlighted([1]);
    }));

    it('should select the highlighted value via ENTER key', fakeAsync(() => {
      createTestComponent(SimpleDropdownComponent);
      openDropdownByKeyboard();
      fixture.detectChanges();
      tick(300);
      const dropdownOverlayDiv = getDropdown();
      dispatchKeyboardEvent(dropdownOverlayDiv as Node, 'keydown', DOWN_ARROW);
      fixture.detectChanges();
      dispatchKeyboardEvent(dropdownOverlayDiv as Node, 'keydown', ENTER);
      fixture.detectChanges();
      flush();
      expectDropdownClose();
      expect(dropdownInstance.value).toBe('Audi');
    }));

    it('should select the highlighted value via SPACE key', fakeAsync(() => {
      createTestComponent(SimpleDropdownComponent);
      openDropdownByKeyboard();
      const dropdownOverlayDiv = getDropdown();
      dispatchKeyboardEvent(dropdownOverlayDiv as Node, 'keydown', DOWN_ARROW);
      fixture.detectChanges();
      flush();
      dispatchKeyboardEvent(dropdownOverlayDiv as Node, 'keydown', SPACE);
      fixture.detectChanges();
      flush();
      expectDropdownClose();
      expect(dropdownInstance.value).toBe('Audi');
    }));

    it('should highlight options via UP/DOWN arrows for filter select', fakeAsync(() => {
      createTestComponent(FilterDropdownComponent);
      openDropdownByKeyboard();
      tick(300);
      fixture.detectChanges();
      const dropdownOverlayDiv = getDropdown();
      dispatchKeyboardEvent(dropdownOverlayDiv as Node, 'keydown', DOWN_ARROW);
      tick(300);
      fixture.detectChanges();
      expectItemsHighlighted([1]);

      dispatchKeyboardEvent(dropdownOverlayDiv as Node, 'keydown', DOWN_ARROW);
      tick(300);
      fixture.detectChanges();
      expectItemsHighlighted([2]);

      const filterInput = getFilterInput();
      filterInput.value = 'I';
      dispatchFakeEvent(filterInput, 'input');
      tick(300);
      fixture.detectChanges();

      const items = getVisibleItems();
      expect(items).toHaveLength(2);
      expect(items.item(0).textContent!.trim()).toBe('Ireland');
      expect(items[0]).toHaveClass('nx-dropdown-item--active');
      expectItemsHighlightedOnFilter(items.item(0));
    }));

    it('should open the dropdown via ENTER key', fakeAsync(() => {
      createTestComponent(MultiSelectDropdownComponent);
      openDropdownByKeyboard();
      fixture.detectChanges();
      tick();

      const panelBody = getDropdown()?.querySelector('.nx-dropdown__panel-body');
      expect(panelBody).toHaveClass('keyboard-focused');

      expectDropdownOpen();
    }));

    it('should open the dropdown via UP or DOWN key', fakeAsync(() => {
      createTestComponent(SimpleBindingDropdownComponent);
      dispatchKeyboardEvent(dropdownElement, 'keydown', UP_ARROW);

      fixture.detectChanges();
      tick();
      flush();

      const panelBody = getDropdown()?.querySelector('.nx-dropdown__panel-body');
      expect(panelBody).toHaveClass('keyboard-focused');

      expectDropdownOpen();
      clickOnBackdrop();

      dispatchKeyboardEvent(dropdownElement, 'keydown', DOWN_ARROW);

      fixture.detectChanges();
      tick();
      flush();
      expect(panelBody).toHaveClass('keyboard-focused');
    }));

    it('should open the dropdown and select item via HOME/END key', fakeAsync(() => {
      createTestComponent(SimpleBindingDropdownComponent);
      dispatchKeyboardEvent(dropdownElement, 'keydown', END);
      fixture.detectChanges();
      tick(1000);
      flush();
      const last = testInstance.dropdownItems.length - 1;
      expectDropdownOpen();
      expect(testInstance?.dropdownItems?.get(last)?.isActive()).toBe(true);

      clickOnBackdrop();

      dispatchKeyboardEvent(dropdownElement, 'keydown', HOME);
      fixture.detectChanges();
      tick(1000);
      flush();
      expectDropdownOpen();
      expect(testInstance?.dropdownItems?.get(0)?.isActive()).toBe(true);
    }));

    it('should not open the dropdown via keyboard shortcut', fakeAsync(() => {
      createTestComponent(SimpleBindingDropdownComponent);
      dispatchKeyboardEvent(dropdownElement, 'keydown', C, undefined, { control: true });
      fixture.detectChanges();
      flush();
      expectDropdownClose();
    }));

    it('should highlight the first item after opening when no value is selected', fakeAsync(() => {
      createTestComponent(MultiSelectDropdownComponent);
      openDropdownByKeyboard();
      fixture.detectChanges();
      tick();
      expectDropdownOpen();
      expectItemsHighlighted([0]);
    }));

    it('should not close dropdown on keyboard selection for multi select', fakeAsync(() => {
      createTestComponent(MultiSelectDropdownComponent);
      openDropdownByKeyboard();
      tick(300);
      fixture.detectChanges();
      expectDropdownOpen();
      const dropdownOverlayDiv = getDropdown();
      dispatchKeyboardEvent(dropdownOverlayDiv as Node, 'keydown', SPACE);
      dispatchKeyboardEvent(dropdownOverlayDiv as Node, 'keydown', DOWN_ARROW);
      dispatchKeyboardEvent(dropdownOverlayDiv as Node, 'keydown', SPACE);
      tick(300);
      expectDropdownOpen();
      expect(dropdownInstance.value).toEqual(['BMW', 'Audi']);
    }));

    it('should highlight value via KEYBOARD key', fakeAsync(() => {
      createTestComponent(SimpleDropdownComponent);
      openDropdownByKeyboard();
      const dropdownOverlayDiv = getDropdown();
      dispatchKeyboardEvent(dropdownOverlayDiv as Node, 'keydown', V);
      fixture.detectChanges();
      tick(500);
      flush();
      expectItemsHighlighted([2]);

      dispatchKeyboardEvent(dropdownOverlayDiv as Node, 'keydown', B);
      fixture.detectChanges();
      tick(500);
      flush();
      expectItemsHighlighted([0]);
    }));
  });

  describe('lazy', () => {
    beforeEach(fakeAsync(() => {
      configureNxDropdownTestingModule([DropdownLazy]);
      createTestComponent(DropdownLazy);
      flush();
    }));

    it('renders options', fakeAsync(() => {
      openDropdownByClick();
      const options = getDropdownItems();
      expect(options).toHaveLength(3);
    }));

    it('renders labels', fakeAsync(() => {
      openDropdownByClick();
      const options = getDropdownItems();
      expect(options[0].textContent?.trim()).toBe('one');
      expect(options[1].textContent?.trim()).toBe('two');
      expect(options[2].textContent?.trim()).toBe('three');
    }));

    it('selects option', fakeAsync(() => {
      openDropdownByClick();
      clickOnItem(1);
      expect(renderedResult.textContent).toBe('two');
    }));
  });

  describe('accessibility', () => {
    beforeEach(fakeAsync(() => {
      configureNxDropdownTestingModule([
        SimpleDropdownComponent,
        TabIndexTestComponent,
        PlainTabIndexTestComponent,
        DropdownCustomLabelComponent,
        ReactiveBindingDropdownComponent,
        MultiSelectDropdownComponent,
      ]);
    }));

    it('has no accessibility violations', async () => {
      createTestComponent(SimpleDropdownComponent);
      await expect(fixture.nativeElement).toBeAccessible();
    });

    it('has no accessibility violations when in opened state', fakeAsync(async () => {
      createTestComponent(SimpleDropdownComponent);

      openDropdownByClick();
      const panel = getDropdown();
      fixture.detectChanges();
      tick();

      await expect(panel).toBeAccessible();
    }));

    it('sets aria-labelledby to label if formfiled label is set', () => {
      createTestComponent(SimpleDropdownComponent);

      const localDropdownElement = fixture.nativeElement.querySelector('nx-dropdown');
      const labelledby = localDropdownElement.attributes
        .getNamedItem('aria-labelledby')
        .value.split(' ');
      expect(labelledby).toHaveLength(1);
      expect(labelledby[0]).toContain('nx-formfield-label-');
    });

    it('sets aria-labelledby to 1 id if formfiled label is not set', () => {
      createTestComponent(DropdownCustomLabelComponent);

      const localDropdownElement = fixture.nativeElement.querySelector('nx-dropdown');
      const labelledby = localDropdownElement.attributes
        .getNamedItem('aria-labelledby')
        .value.split(' ');
      expect(labelledby).toHaveLength(1);
      expect(labelledby[0]).toContain('nx-dropdown-rendered-');
    });

    it('sets aria-invalid', () => {
      createTestComponent(ReactiveBindingDropdownComponent);
      testInstance.testForm.controls.dropdown.setValue('');
      testInstance.testForm.controls.dropdown.markAllAsTouched();
      fixture.detectChanges();

      const ariaInvalid = dropdownElement.getAttribute('aria-invalid');
      expect(ariaInvalid).toBe('true');
    });

    it('should set the tabindex of the select to 0 by default', fakeAsync(() => {
      createTestComponent(TabIndexTestComponent);
      expect(dropdownElement.getAttribute('tabindex')).toBe('0');
    }));

    it('should be able to override the tabindex', fakeAsync(() => {
      createTestComponent(TabIndexTestComponent);
      (fixture.componentInstance as TabIndexTestComponent).tabIndex = 3;
      fixture.detectChanges();

      expect(dropdownElement.getAttribute('tabindex')).toBe('3');
    }));

    it('should set the tabindex of the select to -1 if disabled', fakeAsync(() => {
      createTestComponent(TabIndexTestComponent);
      (fixture.componentInstance as TabIndexTestComponent).disabled = true;
      fixture.detectChanges();
      expect(dropdownElement.getAttribute('tabindex')).toBe('-1');

      (fixture.componentInstance as TabIndexTestComponent).disabled = false;
      fixture.detectChanges();
      expect(dropdownElement.getAttribute('tabindex')).toBe('0');
    }));

    it('should be able to set the tabindex via the native attribute', fakeAsync(() => {
      createTestComponent(PlainTabIndexTestComponent);
      flush();
      expect(dropdownElement.getAttribute('tabindex')).toBe('5');
    }));

    it('should not select item in a disabled dropdown', fakeAsync(() => {
      createTestComponent(TabIndexTestComponent);
      expect(dropdownInstance.disabled).toBe(false);

      (fixture.componentInstance as TabIndexTestComponent).disabled = true;
      fixture.detectChanges();
      expect(dropdownInstance.disabled).toBe(true);
      expect(dropdownInstance.value).toBeUndefined();

      const renderedElement = fixture.nativeElement.querySelector('.nx-dropdown__rendered');
      renderedElement.click();
      fixture.detectChanges();
      flush();
      dispatchKeyboardEvent(renderedElement, 'keydown', DOWN_ARROW);
      tick(500);
      fixture.detectChanges();
      flush();

      expect(dropdownInstance.value).toBeUndefined();
    }));

    it('should be able to jump to an item by typing', fakeAsync(() => {
      createTestComponent(DropdownCustomLabelComponent);
      openDropdownByClick();
      fixture.detectChanges();
      tick();
      expect(dropdownInstance.value).toBeUndefined();
      const panel = getDropdown();
      dispatchKeyboardEvent(panel as Node, 'keydown', D);
      tick(500);
      dispatchKeyboardEvent(panel as Node, 'keydown', ENTER);
      fixture.detectChanges();
      flush();
      expect(renderedResult.textContent).toBe('DE');
    }));

    it('should open and jump to an item when typing on closed dropdown', async () => {
      createTestComponent(DropdownCustomLabelComponent);
      const loader = TestbedHarnessEnvironment.loader(fixture);
      const dropdownHarness = await loader.getHarness(DropdownHarness);
      await dropdownHarness.host();
      await dropdownHarness.pressKey('D');
      const options = await dropdownHarness.getOptions();

      expect(await options[1].hasClass('nx-dropdown-item--active')).toBe(true);
    });

    it('should open and jump to item when type consecutive character on closed dropdown', fakeAsync(() => {
      createTestComponent(DropdownLazy);

      // The first character opens the panel, and `openPanel()` defers wiring up the key
      // manager to a `setTimeout`. So the panel has to settle before the second character
      // is dispatched, otherwise the first one never reaches the typeahead and only 'h'
      // is buffered.
      dispatchKeyboardEvent(dropdownElement, 'keydown', 0, 't');
      fixture.detectChanges();
      tick(0);

      dispatchKeyboardEvent(dropdownElement, 'keydown', 0, 'h');
      fixture.detectChanges();
      // Outlast the key manager's 200ms typeahead debounce.
      tick(1000);
      flush();

      const items = overlayContainer.getContainerElement().querySelectorAll('nx-dropdown-item');
      expect(items[2]).toHaveClass('nx-dropdown-item--active');
    }));

    it('should set aria-selected="true" on selected item in single-select dropdown', fakeAsync(() => {
      createTestComponent(SimpleDropdownComponent);
      openDropdownByClick();

      // Initially no item should have aria-selected="true"
      let items = overlayContainer.getContainerElement().querySelectorAll('nx-dropdown-item');
      const initialSelected = Array.from(items).filter(
        (item) => item.getAttribute('aria-selected') === 'true',
      );
      expect(initialSelected.length).toBe(0);

      // Click on first item
      const firstItem = items[0] as HTMLElement;
      firstItem.click();
      fixture.detectChanges();
      flush();

      // Reopen dropdown
      openDropdownByClick();
      items = overlayContainer.getContainerElement().querySelectorAll('nx-dropdown-item');

      // Selected item should have aria-selected="true"
      expect(items[0].getAttribute('aria-selected')).toBe('true');
      // Other items should not have aria-selected attribute
      expect(items[1].getAttribute('aria-selected')).toBeNull();
    }));

    it('should set aria-selected on all items in multiselect dropdown', fakeAsync(() => {
      createTestComponent(MultiSelectDropdownComponent);
      openDropdownByClick();

      // Initially all items should have aria-selected="false"
      let items = overlayContainer.getContainerElement().querySelectorAll('nx-dropdown-item');
      Array.from(items).forEach((item) => {
        expect(item.getAttribute('aria-selected')).toBe('false');
      });

      // Select first item
      const firstItem = items[0] as HTMLElement;
      firstItem.click();
      fixture.detectChanges();
      flush();

      items = overlayContainer.getContainerElement().querySelectorAll('nx-dropdown-item');
      expect(items[0].getAttribute('aria-selected')).toBe('true');
      expect(items[1].getAttribute('aria-selected')).toBe('false');
      expect(items[2].getAttribute('aria-selected')).toBe('false');
      expect(items[3].getAttribute('aria-selected')).toBe('false');
    }));
  });

  describe('vertical align checkmark', () => {
    beforeEach(fakeAsync(() => {
      configureNxDropdownTestingModule([VerticalAlignCheckmarkComponent]);
    }));

    it('dropdown should have class centered-checkmark', fakeAsync(() => {
      createTestComponent(VerticalAlignCheckmarkComponent);
      (testInstance as VerticalAlignCheckmarkComponent).verticalAlignCheckmark = 'center';
      fixture.detectChanges();
      openDropdownByClick();

      expect(getDropdown()).toHaveClass('centered-checkmark');
    }));
  });

  describe('tooltip programmatic updates', () => {
    beforeEach(fakeAsync(() => {
      configureNxDropdownTestingModule([TooltipProgrammaticUpdateComponent]);
    }));

    it('updates and clears tooltip after programmatic value changes', fakeAsync(() => {
      createTestComponent(TooltipProgrammaticUpdateComponent);
      const formControl = (testInstance as TooltipProgrammaticUpdateComponent).form.controls['car'];
      trigger.style.width = '90px'; // force truncate for long label
      fixture.detectChanges();
      tick();

      expect(dropdownInstance.triggerValue).toBe('BMW');
      expect(dropdownInstance._tooltipText(), 'short initial value should not set tooltip').toBe(
        '',
      );

      const setValueAndProcess = (value: string) => {
        formControl.setValue(value);
        flushMicrotasks();
        fixture.detectChanges();
        tick();
      };

      setValueAndProcess('LONG');
      expect(dropdownInstance.triggerValue.startsWith('A very very')).toBe(true);
      expect(dropdownInstance._tooltipText(), 'long value should produce tooltip').toBe(
        dropdownInstance.triggerValue,
      );

      setValueAndProcess('BMW');
      expect(dropdownInstance.triggerValue).toBe('BMW');
      expect(
        dropdownInstance._tooltipText(),
        'tooltip should clear after reverting to short value',
      ).toBe('');
    }));

    it('does not schedule an update for the initial selection when destroyed before it runs', fakeAsync(() => {
      createTestComponent(TooltipProgrammaticUpdateComponent);
      fixture.destroy();

      expect(() => flush()).not.toThrow();
    }));

    it('does not schedule an update for a value written before destroy', fakeAsync(() => {
      createTestComponent(TooltipProgrammaticUpdateComponent);
      flush();

      (testInstance as TooltipProgrammaticUpdateComponent).form.controls['car'].setValue('LONG');
      fixture.destroy();

      expect(() => flush()).not.toThrow();
    }));

    it('does not schedule an update for a value written before its environment injector is destroyed', fakeAsync(() => {
      const environmentInjector = createEnvironmentInjector(
        [],
        TestBed.inject(EnvironmentInjector),
      );
      const componentRef = createComponent(TooltipProgrammaticUpdateComponent, {
        environmentInjector,
        hostElement: document.createElement('div'),
      });
      componentRef.changeDetectorRef.detectChanges();
      flush();

      componentRef.instance.form.controls['car'].setValue('LONG');
      environmentInjector.destroy();

      expect(() => flush()).not.toThrow();
      componentRef.destroy();
    }));
  });

  describe('virtual scroll typeahead', () => {
    beforeEach(fakeAsync(() => {
      configureNxDropdownTestingModule([VirtualScrollTypeaheadDropdown]);
    }));

    function getVirtualActiveItem(): HTMLElement | null {
      return overlayContainer
        .getContainerElement()
        .querySelector('nx-dropdown-item.nx-dropdown-item--active') as HTMLElement | null;
    }

    function getVirtualActiveLabel(): string {
      const item = getVirtualActiveItem();
      return item?.textContent?.trim() ?? '';
    }

    it('should focus item with prefix match when typing', fakeAsync(() => {
      createTestComponent(VirtualScrollTypeaheadDropdown);
      openDropdownByClick();

      // Apple is active by default (index 0), so typing 'A' cycles to Apricot (index 1)
      // This matches CDK's behavior where search starts from activeIndex + 1
      dispatchKeyboardEvent(dropdownElement, 'keydown', A, 'a');
      fixture.detectChanges();

      // Wait for typeahead debounce (200ms)
      tick(250);
      fixture.detectChanges();

      expect(getVirtualActiveLabel()).toBe('Apricot');
    }));

    it('should fallback to substring match when no prefix match found', fakeAsync(() => {
      createTestComponent(VirtualScrollTypeaheadDropdown);
      openDropdownByClick();

      // Type 'ppl' - no item starts with 'ppl', but 'Apple' and 'Pineapple' contain it
      // Search starts from active (Apple, index 0) + 1 = index 1
      // Looking at items: Apricot(1), Avocado(2), Banana(3), Blueberry(4), Cherry(5), Pineapple(6), then wraps to Apple(0)
      // 'Pineapple' at index 6 contains 'ppl' (substring match)
      dispatchKeyboardEvent(dropdownElement, 'keydown', P, 'p');
      fixture.detectChanges();
      dispatchKeyboardEvent(dropdownElement, 'keydown', P, 'p');
      fixture.detectChanges();
      dispatchKeyboardEvent(dropdownElement, 'keydown', undefined, 'l');
      fixture.detectChanges();

      tick(250);
      fixture.detectChanges();

      // Pineapple is first found (before wrapping to Apple)
      expect(getVirtualActiveLabel()).toBe('Pineapple');
    }));

    it('should cycle through matches with repeated single letter typing', fakeAsync(() => {
      createTestComponent(VirtualScrollTypeaheadDropdown);
      openDropdownByClick();

      // Initially Apple (index 0) is active
      // Type 'A' - cycles to Apricot (index 1, next item starting with 'A')
      dispatchKeyboardEvent(dropdownElement, 'keydown', A, 'a');
      fixture.detectChanges();
      tick(250);
      fixture.detectChanges();
      expect(getVirtualActiveLabel()).toBe('Apricot');

      // Type 'A' again - should cycle to 'Avocado' (index 2)
      dispatchKeyboardEvent(dropdownElement, 'keydown', A, 'a');
      fixture.detectChanges();
      tick(250);
      fixture.detectChanges();
      expect(getVirtualActiveLabel()).toBe('Avocado');

      // Type 'A' again - should wrap around to 'Apple' (index 0)
      dispatchKeyboardEvent(dropdownElement, 'keydown', A, 'a');
      fixture.detectChanges();
      tick(250);
      fixture.detectChanges();
      expect(getVirtualActiveLabel()).toBe('Apple');

      // Type 'A' again - back to Apricot
      dispatchKeyboardEvent(dropdownElement, 'keydown', A, 'a');
      fixture.detectChanges();
      tick(250);
      fixture.detectChanges();
      expect(getVirtualActiveLabel()).toBe('Apricot');
    }));

    it('should be case insensitive when matching', fakeAsync(() => {
      createTestComponent(VirtualScrollTypeaheadDropdown);
      openDropdownByClick();

      // Type lowercase 'b' - should match 'Banana' (uppercase B)
      dispatchKeyboardEvent(dropdownElement, 'keydown', B, 'b');
      fixture.detectChanges();
      tick(250);
      fixture.detectChanges();

      expect(getVirtualActiveLabel()).toBe('Banana');
    }));

    it('should reset typeahead buffer on arrow key navigation', fakeAsync(() => {
      createTestComponent(VirtualScrollTypeaheadDropdown);
      openDropdownByClick();

      // Type 'A' but don't wait for debounce
      dispatchKeyboardEvent(dropdownElement, 'keydown', A, 'a');
      fixture.detectChanges();

      // Press arrow down before typeahead executes - should clear buffer
      dispatchKeyboardEvent(dropdownElement, 'keydown', DOWN_ARROW);
      fixture.detectChanges();

      // Now type 'B' - should search for 'B' only, not 'AB'
      dispatchKeyboardEvent(dropdownElement, 'keydown', B, 'b');
      fixture.detectChanges();
      tick(250);
      fixture.detectChanges();

      expect(getVirtualActiveLabel()).toBe('Banana');
    }));

    it('should reset typeahead buffer on Home key', fakeAsync(() => {
      createTestComponent(VirtualScrollTypeaheadDropdown);
      openDropdownByClick();

      // Type 'A' but don't wait
      dispatchKeyboardEvent(dropdownElement, 'keydown', A, 'a');
      fixture.detectChanges();

      // Press Home - should clear buffer and go to first item
      dispatchKeyboardEvent(dropdownElement, 'keydown', HOME);
      fixture.detectChanges();

      expect(getVirtualActiveLabel()).toBe('Apple');

      // Now type 'B' - should search for 'B' only
      dispatchKeyboardEvent(dropdownElement, 'keydown', B, 'b');
      fixture.detectChanges();
      tick(250);
      fixture.detectChanges();

      expect(getVirtualActiveLabel()).toBe('Banana');
    }));

    it('should reset typeahead buffer on End key', fakeAsync(() => {
      createTestComponent(VirtualScrollTypeaheadDropdown);
      openDropdownByClick();

      // Type 'A' but don't wait
      dispatchKeyboardEvent(dropdownElement, 'keydown', A, 'a');
      fixture.detectChanges();

      // Press End - should clear buffer and go to last item
      dispatchKeyboardEvent(dropdownElement, 'keydown', END);
      fixture.detectChanges();

      expect(getVirtualActiveLabel()).toBe('Pineapple');

      // Now type 'A' - should search starting from last item, wrapping to 'Apple'
      dispatchKeyboardEvent(dropdownElement, 'keydown', A, 'a');
      fixture.detectChanges();
      tick(250);
      fixture.detectChanges();

      expect(getVirtualActiveLabel()).toBe('Apple');
    }));
  });

  describe('virtual scroll', () => {
    beforeEach(() => {
      configureNxDropdownTestingModule([
        VirtualScrollDropdown,
        VirtualScrollFilterDropdown,
        VirtualScrollMultiSelectDropdown,
        VirtualScrollLargeDatasetDropdown,
        VirtualScrollPreselectedDropdown,
        VirtualScrollDuplicateItemsDropdown,
      ]);
    });

    function getVirtualViewport(): HTMLElement | null {
      return overlayContainer
        .getContainerElement()
        .querySelector('nx-virtual-viewport') as HTMLElement | null;
    }

    function getVirtualItems(): NodeListOf<Element> {
      return overlayContainer
        .getContainerElement()
        .querySelectorAll('nx-virtual-viewport nx-dropdown-item');
    }

    function getVirtualItemLabels(): NodeListOf<Element> {
      return overlayContainer
        .getContainerElement()
        .querySelectorAll('nx-virtual-viewport .nx-dropdown-results__option-label');
    }

    function getVirtualActiveItem(): HTMLElement | null {
      return overlayContainer
        .getContainerElement()
        .querySelector('nx-dropdown-item.nx-dropdown-item--active') as HTMLElement | null;
    }

    function getVirtualActiveLabel(): string {
      const item = getVirtualActiveItem();
      return item?.textContent?.trim() ?? '';
    }

    function getVirtualSelectedItems(): NodeListOf<Element> {
      return overlayContainer
        .getContainerElement()
        .querySelectorAll('nx-virtual-viewport nx-dropdown-item.nx-selected');
    }

    /**
     * Opens the dropdown and waits for virtual viewport initialization.
     * Must be called within fakeAsync zone.
     */
    function openDropdownByClickVirtual(): void {
      trigger.click();
      fixture.detectChanges();
      flush();
      fixture.detectChanges();
    }

    /**
     * Clicks on a virtual item by index.
     * Must be called within fakeAsync zone.
     */
    function clickVirtualItem(index: number): void {
      const items = getVirtualItemLabels();
      (items.item(index) as HTMLElement).click();
      fixture.detectChanges();
      flush();
    }

    /**
     * Sets a filter value.
     * Must be called within fakeAsync zone.
     */
    function setFilterValue(value: string): void {
      // Set the filter value via the component's property which triggers ngModel binding
      dropdownInstance.filterValue = value;
      fixture.detectChanges();
      flush();
    }

    /**
     * Clicks on backdrop to close dropdown.
     * Must be called within fakeAsync zone.
     */
    function clickOnBackdropVirtual(): void {
      // Blur the dropdown first to trigger filter clear before panel closes
      dropdownElement.dispatchEvent(new Event('blur'));
      fixture.detectChanges();
      getBackdrop().click();
      fixture.detectChanges();
      flush();
    }

    /**
     * Dispatches keyboard event.
     * Must be called within fakeAsync zone.
     */
    function dispatchKeyVirtual(keyCode: number, key?: string): void {
      dispatchKeyboardEvent(dropdownElement, 'keydown', keyCode, key);
      fixture.detectChanges();
      flush();
    }

    describe('rendering', () => {
      it('should render virtual viewport when virtualScroll is true', fakeAsync(() => {
        createTestComponent(VirtualScrollDropdown);
        openDropdownByClickVirtual();

        expect(getVirtualViewport()).toBeTruthy();
      }));

      it('should render dropdown items within virtual viewport', fakeAsync(() => {
        createTestComponent(VirtualScrollDropdown);
        openDropdownByClickVirtual();

        const items = getVirtualItems();
        expect(items.length).toBeGreaterThan(0);
      }));

      it('should set first item as active by default', fakeAsync(() => {
        createTestComponent(VirtualScrollDropdown);
        openDropdownByClickVirtual();

        expect(getVirtualActiveLabel()).toBe('BMW');
      }));

      it('should update rendered items when options input changes', fakeAsync(() => {
        createTestComponent(VirtualScrollDropdown);
        openDropdownByClickVirtual();

        expect(getVirtualItems().length).toBe(4);

        (testInstance as VirtualScrollDropdown).options = [
          { value: 'tesla', label: 'Tesla' },
          { value: 'rivian', label: 'Rivian' },
        ];
        fixture.detectChanges();
        flush();
        fixture.detectChanges();

        const items = getVirtualItems();
        expect(items.length).toBe(2);
        expect(getVirtualItemLabels().item(0).textContent?.trim()).toBe('Tesla');
        expect(getVirtualItemLabels().item(1).textContent?.trim()).toBe('Rivian');
      }));
    });

    describe('keyboard navigation', () => {
      it('should navigate down with DOWN_ARROW', fakeAsync(() => {
        createTestComponent(VirtualScrollDropdown);
        openDropdownByClickVirtual();

        dispatchKeyVirtual(DOWN_ARROW);

        expect(getVirtualActiveLabel()).toBe('Audi');
      }));

      it('should navigate up with UP_ARROW', fakeAsync(() => {
        createTestComponent(VirtualScrollDropdown);
        openDropdownByClickVirtual();

        // Navigate down first, then back up
        dispatchKeyVirtual(DOWN_ARROW);
        dispatchKeyVirtual(UP_ARROW);

        expect(getVirtualActiveLabel()).toBe('BMW');
      }));

      it('should go to first item with HOME', fakeAsync(() => {
        createTestComponent(VirtualScrollDropdown);
        openDropdownByClickVirtual();

        // Navigate down first
        dispatchKeyVirtual(DOWN_ARROW);
        dispatchKeyVirtual(DOWN_ARROW);

        // Press HOME
        dispatchKeyVirtual(HOME);

        expect(getVirtualActiveLabel()).toBe('BMW');
      }));

      it('should go to last item with END', fakeAsync(() => {
        createTestComponent(VirtualScrollDropdown);
        openDropdownByClickVirtual();

        dispatchKeyVirtual(END);

        expect(getVirtualActiveLabel()).toBe('Mini');
      }));

      it('should not navigate beyond first item', fakeAsync(() => {
        createTestComponent(VirtualScrollDropdown);
        openDropdownByClickVirtual();

        // Try to navigate up from first item
        dispatchKeyVirtual(UP_ARROW);

        expect(getVirtualActiveLabel()).toBe('BMW');
      }));

      it('should not navigate beyond last item', fakeAsync(() => {
        createTestComponent(VirtualScrollDropdown);
        openDropdownByClickVirtual();

        // Navigate to last item
        dispatchKeyVirtual(END);

        // Try to navigate down from last item
        dispatchKeyVirtual(DOWN_ARROW);

        expect(getVirtualActiveLabel()).toBe('Mini');
      }));

      it('should close dropdown on TAB', fakeAsync(() => {
        createTestComponent(VirtualScrollDropdown);
        openDropdownByClickVirtual();

        dispatchKeyVirtual(TAB);

        expectDropdownClose();
      }));
    });

    describe('selection', () => {
      it('should select item with ENTER', fakeAsync(() => {
        createTestComponent(VirtualScrollDropdown);
        openDropdownByClickVirtual();

        // Navigate to Audi
        dispatchKeyVirtual(DOWN_ARROW);

        // Select with ENTER
        dispatchKeyVirtual(ENTER);

        expect((testInstance as VirtualScrollDropdown).model).toBe('audi');
      }));

      it('should select item with SPACE', fakeAsync(() => {
        createTestComponent(VirtualScrollDropdown);
        openDropdownByClickVirtual();

        // Navigate to Volvo
        dispatchKeyVirtual(DOWN_ARROW);
        dispatchKeyVirtual(DOWN_ARROW);

        // Select with SPACE
        dispatchKeyVirtual(SPACE);

        expect((testInstance as VirtualScrollDropdown).model).toBe('volvo');
      }));

      it('should select item by clicking', fakeAsync(() => {
        createTestComponent(VirtualScrollDropdown);
        openDropdownByClickVirtual();

        clickVirtualItem(1); // Click on Audi

        expect((testInstance as VirtualScrollDropdown).model).toBe('audi');
      }));

      it('should update model value', fakeAsync(() => {
        createTestComponent(VirtualScrollDropdown);
        openDropdownByClickVirtual();

        clickVirtualItem(2); // Click on Volvo

        expect((testInstance as VirtualScrollDropdown).model).toBe('volvo');
      }));

      it('should close dropdown after selection', fakeAsync(() => {
        createTestComponent(VirtualScrollDropdown);
        openDropdownByClickVirtual();

        clickVirtualItem(0);

        expectDropdownClose();
      }));

      it('should display selected value in trigger', fakeAsync(() => {
        createTestComponent(VirtualScrollDropdown);
        openDropdownByClickVirtual();

        clickVirtualItem(1); // Click on Audi

        expect(renderedResult.textContent?.trim()).toBe('Audi');
      }));

      it('should show selected state on preselected item', fakeAsync(() => {
        createTestComponent(VirtualScrollPreselectedDropdown);
        openDropdownByClickVirtual();

        const selectedItems = getVirtualSelectedItems();
        expect(selectedItems.length).toBe(1);
        expect(selectedItems[0].textContent?.trim()).toBe('Volvo');
      }));

      it('should show selected state after clicking an item', fakeAsync(() => {
        createTestComponent(VirtualScrollDropdown);
        openDropdownByClickVirtual();

        // Initially no item is selected
        expect(getVirtualSelectedItems().length).toBe(0);

        clickVirtualItem(1); // Click on Audi

        // Re-open dropdown
        openDropdownByClickVirtual();

        const selectedItems = getVirtualSelectedItems();
        expect(selectedItems.length).toBe(1);
        expect(selectedItems[0].textContent?.trim()).toBe('Audi');
      }));

      it('should show multiple selected items in multiselect mode', fakeAsync(() => {
        createTestComponent(VirtualScrollMultiSelectDropdown);
        openDropdownByClickVirtual();

        clickVirtualItem(0); // Select BMW
        clickVirtualItem(2); // Select Volvo

        const selectedItems = getVirtualSelectedItems();
        expect(selectedItems.length).toBe(2);
      }));
    });

    describe('multi-select', () => {
      it('should allow multiple selections', fakeAsync(() => {
        createTestComponent(VirtualScrollMultiSelectDropdown);
        openDropdownByClickVirtual();

        clickVirtualItem(0); // Select BMW
        clickVirtualItem(1); // Select Audi

        expect((testInstance as VirtualScrollMultiSelectDropdown).model).toEqual(['bmw', 'audi']);
      }));

      it('should not close dropdown after selection', fakeAsync(() => {
        createTestComponent(VirtualScrollMultiSelectDropdown);
        openDropdownByClickVirtual();

        clickVirtualItem(0);

        expectDropdownOpen();
      }));

      it('should toggle selection on repeated click', fakeAsync(() => {
        createTestComponent(VirtualScrollMultiSelectDropdown);
        openDropdownByClickVirtual();

        clickVirtualItem(0); // Select BMW
        clickVirtualItem(0); // Deselect BMW

        expect((testInstance as VirtualScrollMultiSelectDropdown).model).toEqual([]);
      }));

      it('should show checkboxes', fakeAsync(() => {
        createTestComponent(VirtualScrollMultiSelectDropdown);
        openDropdownByClickVirtual();

        const checkboxes = overlayContainer
          .getContainerElement()
          .querySelectorAll('nx-virtual-viewport .nx-checkbox');
        expect(checkboxes.length).toBeGreaterThan(0);
      }));
    });

    describe('filter', () => {
      it('should show filter input when showFilter is true', fakeAsync(() => {
        createTestComponent(VirtualScrollFilterDropdown);
        openDropdownByClickVirtual();

        expect(getFilterInput()).toBeTruthy();
      }));

      it('should filter items based on input', fakeAsync(() => {
        createTestComponent(VirtualScrollFilterDropdown);
        openDropdownByClickVirtual();

        setFilterValue('ger');

        const items = getVirtualItems();
        expect(items.length).toBe(1);
        expect(items.item(0).textContent?.trim()).toContain('Germany');
      }));

      it('should reset filter on close', fakeAsync(() => {
        createTestComponent(VirtualScrollFilterDropdown);
        openDropdownByClickVirtual();

        setFilterValue('ger');

        // Close dropdown
        clickOnBackdropVirtual();

        // Reopen dropdown
        openDropdownByClickVirtual();

        expect(getFilterInput().value).toBe('');
        expect(getVirtualItems().length).toBe(4);
      }));

      it('should not carry aria-activedescendant over to the filter input on reopen', fakeAsync(() => {
        createTestComponent(VirtualScrollFilterDropdown);
        const atFocus = recordActiveDescendantOnFilterFocus();

        openDropdownByClickVirtual();
        expect(getFilterInput().getAttribute('aria-activedescendant')).not.toBeNull();
        clickOnBackdropVirtual();
        openDropdownByClickVirtual();

        expect(atFocus).toEqual([null, null]);
      }));

      it('should update active index after filtering', fakeAsync(() => {
        createTestComponent(VirtualScrollFilterDropdown);
        openDropdownByClickVirtual();

        setFilterValue('swe');

        // First filtered item should be active
        expect(getVirtualActiveLabel()).toBe('Sweden');
      }));
    });

    describe('initial value', () => {
      it('should activate pre-selected value on open', fakeAsync(() => {
        createTestComponent(VirtualScrollPreselectedDropdown);
        tick();
        fixture.detectChanges();

        openDropdownByClickVirtual();

        expect(getVirtualActiveLabel()).toBe('Volvo');
      }));

      it('should display pre-selected value in trigger', fakeAsync(() => {
        createTestComponent(VirtualScrollPreselectedDropdown);
        tick();
        fixture.detectChanges();

        expect(renderedResult.textContent?.trim()).toBe('Volvo');
      }));
    });

    describe('duplicate items', () => {
      it('should not throw when duplicate values exist with preselected value', fakeAsync(() => {
        createTestComponent(VirtualScrollDuplicateItemsDropdown);
        tick();
        fixture.detectChanges();

        expect(renderedResult.textContent?.trim()).toBe('BMW');
      }));

      it('should allow selecting a non-duplicate item', fakeAsync(() => {
        createTestComponent(VirtualScrollDuplicateItemsDropdown);
        tick();
        fixture.detectChanges();

        openDropdownByClickVirtual();
        const items = getVirtualItems();
        (items.item(2) as HTMLElement).click();
        fixture.detectChanges();
        tick();

        expect(renderedResult.textContent?.trim()).toBe('Audi');
      }));
    });

    describe('large dataset', () => {
      it('should render only visible items (not all 1000)', fakeAsync(() => {
        createTestComponent(VirtualScrollLargeDatasetDropdown);
        openDropdownByClickVirtual();

        const items = getVirtualItems();
        // Virtual scroll should only render a subset of items
        expect(items.length).toBeLessThan(100);
      }));

      it('should scroll to last item on END key', async () => {
        createTestComponent(VirtualScrollLargeDatasetDropdown);
        trigger.click();
        fixture.detectChanges();
        await waitForScrollReady();

        dispatchKeyboardEvent(dropdownElement, 'keydown', END);
        fixture.detectChanges();
        await waitForScrollReady();

        expect(getVirtualActiveLabel()).toBe('Item 1000');
      });
    });

    /**
     * Async helper to wait for scroll and RAF callbacks to complete.
     * Used for tests that need real browser scroll behavior.
     */
    async function waitForScrollReady(): Promise<void> {
      await fixture.whenStable();
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      fixture.detectChanges();
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => resolve());
        });
      });
      fixture.detectChanges();
    }

    describe('accessibility virtual', () => {
      it('should set aria-activedescendant', fakeAsync(() => {
        createTestComponent(VirtualScrollDropdown);
        openDropdownByClickVirtual();

        const panelBody = overlayContainer
          .getContainerElement()
          .querySelector('.nx-dropdown__panel-body');
        expect(panelBody?.getAttribute('aria-activedescendant')).toBeTruthy();
      }));

      it('should update aria-activedescendant on navigation', fakeAsync(() => {
        createTestComponent(VirtualScrollDropdown);
        openDropdownByClickVirtual();

        const panelBody = overlayContainer
          .getContainerElement()
          .querySelector('.nx-dropdown__panel-body');
        const initialActiveId = panelBody?.getAttribute('aria-activedescendant');

        dispatchKeyVirtual(DOWN_ARROW);

        const newActiveId = panelBody?.getAttribute('aria-activedescendant');
        expect(newActiveId).not.toBe(initialActiveId);
      }));

      it('should set role="listbox" on panel', fakeAsync(() => {
        createTestComponent(VirtualScrollDropdown);
        openDropdownByClickVirtual();

        const panelBody = overlayContainer
          .getContainerElement()
          .querySelector('.nx-dropdown__panel-body');
        expect(panelBody?.getAttribute('role')).toBe('listbox');
      }));

      it('should set aria-setsize and aria-posinset on virtual items', fakeAsync(() => {
        createTestComponent(VirtualScrollDropdown);
        openDropdownByClickVirtual();

        const items = getVirtualItems();
        // VirtualScrollDropdown has 4 options
        const totalOptions = 4;

        items.forEach((item, index) => {
          expect(item.getAttribute('aria-setsize')).toBe(totalOptions.toString());
          expect(item.getAttribute('aria-posinset')).toBe((index + 1).toString());
        });
      }));

      it('should update aria-setsize when options are filtered', fakeAsync(() => {
        createTestComponent(VirtualScrollFilterDropdown);
        openDropdownByClickVirtual();

        setFilterValue('Ger');

        const items = getVirtualItems();
        // Should only show filtered items (Germany matches 'Ger')
        expect(items.length).toBe(1);
        expect(items[0].getAttribute('aria-setsize')).toBe('1');
        expect(items[0].getAttribute('aria-posinset')).toBe('1');
      }));

      it('should set aria-selected on selected items in multiselect virtual scroll', fakeAsync(() => {
        createTestComponent(VirtualScrollMultiSelectDropdown);
        openDropdownByClickVirtual();

        // Initially no items should have aria-selected="true"
        let items = getVirtualItems();
        const initialSelectedCount = Array.from(items).filter(
          (item) => item.getAttribute('aria-selected') === 'true',
        ).length;
        expect(initialSelectedCount).toBe(0);

        // Select an item
        clickVirtualItem(0); // Select BMW

        items = getVirtualItems();
        expect(items[0].getAttribute('aria-selected')).toBe('true');
        expect(items[1].getAttribute('aria-selected')).toBe('false');
        expect(items[2].getAttribute('aria-selected')).toBe('false');
      }));

      it('should set aria-selected="true" on selected item in single-select virtual scroll', fakeAsync(() => {
        createTestComponent(VirtualScrollDropdown);
        openDropdownByClickVirtual();

        // Initially no item selected
        let items = getVirtualItems();
        const initialSelected = Array.from(items).filter(
          (item) => item.getAttribute('aria-selected') === 'true',
        );
        expect(initialSelected.length).toBe(0);

        // Select an item
        clickVirtualItem(1); // Select Audi

        // Reopen dropdown
        openDropdownByClickVirtual();

        items = getVirtualItems();
        // Find the selected item (Audi)
        const audiItem = Array.from(items).find((item) => item.textContent?.trim() === 'Audi');
        expect(audiItem?.getAttribute('aria-selected')).toBe('true');

        // Other items should not have aria-selected="true"
        const bmwItem = Array.from(items).find((item) => item.textContent?.trim() === 'BMW');
        expect(bmwItem?.getAttribute('aria-selected')).toBeNull();
      }));
    });

    describe('scroll methods', () => {
      it('should scroll to index via scrollToIndex()', async () => {
        createTestComponent(VirtualScrollLargeDatasetDropdown);
        trigger.click();
        fixture.detectChanges();
        await waitForScrollReady();

        // Scroll to index 50
        dropdownInstance.scrollToIndex(50);
        await waitForScrollReady();

        // Verify scroll happened by checking rendered items
        const items = getVirtualItems();
        const itemLabels = Array.from(items).map((item) => item.textContent?.trim());
        expect(itemLabels).toContain('Item 51');
      });

      it('should scroll to first index (0) via scrollToIndex()', async () => {
        createTestComponent(VirtualScrollLargeDatasetDropdown);
        trigger.click();
        fixture.detectChanges();
        await waitForScrollReady();

        // First scroll down
        dropdownInstance.scrollToIndex(50);
        await waitForScrollReady();

        // Then scroll back to top
        dropdownInstance.scrollToIndex(0);
        await waitForScrollReady();

        expect(getVirtualActiveLabel()).toBe('Item 1');
      });

      it('should scroll to last index via scrollToIndex()', async () => {
        createTestComponent(VirtualScrollLargeDatasetDropdown);
        trigger.click();
        fixture.detectChanges();
        await waitForScrollReady();

        // Scroll to last index (999)
        dropdownInstance.scrollToIndex(999);
        await waitForScrollReady();

        const items = getVirtualItems();
        const itemLabels = Array.from(items).map((item) => item.textContent?.trim());
        expect(itemLabels).toContain('Item 1000');
      });

      it('should scroll to value via scrollToValue()', async () => {
        createTestComponent(VirtualScrollDropdown);
        trigger.click();
        fixture.detectChanges();
        await waitForScrollReady();

        // Scroll to 'mini' value
        dropdownInstance.scrollToValue('mini');
        await waitForScrollReady();

        // Verify the item is now visible and active
        const items = getVirtualItems();
        const miniItem = Array.from(items).find((item) => item.textContent?.trim() === 'Mini');
        expect(miniItem).toBeTruthy();
      });

      it('should handle scrollToValue() with non-existent value', async () => {
        createTestComponent(VirtualScrollDropdown);
        trigger.click();
        fixture.detectChanges();
        await waitForScrollReady();

        // Should not throw when value doesn't exist
        expect(() => dropdownInstance.scrollToValue('nonexistent')).not.toThrow();
      });

      it('should handle scrollToIndex() with out-of-bounds index', async () => {
        createTestComponent(VirtualScrollDropdown);
        trigger.click();
        fixture.detectChanges();
        await waitForScrollReady();

        // Should not throw for out-of-bounds index
        expect(() => dropdownInstance.scrollToIndex(9999)).not.toThrow();
        expect(() => dropdownInstance.scrollToIndex(-1)).not.toThrow();
      });
    });

    describe('empty filter results', () => {
      it('should handle filter that returns no results', fakeAsync(() => {
        createTestComponent(VirtualScrollFilterDropdown);
        openDropdownByClickVirtual();

        setFilterValue('xyz123nonexistent');

        const items = getVirtualItems();
        expect(items.length).toBe(0);
      }));

      it('should handle keyboard navigation with empty filter results', fakeAsync(() => {
        createTestComponent(VirtualScrollFilterDropdown);
        openDropdownByClickVirtual();

        setFilterValue('nonexistent');

        // Should not throw on DOWN_ARROW with empty results
        expect(() => {
          dispatchKeyboardEvent(dropdownElement, 'keydown', DOWN_ARROW);
          fixture.detectChanges();
        }).not.toThrow();

        // Should not throw on UP_ARROW with empty results
        expect(() => {
          dispatchKeyboardEvent(dropdownElement, 'keydown', UP_ARROW);
          fixture.detectChanges();
        }).not.toThrow();
      }));

      it('should restore items when filter is cleared', fakeAsync(() => {
        createTestComponent(VirtualScrollFilterDropdown);
        openDropdownByClickVirtual();

        // Apply filter that returns no results
        setFilterValue('nonexistent');

        expect(getVirtualItems().length).toBe(0);

        // Clear filter
        setFilterValue('');

        // VirtualScrollFilterDropdown has 4 options
        expect(getVirtualItems().length).toBe(4);
      }));
    });
  });

  describe('custom item template', () => {
    beforeEach(() => {
      configureNxDropdownTestingModule([ItemTemplateDropdown, ItemTemplateVirtualScrollDropdown]);
    });

    function getCustomItems(): HTMLElement[] {
      return Array.from(
        overlayContainer.getContainerElement().querySelectorAll('.custom-car-item'),
      );
    }

    describe('without virtual scroll', () => {
      it('should render custom template for options array', fakeAsync(() => {
        createTestComponent(ItemTemplateDropdown);
        trigger.click();
        fixture.detectChanges();
        flush();

        const items = getCustomItems();
        expect(items.length).toBe(3);
        expect(items[0].textContent).toContain('BMW - car-bmw');
        expect(items[1].textContent).toContain('Audi - car-audi');
        expect(items[2].textContent).toContain('Volvo - car-volvo');
      }));

      it('should provide index context to custom template', fakeAsync(() => {
        createTestComponent(ItemTemplateDropdown);
        trigger.click();
        fixture.detectChanges();
        flush();

        const items = getCustomItems();
        expect(items[0].getAttribute('data-index')).toBe('0');
        expect(items[1].getAttribute('data-index')).toBe('1');
        expect(items[2].getAttribute('data-index')).toBe('2');
      }));

      it('should provide selected context to custom template', fakeAsync(() => {
        createTestComponent(ItemTemplateDropdown);
        trigger.click();
        fixture.detectChanges();
        flush();

        // Initially nothing selected
        const items = getCustomItems();
        expect(items[0].getAttribute('data-selected')).toBe('false');

        // Click on first item to select it
        const dropdownItems = overlayContainer
          .getContainerElement()
          .querySelectorAll('nx-dropdown-item');
        (dropdownItems[0] as HTMLElement).click();
        fixture.detectChanges();
        flush();

        // Re-open dropdown
        trigger.click();
        fixture.detectChanges();
        flush();

        // First item should now be selected
        const updatedItems = getCustomItems();
        expect(updatedItems[0].getAttribute('data-selected')).toBe('true');
        expect(updatedItems[1].getAttribute('data-selected')).toBe('false');
      }));
    });

    describe('with virtual scroll', () => {
      it('should render custom template for options array with virtual scroll', fakeAsync(() => {
        createTestComponent(ItemTemplateVirtualScrollDropdown);
        trigger.click();
        fixture.detectChanges();
        flush();
        fixture.detectChanges();

        const items = getCustomItems();
        expect(items.length).toBe(3);
        expect(items[0].textContent).toContain('BMW - car-bmw');
        expect(items[1].textContent).toContain('Audi - car-audi');
        expect(items[2].textContent).toContain('Volvo - car-volvo');
      }));

      it('should provide index context to custom template with virtual scroll', fakeAsync(() => {
        createTestComponent(ItemTemplateVirtualScrollDropdown);
        trigger.click();
        fixture.detectChanges();
        flush();
        fixture.detectChanges();

        const items = getCustomItems();
        expect(items[0].getAttribute('data-index')).toBe('0');
        expect(items[1].getAttribute('data-index')).toBe('1');
        expect(items[2].getAttribute('data-index')).toBe('2');
      }));

      it('should provide selected context to custom template with virtual scroll', fakeAsync(() => {
        createTestComponent(ItemTemplateVirtualScrollDropdown);
        trigger.click();
        fixture.detectChanges();
        flush();
        fixture.detectChanges();

        // Initially nothing selected
        const items = getCustomItems();
        expect(items[0].getAttribute('data-selected')).toBe('false');

        // Click on first item to select it
        const dropdownItems = overlayContainer
          .getContainerElement()
          .querySelectorAll('nx-dropdown-item');
        (dropdownItems[0] as HTMLElement).click();
        fixture.detectChanges();
        flush();

        // Re-open dropdown
        trigger.click();
        fixture.detectChanges();
        flush();
        fixture.detectChanges();

        // First item should now be selected
        const updatedItems = getCustomItems();
        expect(updatedItems[0].getAttribute('data-selected')).toBe('true');
        expect(updatedItems[1].getAttribute('data-selected')).toBe('false');
      }));
    });
  });
});

interface DropdownTestItem {
  value: string | null;
  label?: string;
}

@Directive({ standalone: true })
abstract class DropdownTest {
  @ViewChild(NxFormfieldComponent)
  formfield!: NxFormfieldComponent;
  @ViewChild(NxDropdownComponent)
  dropdown!: NxDropdownComponent;
  @ViewChildren(NxDropdownItemComponent)
  dropdownItems!: QueryList<NxDropdownItemComponent> & {
    forEach(arg0: (item: any, itemIndex: any) => void): void;
    filter(arg0: { (item: any): any; (item: any): boolean }): any;
    length: number;
    toArray(): {
      selected: any;
    }[];
  };

  items: DropdownTestItem[] = [
    { value: 'BMW' },
    { value: 'Audi' },
    { value: 'Volvo' },
    { value: 'Mini' },
  ];
  label = '';
  multiselect = false;
  showFilter = false;
  selected: any = 'BMW';
  placeholder = 'Choose a car';
  testForm!: UntypedFormGroup;
  panelMinWidth: NxDropdownPanelMinWidth = 'trigger';
  panelGrow = false;
  panelMaxWidth = '';
  ignoreItemTruncation = false;
}

@Component({
  selector: 'test-simple-dropdown-component',
  template: `<nx-formfield label="Car brand">
    <nx-dropdown [overlayLabel]="overlayLabel" [showFilter]="showFilter">
      <nx-dropdown-item value="BMW">B</nx-dropdown-item>
      <nx-dropdown-item value="Audi">A</nx-dropdown-item>
      <nx-dropdown-item value="Volvo">V</nx-dropdown-item>
      <nx-dropdown-item value="Mini">M</nx-dropdown-item>
    </nx-dropdown>
  </nx-formfield>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxFormfieldModule, NxDropdownModule],
})
class SimpleDropdownComponent extends DropdownTest {
  overlayLabel = '';

  constructor(
    @Inject(NX_DROPDOWN_SCROLL_STRATEGY)
    public scrollStrategy: () => ScrollStrategy,
  ) {
    super();
  }
}

@Component({
  selector: 'test-intl-override-dropdown',
  template: `<nx-formfield label="Car brand">
    <nx-dropdown [overlayLabel]="overlayLabel">
      <nx-dropdown-item value="BMW">B</nx-dropdown-item>
      <nx-dropdown-item value="Audi">A</nx-dropdown-item>
      <nx-dropdown-item value="Volvo">V</nx-dropdown-item>
      <nx-dropdown-item value="Mini">M</nx-dropdown-item>
    </nx-dropdown>
  </nx-formfield>`,
  imports: [NxFormfieldModule, NxDropdownModule],
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [{ provide: NxDropdownIntl, useClass: CustomIntl }],
})
class IntlOverrideDropdown extends DropdownTest {
  overlayLabel = '';

  constructor(public intl: NxDropdownIntl) {
    super();
  }
}

@Component({
  selector: 'test-overlay-fallback-origin-dropdown-component',
  template: `<nx-formfield label="Car brand">
    <nx-dropdown
      [panelMinWidth]="panelMinWidth"
      [panelGrow]="panelGrow"
      [panelMaxWidth]="panelMaxWidth"
      [overlayFallbackOrigin]="dropdown"
      #dropdown
    >
      <nx-dropdown-item value="BMW">B</nx-dropdown-item>
      <nx-dropdown-item value="Audi">A</nx-dropdown-item>
      <nx-dropdown-item value="Volvo">V</nx-dropdown-item>
      <nx-dropdown-item value="Mini">M</nx-dropdown-item>
    </nx-dropdown>
  </nx-formfield>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxFormfieldModule, NxDropdownModule],
})
class OverlayFallbackOriginDropdownComponent extends DropdownTest {}

@Component({
  selector: 'test-dropdown-in-outline-field-component',
  template: `<nx-formfield label="Car brand" appearance="outline">
    <nx-dropdown
      [placeholder]="placeholder"
      [showFilter]="showFilter"
      [overlayLabel]="overlayLabel"
      [ariaLabelledBy]="ariaLabelledBy"
    >
      <nx-dropdown-item value="BMW">B</nx-dropdown-item>
    </nx-dropdown>
  </nx-formfield>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxFormfieldModule, NxDropdownModule],
})
class DropdownInOutlineFieldComponent extends DropdownTest {
  overlayLabel = '';
  ariaLabelledBy: string | null = null;
}

@Component({
  selector: 'test-ignore-item-truncation-dropdown-component',
  template: `<nx-dropdown
    nxLabel="Car brand"
    [placeholder]="placeholder"
    [ignoreItemTruncation]="ignoreItemTruncation"
  >
    <nx-dropdown-item value="Lorem ipsum">
      Lorem ipsum dolor sit amet, consectetur adipisici elit, sed eiusmod tempor incidunt ut labore
      et dolore magna aliqua, sed eiusmod tempor incidunt ut labore et dolore magna aliqua.
    </nx-dropdown-item>
  </nx-dropdown>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxFormfieldModule, NxDropdownModule],
})
class ignoreItemTruncationDropdownComponent extends DropdownTest {}

@Component({
  selector: 'test-long-option-label-dropdown-component',
  template: `<nx-dropdown
    nxLabel="Car brand"
    [placeholder]="placeholder"
    [panelMinWidth]="panelMinWidth"
    [ignoreItemTruncation]="ignoreItemTruncation"
  >
    <nx-dropdown-item value="Lorem ipsum">
      Lorem ipsum dolor sit amet, consectetur adipisici elit, sed eiusmod tempor incidunt ut labore
      et dolore magna aliqua, sed eiusmod tempor incidunt ut labore et dolore magna aliqua.
    </nx-dropdown-item>
  </nx-dropdown>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxFormfieldModule, NxDropdownModule],
})
class LongOptionLabelDropdownComponent extends DropdownTest {}

@Component({
  selector: 'test-long-option-label-panelgrow-dropdown-component',
  template: `<nx-dropdown
    nxLabel="Car brand"
    [placeholder]="placeholder"
    [panelMinWidth]="panelMinWidth"
    [panelGrow]="panelGrow"
    [panelMaxWidth]="panelMaxWidth"
  >
    <nx-dropdown-item value="Lorem ipsum">
      Lorem ipsum dolor sit amet, consectetur adipisici elit, sed eiusmod tempor incidunt ut labore
      et dolore magna aliqua, sed eiusmod tempor incidunt ut labore et dolore magna aliqua.
    </nx-dropdown-item>
  </nx-dropdown>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxFormfieldModule, NxDropdownModule],
})
class LongOptionLabelPanelgrowDropdownComponent extends DropdownTest {}

@Component({
  selector: 'test-custom-closed-label-component',
  template: `
    <nx-dropdown [(ngModel)]="value" [placeholder]="placeholder">
      <ng-template nxClosedLabel
        ><i>{{ value }}</i></ng-template
      >
      @for (item of items; track item) {
        <nx-dropdown-item [value]="item.value">{{ item.label }}</nx-dropdown-item>
      }
    </nx-dropdown>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule, FormsModule, NxFormfieldModule],
})
class CustomClosedLabelComponent extends DropdownTest {
  value = 'BMW';
}

@Component({
  selector: 'test-dynamic-dropdown-component',
  template: `<nx-dropdown
    [(ngModel)]="selected"
    [placeholder]="placeholder"
    [panelMinWidth]="panelMinWidth"
    [compareWith]="compareWith"
  >
    @for (item of items; track trackItem(item)) {
      <nx-dropdown-item [value]="item.value">{{ item.label }}</nx-dropdown-item>
    }
  </nx-dropdown>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule, FormsModule],
})
class DynamicDropdownComponent extends DropdownTest {
  compareWith?: NxDropdownCompareWithFn;
  // Replacing `items` has to re-create the options; `track item` would do the same but logs NG0956.
  trackItem = (item: DropdownTestItem) => item;
}

@Component({
  selector: 'test-multi-select-dropdown-component',
  template: `<nx-dropdown [isMultiSelect]="true" [placeholder]="placeholder">
    <nx-dropdown-item value="BMW"></nx-dropdown-item>
    <nx-dropdown-item value="Audi"></nx-dropdown-item>
    <nx-dropdown-item value="Volvo"></nx-dropdown-item>
    <nx-dropdown-item value="Mini"></nx-dropdown-item>
  </nx-dropdown>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule],
})
class MultiSelectDropdownComponent extends DropdownTest {}

@Component({
  selector: 'test-multi-select-simple-binding',
  template: `<nx-dropdown [isMultiSelect]="true" [(value)]="value" [placeholder]="placeholder">
    <nx-dropdown-item value="BMW"></nx-dropdown-item>
    <nx-dropdown-item value="Audi"></nx-dropdown-item>
    <nx-dropdown-item value="Volvo"></nx-dropdown-item>
    <nx-dropdown-item value="Mini"></nx-dropdown-item>
  </nx-dropdown>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule],
})
class MultiSelectSimpleBinding extends DropdownTest {
  value: any = ['Audi', 'Mini'];
}

@Component({
  selector: 'test-multi-select-template-binding',
  template: `<nx-dropdown [isMultiSelect]="true" [(ngModel)]="value" [placeholder]="placeholder">
    <nx-dropdown-item value="BMW"></nx-dropdown-item>
    <nx-dropdown-item value="Audi"></nx-dropdown-item>
    <nx-dropdown-item value="Volvo"></nx-dropdown-item>
    <nx-dropdown-item value="Mini"></nx-dropdown-item>
  </nx-dropdown>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule, FormsModule],
})
class MultiSelectTemplateBinding extends DropdownTest {
  value: any = ['Audi', 'Mini'];
}

@Component({
  selector: 'test-multiselect-reactive-binding',
  template: `<form [formGroup]="testForm">
    <nx-dropdown
      nxLabel="Car brand"
      formControlName="dropdown"
      [isMultiSelect]="true"
      [placeholder]="placeholder"
    >
      <nx-dropdown-item value="BMW">BMW</nx-dropdown-item>
      <nx-dropdown-item value="Audi">Audi</nx-dropdown-item>
      <nx-dropdown-item value="Volvo">Volvo</nx-dropdown-item>
      <nx-dropdown-item value="Mini">Mini</nx-dropdown-item>
    </nx-dropdown>
  </form>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule, ReactiveFormsModule, NxFormfieldModule],
})
class MultiselectReactiveBinding extends DropdownTest {
  testForm = new FormBuilder().group({
    dropdown: [['Audi', 'Mini'], Validators.required],
  });
}

@Component({
  selector: 'test-multi-select-dropdown-content-projection-component',
  template: `<nx-dropdown [isMultiSelect]="true" [placeholder]="placeholder">
    <nx-dropdown-item value="BMW">B</nx-dropdown-item>
    <nx-dropdown-item value="Audi">A</nx-dropdown-item>
    <nx-dropdown-item value="Volvo">V</nx-dropdown-item>
    <nx-dropdown-item value="Mini">M</nx-dropdown-item>
  </nx-dropdown>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule],
})
class MultiSelectDropdownContentProjectionComponent extends DropdownTest {}

@Component({
  selector: 'test-multi-select-dropdown-render-function-component',
  template: `<nx-dropdown
    [isMultiSelect]="true"
    [valueFormatter]="toTextMulti"
    [placeholder]="placeholder"
  >
    <nx-dropdown-item value="BMW"></nx-dropdown-item>
    <nx-dropdown-item value="Audi"></nx-dropdown-item>
    <nx-dropdown-item value="Volvo"></nx-dropdown-item>
    <nx-dropdown-item value="Mini"></nx-dropdown-item>
  </nx-dropdown>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule],
})
class MultiSelectDropdownRenderFunctionComponent extends DropdownTest {
  toTextMulti(value: { map(arg0: (item: any) => any): any[]; toUpperCase(): any }): any {
    if (value) {
      if (Array.isArray(value)) {
        return value.map((item) => item.toUpperCase()).join(', ');
      }
      return value.toUpperCase();
    }
    return '';
  }
}
@Component({
  selector: 'test-dropdown-custom-to-text-function-component',
  template: `<nx-dropdown nxLabel="Car brand" [valueFormatter]="toText" [placeholder]="placeholder">
    <nx-dropdown-item value="BMW"></nx-dropdown-item>
    <nx-dropdown-item value="Audi"></nx-dropdown-item>
    <nx-dropdown-item value="Volvo"></nx-dropdown-item>
    <nx-dropdown-item value="Mini"></nx-dropdown-item>
  </nx-dropdown>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule],
})
class DropdownCustomToTextFunctionComponent extends DropdownTest {
  toText(value: string): string {
    return value ? value.toUpperCase() : '';
  }
}

@Component({
  selector: 'test-filter-dropdown-component',
  template: `<nx-dropdown
    [showFilter]="true"
    nxLabel="Car brand"
    [placeholder]="placeholder"
    (filterResult)="filterResultChanged($event)"
  >
    <nx-dropdown-item value="DE">Germany</nx-dropdown-item>
    <nx-dropdown-item value="IRL">Ireland</nx-dropdown-item>
    <nx-dropdown-item value="SWE">Sweden</nx-dropdown-item>
    <nx-dropdown-item value="IT">Italy</nx-dropdown-item>
    <nx-dropdown-item value="NZ">New Zealand</nx-dropdown-item>
  </nx-dropdown>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule],
})
class FilterDropdownComponent extends DropdownTest {
  filterResultChanged(event: any) {}
}

@Component({
  selector: 'test-filter-dropdown-in-form-component',
  template: `<form [formGroup]="testForm">
    <nx-dropdown formControlName="dropdown" [showFilter]="true" nxLabel="Car brand">
      <nx-dropdown-item value="BMW">BMW</nx-dropdown-item>
      <nx-dropdown-item value="Audi">Audi</nx-dropdown-item>
      <nx-dropdown-item value="Volvo">Volvo</nx-dropdown-item>
      <nx-dropdown-item value="Mini">Mini</nx-dropdown-item>
    </nx-dropdown>
  </form>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule, ReactiveFormsModule],
})
class FilterDropdownInFormComponent extends DropdownTest {
  testForm = new FormBuilder().group({
    dropdown: ['BMW', Validators.required],
  });
}

@Component({
  selector: 'test-filter-dropdown-no-label-component',
  template: `<nx-dropdown [showFilter]="true" nxLabel="Car brand" [placeholder]="placeholder">
    <nx-dropdown-item value="DE"></nx-dropdown-item>
    <nx-dropdown-item value="IRL"></nx-dropdown-item>
    <nx-dropdown-item value="SWE"></nx-dropdown-item>
    <nx-dropdown-item value="IT"></nx-dropdown-item>
  </nx-dropdown>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule],
})
class FilterDropdownNoLabelComponent extends DropdownTest {}

@Component({
  selector: 'test-custom-filter-dropdown-component',
  template: `<nx-dropdown
    [showFilter]="true"
    nxLabel="Car brand"
    [filterFn]="myFilter"
    [placeholder]="placeholder"
  >
    <nx-dropdown-item value="BMW">BMW</nx-dropdown-item>
    <nx-dropdown-item value="Audi">Audi</nx-dropdown-item>
    <nx-dropdown-item value="Volvo">Volvo</nx-dropdown-item>
    <nx-dropdown-item value="Mini">Mini</nx-dropdown-item>
  </nx-dropdown>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule],
})
class CustomFilterDropdownComponent extends DropdownTest {
  myFilter(search: string, itemValue: string) {
    return itemValue.match(new RegExp('^' + search)) !== null;
  }
}

@Component({
  selector: 'test-group-dropdown-component',
  template: `<nx-dropdown nxLabel="Car brand" [placeholder]="placeholder">
    <nx-dropdown-group label="German">
      <nx-dropdown-item value="BMW">BMW</nx-dropdown-item>
    </nx-dropdown-group>
    <nx-dropdown-group label="Swedish">
      <nx-dropdown-item value="Volvo">Volvo</nx-dropdown-item>
    </nx-dropdown-group>
  </nx-dropdown>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule],
})
class GroupDropdownComponent extends DropdownTest {}

@Component({
  selector: 'test-simple-binding-dropdown-component',
  template: `<nx-dropdown nxLabel="Car brand" [(value)]="theValue" [placeholder]="placeholder">
    <nx-dropdown-item value="BMW">BMW</nx-dropdown-item>
    <nx-dropdown-item value="Audi">Audi</nx-dropdown-item>
    <nx-dropdown-item value="Volvo">Volvo</nx-dropdown-item>
    <nx-dropdown-item value="Mini">Mini</nx-dropdown-item>
  </nx-dropdown>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule],
})
class SimpleBindingDropdownComponent extends DropdownTest {
  theValue = 'BMW';
}

@Component({
  selector: 'test-reactive-binding-dropdown-component',
  template: `<form [formGroup]="testForm">
    <nx-dropdown nxLabel="Car brand" formControlName="dropdown" [placeholder]="placeholder">
      <nx-dropdown-item value="BMW">BMW</nx-dropdown-item>
      <nx-dropdown-item value="Audi">Audi</nx-dropdown-item>
      <nx-dropdown-item value="Volvo">Volvo</nx-dropdown-item>
      <nx-dropdown-item value="Mini">Mini</nx-dropdown-item>
    </nx-dropdown>
  </form>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule, ReactiveFormsModule],
})
class ReactiveBindingDropdownComponent extends DropdownTest {
  testForm = new FormBuilder().group({
    dropdown: ['BMW', Validators.required],
  });
}

@Component({
  selector: 'test-reactive-dropdown-update-on-blur-component',
  template: `<form [formGroup]="testForm">
    <nx-dropdown nxLabel="Car brand" formControlName="dropdown">
      <nx-dropdown-item value="BMW">BMW</nx-dropdown-item>
      <nx-dropdown-item value="Audi">Audi</nx-dropdown-item>
      <nx-dropdown-item value="Volvo">Volvo</nx-dropdown-item>
      <nx-dropdown-item value="Mini">Mini</nx-dropdown-item>
    </nx-dropdown>
  </form>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule, ReactiveFormsModule],
})
class ReactiveDropdownUpdateOnBlurComponent extends DropdownTest {
  testForm = new UntypedFormBuilder().group({
    dropdown: new UntypedFormControl(undefined, {
      updateOn: 'blur',
    }),
  });
}

@Component({
  selector: 'test-form-field-dropdown-component',
  template: `<form [formGroup]="testForm">
    <nx-formfield label="Car brand">
      <nx-dropdown nxLabel="Car brand" formControlName="dropdown" [placeholder]="placeholder">
        <nx-dropdown-item value="BMW">BMW</nx-dropdown-item>
        <nx-dropdown-item value="Audi">Audi</nx-dropdown-item>
        <nx-dropdown-item value="Volvo">Volvo</nx-dropdown-item>
        <nx-dropdown-item value="Mini">Mini</nx-dropdown-item>
      </nx-dropdown>
      <div class="c-notification c-notification--error" nxFormfieldError>
        <div class="c-notification__content">
          <p class="c-copy ">Please select a value</p>
        </div>
      </div>
      <div class="c-notification c-notification--info" nxFormfieldNote>
        <div class="c-notification__content">
          <p class="c-copy ">This field is required</p>
        </div>
      </div>
    </nx-formfield>
  </form>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule, NxFormfieldModule, ReactiveFormsModule],
})
class FormFieldDropdownComponent extends DropdownTest {
  testForm = new FormBuilder().group({
    dropdown: [null, Validators.required],
  });
}

@Component({
  selector: 'test-scrolling-test-component',
  template: `<nx-dropdown nxLabel="Car brand" [(value)]="selectedValue" [placeholder]="placeholder">
    <nx-dropdown-item value="BMW">BMW</nx-dropdown-item>
    <nx-dropdown-item value="Audi">Audi</nx-dropdown-item>
    <nx-dropdown-item value="Volvo">Volvo</nx-dropdown-item>
    <nx-dropdown-item value="Mini">Mini</nx-dropdown-item>
    <nx-dropdown-item value="Kia"></nx-dropdown-item>
    <nx-dropdown-item value="Opel"></nx-dropdown-item>
    <nx-dropdown-item value="Vw"></nx-dropdown-item>
    <nx-dropdown-item value="Ferrari"></nx-dropdown-item>
    <nx-dropdown-item value="Porsche"></nx-dropdown-item>
    <nx-dropdown-item value="Lada"></nx-dropdown-item>
  </nx-dropdown>`,
  styles: [
    '::ng-deep .nx-dropdown__panel-body {max-height: 200px!important;}',
    '* { box-sizing: border-box; }',
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule],
})
class ScrollingTestComponent extends DropdownTest {
  selectedValue = 'Kia';
  possibleValues = [
    'BMW',
    'Audi',
    'Volvo',
    'Mini',
    'Kia',
    'Opel',
    'VW',
    'Ferrari',
    'Porsche',
    'Lada',
  ];
}

@Component({
  selector: 'test-tab-index-test-component',
  template: `<nx-dropdown
    nxLabel="Car brand"
    [tabIndex]="tabIndex"
    [disabled]="disabled"
    [placeholder]="placeholder"
  >
    <nx-dropdown-item value="BMW">BMW</nx-dropdown-item>
  </nx-dropdown>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule],
})
class TabIndexTestComponent extends DropdownTest {
  tabIndex = 0;
  disabled = false;
}

@Component({
  selector: 'test-plain-tab-index-test-component',
  template: `<nx-dropdown nxLabel="Car brand" tabindex="5" [placeholder]="placeholder">
    <nx-dropdown-item value="BMW">BMW</nx-dropdown-item>
  </nx-dropdown>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule],
})
class PlainTabIndexTestComponent extends DropdownTest {}

@Component({
  selector: 'test-preselected-test-component',
  template: `<nx-dropdown [(ngModel)]="preselectedValue" [placeholder]="placeholder">
    <nx-dropdown-item value="monarch">a Monarch</nx-dropdown-item>
    <nx-dropdown-item value="dictator">a Dictator</nx-dropdown-item>
  </nx-dropdown>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule, FormsModule],
})
class PreselectedTestComponent extends DropdownTest {
  preselectedValue = 'dictator';
}

@Component({
  selector: 'test-duplicate-items-dropdown-component',
  template: `<nx-dropdown [(ngModel)]="preselectedValue" [placeholder]="placeholder">
    <nx-dropdown-item value="BMW">BMW</nx-dropdown-item>
    <nx-dropdown-item value="BMW">BMW (duplicate)</nx-dropdown-item>
    <nx-dropdown-item value="Audi">Audi</nx-dropdown-item>
  </nx-dropdown>`,
  imports: [NxDropdownModule, FormsModule],
})
class DuplicateItemsDropdownComponent extends DropdownTest {
  preselectedValue = 'BMW';
}

@Component({
  selector: 'test-virtual-scroll-duplicate-items-dropdown',
  template: `<nx-formfield>
    <nx-dropdown [options]="options" [(ngModel)]="model" [virtualScroll]="true"></nx-dropdown>
  </nx-formfield>`,
  imports: [NxFormfieldModule, NxDropdownModule, FormsModule],
})
class VirtualScrollDuplicateItemsDropdown extends DropdownTest {
  model: string | null = 'bmw';
  options = [
    { value: 'bmw', label: 'BMW' },
    { value: 'bmw', label: 'BMW (duplicate)' },
    { value: 'audi', label: 'Audi' },
  ];
}

const mutationCallbacks: (() => void)[] = [];

@Component({
  selector: 'test-deferred-test-component',
  template: `<nx-dropdown nxLabel="Deferred" [placeholder]="placeholder">
    <nx-dropdown-item [value]="value">{{ asyncLabel | async }}</nx-dropdown-item>
  </nx-dropdown>`,
  imports: [NxDropdownModule, AsyncPipe],
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [
    {
      provide: MutationObserverFactory,
      useValue: {
        // Stub out the factory that creates mutation observers for the underlying directive
        // to allows us to flush out the callbacks asynchronously.
        create: (callback: () => void) => {
          console.log('registering mutation observer callback');
          mutationCallbacks.push(callback);
          return {
            observe: () => {},
            disconnect: () => {},
          };
        },
      },
    },
  ],
})
class DeferredTestComponent extends DropdownTest {
  asyncLabel = of('deferred label').pipe(delay(100));
  value = 'value';
}

@Component({
  selector: 'test-dropdown-custom-label-component',
  template: `<nx-dropdown [(ngModel)]="customLabelDropdownValue" [placeholder]="placeholder">
    <ng-template nxClosedLabel>
      <span>{{ customLabelDropdownValue?.prefix }}</span>
    </ng-template>
    @for (item of countryList; track item) {
      <nx-dropdown-item [value]="item"> {{ item.prefix }} ({{ item.countryId }}) </nx-dropdown-item>
    }
  </nx-dropdown>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule, FormsModule],
})
class DropdownCustomLabelComponent extends DropdownTest {
  customLabelDropdownValue: any;

  countryList = [
    {
      prefix: 'USA',
      countryId: 'United States of America',
    },
    {
      prefix: 'DE',
      countryId: 'Germany',
    },
    {
      prefix: 'FR',
      countryId: 'France',
    },
  ];
}

@Component({
  selector: 'test-disabled-item-dropdown',
  template: `<nx-formfield>
    <nx-dropdown>
      <nx-dropdown-item [disabled]="disabled" value="test"><span>label</span></nx-dropdown-item>
    </nx-dropdown>
  </nx-formfield>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxFormfieldModule, NxDropdownModule],
})
class DisabledItemDropdown extends DropdownTest {
  disabled = true;
}

@Component({
  selector: 'test-disabled-item-multi-dropdown',
  template: `<nx-formfield>
    <nx-dropdown [isMultiSelect]="true">
      <nx-dropdown-item [disabled]="disabled" value="test"><span>label</span></nx-dropdown-item>
    </nx-dropdown>
  </nx-formfield>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxFormfieldModule, NxDropdownModule],
})
class DisabledItemMultiDropdown extends DropdownTest {
  disabled = true;
}

@Component({
  selector: 'test-dropdown-on-push',
  template: `<nx-formfield>
    <nx-dropdown>
      <nx-dropdown-item value="test"><span>label</span></nx-dropdown-item>
    </nx-dropdown>
  </nx-formfield>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NxFormfieldModule, NxDropdownModule],
})
class DropdownOnPush extends DropdownTest {}

@Component({
  selector: 'test-dropdown-lazy',
  template: `<nx-formfield>
    <nx-dropdown [options]="options" [(ngModel)]="model" name="dropdown"></nx-dropdown>
  </nx-formfield>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxFormfieldModule, NxDropdownModule, FormsModule],
})
class DropdownLazy extends DropdownTest {
  model: number | null = null;

  options = [
    {
      value: 1,
      label: 'one',
    },
    {
      value: 2,
      label: 'two',
    },
    {
      value: 3,
      label: 'three',
    },
  ];
}

@Component({
  selector: 'test-vertical-align-checkmark-component',
  template: `<nx-dropdown
    nxLabel="Car brand"
    [placeholder]="placeholder"
    [verticalAlignCheckmark]="verticalAlignCheckmark"
  >
    <nx-dropdown-item value="BMW">BMW</nx-dropdown-item>
  </nx-dropdown>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule],
})
class VerticalAlignCheckmarkComponent extends DropdownTest {
  verticalAlignCheckmark: VerticalAlignCheckmark = 'top';
}

@Component({
  selector: 'test-test-select-on-focus',
  template: `
    <nx-dropdown selectOnFocus>
      <nx-dropdown-item value="BMW">BMW</nx-dropdown-item>
    </nx-dropdown>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule, SelectOnFocusDirective],
})
class TestSelectOnFocus extends DropdownTest {}

@Component({
  selector: 'test-tooltip-programmatic-update-component',
  template: `<form [formGroup]="form">
    <nx-dropdown nxLabel="Car brand" formControlName="car">
      <nx-dropdown-item value="BMW">BMW</nx-dropdown-item>
      <nx-dropdown-item value="LONG"
        >A very very very long car brand label that will overflow</nx-dropdown-item
      >
    </nx-dropdown>
  </form>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule, ReactiveFormsModule],
})
class TooltipProgrammaticUpdateComponent extends DropdownTest {
  form = new FormBuilder().group({ car: ['BMW'] });
}

@Component({
  selector: 'test-virtual-scroll-typeahead-dropdown',
  template: `<nx-formfield>
    <nx-dropdown
      [options]="options"
      [(ngModel)]="model"
      name="dropdown"
      [virtualScroll]="true"
    ></nx-dropdown>
  </nx-formfield>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxFormfieldModule, NxDropdownModule, FormsModule],
})
class VirtualScrollTypeaheadDropdown extends DropdownTest {
  model: string | null = null;

  options = [
    { value: 'apple', label: 'Apple' },
    { value: 'apricot', label: 'Apricot' },
    { value: 'avocado', label: 'Avocado' },
    { value: 'banana', label: 'Banana' },
    { value: 'blueberry', label: 'Blueberry' },
    { value: 'cherry', label: 'Cherry' },
    { value: 'pineapple', label: 'Pineapple' },
  ];
}

// Basic virtual scroll
@Component({
  selector: 'test-virtual-scroll-dropdown',
  template: `<nx-formfield>
    <nx-dropdown [options]="options" [(ngModel)]="model" [virtualScroll]="true"></nx-dropdown>
  </nx-formfield>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxFormfieldModule, NxDropdownModule, FormsModule],
})
class VirtualScrollDropdown extends DropdownTest {
  model: string | null = null;
  options = [
    { value: 'bmw', label: 'BMW' },
    { value: 'audi', label: 'Audi' },
    { value: 'volvo', label: 'Volvo' },
    { value: 'mini', label: 'Mini' },
  ];
}

// With filter
@Component({
  selector: 'test-virtual-scroll-filter-dropdown',
  template: `<nx-formfield>
    <nx-dropdown
      [options]="options"
      [(ngModel)]="model"
      [virtualScroll]="true"
      [showFilter]="true"
    ></nx-dropdown>
  </nx-formfield>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxFormfieldModule, NxDropdownModule, FormsModule],
})
class VirtualScrollFilterDropdown extends DropdownTest {
  model: string | null = null;
  options = [
    { value: 'de', label: 'Germany' },
    { value: 'irl', label: 'Ireland' },
    { value: 'swe', label: 'Sweden' },
    { value: 'it', label: 'Italy' },
  ];
}

// Multi-select
@Component({
  selector: 'test-virtual-scroll-multi-select-dropdown',
  template: `<nx-formfield>
    <nx-dropdown
      [options]="options"
      [(ngModel)]="model"
      [virtualScroll]="true"
      [isMultiSelect]="true"
    ></nx-dropdown>
  </nx-formfield>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxFormfieldModule, NxDropdownModule, FormsModule],
})
class VirtualScrollMultiSelectDropdown extends DropdownTest {
  model: string[] = [];
  options = [
    { value: 'bmw', label: 'BMW' },
    { value: 'audi', label: 'Audi' },
    { value: 'volvo', label: 'Volvo' },
  ];
}

// Large dataset
@Component({
  selector: 'test-virtual-scroll-large-dataset-dropdown',
  template: `<nx-formfield>
    <nx-dropdown [options]="options" [(ngModel)]="model" [virtualScroll]="true"></nx-dropdown>
  </nx-formfield>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxFormfieldModule, NxDropdownModule, FormsModule],
})
class VirtualScrollLargeDatasetDropdown extends DropdownTest {
  model: number | null = null;
  options = Array.from({ length: 1000 }, (_, i) => ({
    value: i,
    label: `Item ${i + 1}`,
  }));
}

// Pre-selected value
@Component({
  selector: 'test-virtual-scroll-preselected-dropdown',
  template: `<nx-formfield>
    <nx-dropdown [options]="options" [(ngModel)]="model" [virtualScroll]="true"></nx-dropdown>
  </nx-formfield>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxFormfieldModule, NxDropdownModule, FormsModule],
})
class VirtualScrollPreselectedDropdown extends DropdownTest {
  model: string | null = 'volvo';
  options = [
    { value: 'bmw', label: 'BMW' },
    { value: 'audi', label: 'Audi' },
    { value: 'volvo', label: 'Volvo' },
    { value: 'mini', label: 'Mini' },
  ];
}

// Custom item template - options array without virtual scroll
@Component({
  selector: 'test-item-template-dropdown',
  template: `<nx-formfield>
    <nx-dropdown [options]="options" [(ngModel)]="model">
      <ng-template #nxDropdownItemTemplate let-car let-idx="index" let-sel="selected">
        <span class="custom-car-item" [attr.data-index]="idx" [attr.data-selected]="sel"
          >{{ car.brand }} - {{ car.icon }}</span
        >
      </ng-template>
    </nx-dropdown>
  </nx-formfield>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxFormfieldModule, NxDropdownModule, FormsModule],
})
class ItemTemplateDropdown extends DropdownTest {
  model: {
    id: string;
    brand: string;
    icon: string;
  } | null = null;
  options = [
    { value: { id: '1', brand: 'BMW', icon: 'car-bmw' }, label: 'BMW' },
    { value: { id: '2', brand: 'Audi', icon: 'car-audi' }, label: 'Audi' },
    { value: { id: '3', brand: 'Volvo', icon: 'car-volvo' }, label: 'Volvo' },
  ];
}

// Custom item template - with virtual scroll
@Component({
  selector: 'test-item-template-virtual-scroll-dropdown',
  template: `<nx-formfield>
    <nx-dropdown [options]="options" [(ngModel)]="model" [virtualScroll]="true">
      <ng-template #nxDropdownItemTemplate let-car let-idx="index" let-sel="selected">
        <span class="custom-car-item" [attr.data-index]="idx" [attr.data-selected]="sel"
          >{{ car.brand }} - {{ car.icon }}</span
        >
      </ng-template>
    </nx-dropdown>
  </nx-formfield>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxFormfieldModule, NxDropdownModule, FormsModule],
})
class ItemTemplateVirtualScrollDropdown extends DropdownTest {
  model: {
    id: string;
    brand: string;
    icon: string;
  } | null = null;
  options = [
    { value: { id: '1', brand: 'BMW', icon: 'car-bmw' }, label: 'BMW' },
    { value: { id: '2', brand: 'Audi', icon: 'car-audi' }, label: 'Audi' },
    { value: { id: '3', brand: 'Volvo', icon: 'car-volvo' }, label: 'Volvo' },
  ];
}
