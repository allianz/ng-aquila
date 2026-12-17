import { NxErrorComponent } from '@allianz/ng-aquila/base';
import { ALLIANZ_ONE } from '@allianz/ng-aquila/config/allianz-one/token';
import {
  AppearanceType,
  NxFormfieldComponent,
  NxFormfieldErrorDirective,
  NxFormfieldModule,
} from '@allianz/ng-aquila/formfield';
import { NxAbstractControl } from '@allianz/ng-aquila/shared';
import { NX_SURFACE, NxSurface } from '@allianz/ng-aquila/surface';
import { NxTooltipDirective } from '@allianz/ng-aquila/tooltip';
import {
  DOWN_ARROW,
  END,
  ESCAPE,
  HOME,
  LEFT_ARROW,
  RIGHT_ARROW,
  TAB,
  UP_ARROW,
} from '@angular/cdk/keycodes';
import { OverlayModule } from '@angular/cdk/overlay';
import {
  ComponentHarness,
  HarnessLoader,
  LocatorFactory,
  parallel,
  TestElement,
} from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  createComponent,
  createEnvironmentInjector,
  Directive,
  EnvironmentInjector,
  Injectable,
  NgZone,
  signal,
  Type,
  ViewChild,
} from '@angular/core';
import { ComponentFixture, fakeAsync, flush, TestBed, tick } from '@angular/core/testing';
import {
  FormBuilder,
  FormControl,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { By } from '@angular/platform-browser';

import { dispatchKeyboardEvent } from '../../cdk-test-utils';
import { NxDropdownIntl } from '../dropdown';
import { NxDropdownModule } from '../dropdown.module';
import { NxMultiSelectComponent, NxMultiSelectFilterFn } from './multi-select.component';
import { MultiSelectOptionHarness } from './multi-select-option.test-utils';

@Injectable()
class CustomIntl extends NxDropdownIntl {
  selectAll = 'Test select all';
  clearAll = 'Test clear all';
}
class MultiSelectHarness extends ComponentHarness {
  static hostSelector = 'nx-multi-select';

  private readonly documentRootLocator: LocatorFactory = this.documentRootLocatorFactory();

  getValue = this.locatorFor('.value');

  getPanel = this.documentRootLocator.locatorForOptional('.panel');

  getOverlayPane = this.documentRootLocator.locatorForOptional('.cdk-overlay-pane');

  getBackdrop = this.documentRootLocator.locatorFor('.cdk-overlay-backdrop');

  getOptions = this.documentRootLocator.locatorForAll(MultiSelectOptionHarness);

  getGroups = this.documentRootLocator.locatorForAll('.panel .group');

  getGroupLabels = this.documentRootLocator.locatorForAll('.panel .group-label');

  async getGroupLabelTexts() {
    const labels = await this.getGroupLabels();
    return parallel(() => labels.map((label) => label.text()));
  }

  async getOptionLabelTexts() {
    const options = await this.getOptions();
    return parallel(() => options.map((option) => option.getLabelText()));
  }

  getSelectAllButton = this.documentRootLocator.locatorForOptional('nx-multi-select-all');

  getClearAllButton = this.documentRootLocator.locatorForOptional('.actions button');

  getFilter = this.documentRootLocator.locatorForOptional('.filter input');

  getPanelHeader = this.documentRootLocator.locatorForOptional('.panel-header');

  getClearFilterButton = this.documentRootLocator.locatorFor('.filter .clear');

  getDivider = this.documentRootLocator.locatorForOptional('.divider');

  getBadge = this.locatorForOptional('.value nx-badge');

  getCheckmark = this.documentRootLocator.locatorForOptional('nx-multi-select-all .is-selected');

  getIndeterminate = this.documentRootLocator.locatorForOptional(
    'nx-multi-select-all .nx-checkbox__indeterminate-indicator',
  );

  getLockedHint = this.documentRootLocator.locatorForOptional('.panel .cdk-visually-hidden');

  async getLockedHintText() {
    const hint = await this.getLockedHint();
    return hint ? hint.text() : null;
  }

  async clickOptions(indexes: number[]) {
    const options = await this.getOptions();
    for (const i of indexes) {
      await options[i].click();
    }
  }

  async getValueText() {
    const label = await this.getValue();
    return label.text();
  }

  async setFilter(query: string) {
    const filter = await this.getFilter();
    if (!filter) {
      throw Error('Filter input not found');
    }
    await filter?.setInputValue(query);
    await filter?.dispatchEvent('input');
  }

  async clickClearFilter() {
    const button = await this.getClearFilterButton();
    await button.click();
  }

  async clickSelectAll() {
    const button = await this.getSelectAllButton();
    await button?.click();
  }

  async clickClearAll() {
    const button = await this.getClearAllButton();
    await button?.click();
  }

  async click() {
    const trigger = await this.getValue();
    await trigger.click();
  }

  async clickOption(index: number) {
    const options = await this.getOptions();
    await options[index].click();
  }

  async isOpen() {
    const panel = await this.getPanel();
    return panel !== null;
  }

  async clickBackdrop() {
    const backdrop = await this.getBackdrop();
    await backdrop?.click();
  }

  async closeWithEsc() {
    document.body.dispatchEvent(new KeyboardEvent('keydown', { keyCode: ESCAPE }));
    await this.forceStabilize();
  }

  async pressKey(key: string, keyCode?: number, altKey?: boolean) {
    const isOpen = await this.isOpen();
    if (isOpen) {
      const panel = await this.getPanel();
      panel?.dispatchEvent('keydown', { key, keyCode, altKey });
    } else {
      const value = await this.getValue();
      value.dispatchEvent('keydown', { key, keyCode, altKey });
    }
  }
}

describe('NxMultiSelectComponent', () => {
  let fixture: ComponentFixture<DropdownTest>;
  let testInstance: DropdownTest;
  let multiSelectInstance: NxMultiSelectComponent<any, any>;
  let loader: HarnessLoader;
  let multiSelectHarness: MultiSelectHarness;

  async function configureTestingModule() {
    return TestBed.configureTestingModule({
      imports: [
        CommonModule,
        OverlayModule,
        NxDropdownModule,
        FormsModule,
        ReactiveFormsModule,
        NxFormfieldModule,
        BasicMultiSelectComponent,
        SurfaceMultiSelectComponent,
        A1MultiSelectComponent,
        ComplexMultiSelectComponent,
        ReactiveMultiSelectComponent,
        IntlOverrideMultiSelect,
        ErrorMultiSelectComponent,
        MultiSelectWithFilterComponent,
        MultiSelectFilterInFormComponent,
      ],
    }).compileComponents();
  }

  function createFixture(component: Type<DropdownTest>) {
    fixture = TestBed.createComponent(component);
    fixture.detectChanges();
    testInstance = fixture.componentInstance;
    multiSelectInstance = testInstance.multiSelect;
  }

  async function createTestComponent(component: Type<DropdownTest>) {
    createFixture(component);
    loader = TestbedHarnessEnvironment.loader(fixture);
    multiSelectHarness = await loader.getHarness(MultiSelectHarness);
  }

  beforeEach(async () => {
    await configureTestingModule();
  });

  describe('basic', () => {
    beforeEach(async () => {
      await createTestComponent(BasicMultiSelectComponent);
    });

    it('has an empty label', async () => {
      const label = await multiSelectHarness.getValue();
      expect(await label.text()).toBe('');
    });

    it('is closed', async () => {
      expect(await multiSelectHarness.isOpen()).toBe(false);
    });

    it('does not point the formfield label at the non-labelable trigger', () => {
      expect(fixture.nativeElement.querySelector('.nx-formfield__label').hasAttribute('for')).toBe(
        false,
      );
    });

    // `<label for>` cannot reach the trigger, since the id sits on the nx-multi-select host.
    // A mouse user can do nothing with a focused trigger, so the label opens the panel too.
    it('focuses the trigger and opens the panel when the formfield label is clicked', async () => {
      const trigger = fixture.nativeElement.querySelector('.value');

      fixture.nativeElement.querySelector('.nx-formfield__label').click();

      expect(document.activeElement).toBe(trigger);
      expect(await multiSelectHarness.isOpen()).toBe(true);
    });

    it('has the aria attributes', async () => {
      const value = await multiSelectHarness.getValue();

      const [role, id, ariaControls, ariaHaspopup, ariaExpanded, ariaLabelledBy] = await parallel(
        () => [
          value.getAttribute('role'),
          value.getAttribute('id'),
          value.getAttribute('aria-controls'),
          value.getAttribute('aria-haspopup'),
          value.getAttribute('aria-expanded'),
          value.getAttribute('aria-labelledby'),
        ],
      );

      expect(id).toMatch(/nx-multi-select-\d+$/);
      expect(ariaControls).toBe(`${multiSelectInstance.id}-combobox`);
      expect(ariaHaspopup).toBe('listbox');
    });

    it('does not leak an ancestor surface into its own content', async () => {
      await createTestComponent(SurfaceMultiSelectComponent);

      const multiSelectDebugElement = fixture.debugElement.query(
        By.directive(NxMultiSelectComponent),
      );
      expect(multiSelectDebugElement.injector.get(NX_SURFACE)).toBeUndefined();
    });

    it('should set the tabindex of the select to -1 if disabled', fakeAsync(() => {
      createFixture(TabIndexMultiSelectComponent);
      const multiSelectElement = fixture.nativeElement.querySelector('nx-multi-select .value');
      expect(multiSelectElement.getAttribute('tabindex')).toBe('0');

      (fixture.componentInstance as TabIndexMultiSelectComponent).disabled = true;
      fixture.detectChanges();
      expect(multiSelectElement.getAttribute('tabindex')).toBe('-1');
    }));

    describe('setReadonly via NxAbstractControl', () => {
      let control: NxAbstractControl;

      beforeEach(() => {
        control = fixture.debugElement
          .query(By.directive(NxMultiSelectComponent))
          .injector.get(NxAbstractControl);
      });

      it('is provided by the multi select', () => {
        expect(control).toBe(multiSelectInstance);
      });

      it('toggles the readonly state', () => {
        const host: HTMLElement = fixture.nativeElement.querySelector('nx-multi-select');
        const trigger: HTMLElement = fixture.nativeElement.querySelector('.value');

        control.setReadonly(true);
        fixture.detectChanges();
        expect(multiSelectInstance.readonly).toBe(true);
        expect(host).toHaveClass('is-readonly');
        expect(host.getAttribute('readonly')).toBe('true');
        expect(trigger.getAttribute('aria-disabled')).toBe('true');

        control.setReadonly(false);
        fixture.detectChanges();
        expect(multiSelectInstance.readonly).toBe(false);
        expect(host).not.toHaveClass('is-readonly');
        expect(host.getAttribute('readonly')).toBeNull();
        expect(trigger.getAttribute('aria-disabled')).toBe('false');
      });

      it('does not open the panel while readonly', async () => {
        control.setReadonly(true);
        fixture.detectChanges();

        await multiSelectHarness.click();

        expect(await multiSelectHarness.isOpen()).toBe(false);
      });
    });

    describe('when clicking the multi select', () => {
      beforeEach(async () => {
        await multiSelectHarness.click();
      });

      it('opens the panel', async () => {
        expect(await multiSelectHarness.isOpen()).toBe(true);
      });

      describe('and clicking the backdrop', () => {
        beforeEach(async () => {
          vi.spyOn(multiSelectInstance.openedChange, 'emit').mockReturnValue(undefined);
          await multiSelectHarness.clickBackdrop();
        });

        it('closes the panel', async () => {
          expect(await multiSelectHarness.isOpen()).toBe(false);
          expect(multiSelectInstance.openedChange.emit).toHaveBeenCalledTimes(1);
          expect(multiSelectInstance.openedChange.emit).toHaveBeenCalledWith(false);
        });
      });
    });

    describe('providers', () => {
      it('should overwrite intl class for i18n', async () => {
        await createTestComponent(IntlOverrideMultiSelect);
        await multiSelectHarness.click();

        expect(await (await multiSelectHarness.getSelectAllButton())?.text()).toBe(
          'Test select all',
        );
      });

      it('should be possible to override Intl class from parent injector', async () => {
        TestBed.resetTestingModule()
          .configureTestingModule({
            imports: [BasicMultiSelectComponent],
            providers: [{ provide: NxDropdownIntl, useClass: CustomIntl }],
          })
          .compileComponents();
        await createTestComponent(BasicMultiSelectComponent);
        await multiSelectHarness.click();

        expect(await (await multiSelectHarness.getSelectAllButton())?.text()).toBe(
          'Test select all',
        );
      });
    });

    describe('when open', () => {
      beforeEach(async () => {
        await multiSelectHarness.click();
      });

      it('should not add ng-touched class when dropdown is opened', async () => {
        const hasNgTouchedClass =
          multiSelectInstance.elementRef.nativeElement.classList.contains('ng-touched');
        expect(hasNgTouchedClass).toBe(false);
      });

      it('focuses the filter', fakeAsync(async () => {
        flush();
        const filter = await multiSelectHarness.getFilter();
        expect(await filter?.isFocused()).toBe(true);
      }));

      describe('when focusing another element in the panel', () => {
        beforeEach(async () => {
          const panel = await multiSelectHarness.getPanel();
          await panel?.focus();
        });

        it('focuses the filter', async () => {
          const filter = await multiSelectHarness.getFilter();
          expect(await filter?.isFocused()).toBe(true);
        });
      });

      it('shows new options that replace the old ones', async () => {
        testInstance.options = ['Fiat', 'Seat'];
        fixture.detectChanges();

        const options = await multiSelectHarness.getOptions();
        expect(options).toHaveLength(2);
        expect(await options[0].getLabelText()).toBe('Fiat');
      });

      describe('replacing the options after highlighting one', () => {
        async function activeLabel(): Promise<string | null> {
          for (const option of await multiSelectHarness.getOptions()) {
            if (await option.isActive()) {
              return option.getLabelText();
            }
          }
          return null;
        }

        beforeEach(async () => {
          await multiSelectHarness.pressKey('ArrowDown', DOWN_ARROW);
          await multiSelectHarness.pressKey('ArrowDown', DOWN_ARROW);
        });

        it('keeps the highlight on that option when options are added above it', async () => {
          const highlighted = await activeLabel();
          testInstance.options = ['Fiat', 'Seat', ...testInstance.options];
          fixture.detectChanges();
          expect(await activeLabel()).toBe(highlighted);
        });

        it('does not use the highlight of the last opening when options arrive while opening', async () => {
          await multiSelectHarness.pressKey('Tab', TAB);
          expect(await multiSelectHarness.isOpen()).toBe(false);
          (fixture.nativeElement.querySelector('.value') as HTMLElement).click();
          testInstance.options = [...testInstance.options];
          fixture.detectChanges();
          await fixture.whenStable();
          expect(await activeLabel()).toBe(testInstance.options[0]);
        });

        it('highlights the first option when the highlighted one is gone', async () => {
          const highlighted = await activeLabel();
          testInstance.options = testInstance.options.filter((option) => option !== highlighted);
          fixture.detectChanges();
          expect(await activeLabel()).toBe(testInstance.options[0]);
        });
      });

      it('shows all options', async () => {
        const options = await multiSelectHarness.getOptions();
        expect(options).toHaveLength(5);

        for (const [i, option] of testInstance.options.entries()) {
          expect(await options[i].getLabelText()).toBe(option);
        }
      });

      it('has no selected option', async () => {
        const options = await multiSelectHarness.getOptions();
        for (const option of options) {
          expect(await option.isSelected()).toBe(false);
        }
      });

      it('has no disabled option', async () => {
        const options = await multiSelectHarness.getOptions();
        for (const option of options) {
          expect(await option.isDisabled()).toBe(false);
        }
      });

      it('has the aria attributes on the input filter', async () => {
        const filter = (await multiSelectHarness.getFilter()) as TestElement;
        const [role, ariaExpanded, ariaLabelledBy] = await parallel(() => [
          filter.getAttribute('role'),
          filter.getAttribute('aria-expanded'),
          filter.getAttribute('aria-labelledby'),
        ]);
        expect(ariaExpanded).toBe('true');
        expect(role).toBe('combobox');
        // Labelled by the formfield label only - referencing the combobox's own id would
        // make the selected value be announced twice (as value and as name).
        expect(ariaLabelledBy).toBe(`${testInstance.formField.labelId}`);
      });

      it('has the aria attributes on the panel', async () => {
        const panel = (await multiSelectHarness.getPanel()) as TestElement;
        const [role, ariaOwns, ariaExpanded, ariaLabelledBy] = await parallel(() => [
          panel.getAttribute('role'),
          panel.getAttribute('aria-owns'),
          panel.getAttribute('aria-expanded'),
          panel.getAttribute('aria-labelledby'),
        ]);

        expect(ariaOwns).toBe(`${multiSelectInstance.id}-combobox`);
        expect(ariaLabelledBy).toBe(`${testInstance.formField.labelId}`);
      });

      it('has no select all & clear all buttons', async () => {
        multiSelectInstance.disableSelectAll = true;
        fixture.detectChanges();

        expect(await multiSelectHarness.getSelectAllButton()).toBeNull();
      });
    });

    describe('when selecting options', () => {
      beforeEach(async () => {
        await multiSelectHarness.click();

        await multiSelectHarness.clickOptions([3, 0]);
      });

      it('has checked the options', async () => {
        const options = await multiSelectHarness.getOptions();
        expect(await options[0].isSelected()).toBe(true);
        expect(await options[3].isSelected()).toBe(true);
      });

      it('shows the value in the label', async () => {
        expect(await multiSelectHarness.getValueText()).toBe('BMW, Mini(2)');
      });

      it('updates the model', () => {
        expect(testInstance.model).toEqual(['BMW', 'Mini']);
      });

      it('should show divider line when close and reopen', async () => {
        await multiSelectHarness.closeWithEsc();
        await multiSelectHarness.click();
        const divider = await multiSelectHarness.getDivider();

        expect(divider).not.toBeNull();
      });

      it('should have ng-touched class when closed panel and blur', async () => {
        await multiSelectHarness.closeWithEsc();
        const value = await multiSelectHarness.getValue();
        await value.blur();
        const hasNgTouchedClass =
          multiSelectInstance.elementRef.nativeElement.classList.contains('ng-touched');

        expect(hasNgTouchedClass).toBe(true);
      });

      it('should sort correctly when filter', async () => {
        await multiSelectHarness.closeWithEsc();
        await multiSelectHarness.click();
        await multiSelectHarness.setFilter('m');
        expect(multiSelectInstance.listItems).toEqual(['BMW', 'Mini', 'Mercedes']);
        expect(multiSelectInstance._divider).toBe(1);
      });

      it('should go into error state when error state matcher is true', fakeAsync(() => {
        createFixture(BasicMultiSelectComponent);
        fixture.detectChanges();
        const spy = vi.fn();
        const stateChangesSubscription = multiSelectInstance.stateChanges.subscribe(spy);
        // quick hack to replace the default matcher without any large
        // TestBed magic

        (multiSelectInstance['_errorStateMatcher'] as any) = { isErrorState: () => true }; // workaround: accessing private class member
        fixture.detectChanges();
        flush();
        expect(multiSelectInstance.errorState).toBe(true);
        expect(spy).toHaveBeenCalled();

        stateChangesSubscription.unsubscribe();
      }));

      it('should add aria-describedby and aria-invalid', async () => {
        await createTestComponent(ErrorMultiSelectComponent);
        const input = await multiSelectHarness.getValue();
        const ariaInvalid = await input.getAttribute('aria-invalid');
        expect(ariaInvalid).toBe('false');

        await multiSelectHarness.click();
        await multiSelectHarness.closeWithEsc();
        const input2 = await multiSelectHarness.getValue();
        const error = (testInstance as ErrorMultiSelectComponent).error;

        await input2.blur();
        fixture.detectChanges();
        const ariaDescribedBy2 = await input2.getAttribute('aria-describedby');
        const ariaInvalid2 = await input2.getAttribute('aria-invalid');

        expect(ariaDescribedBy2).toBe(error.id());
        expect(ariaInvalid2).toBe('true');
      });

      describe('and using "clear" button', () => {
        beforeEach(async () => {
          await multiSelectInstance._clear();
        });

        it('has no selected options', async () => {
          const options = await multiSelectHarness.getOptions();
          expect(await options[0].isSelected()).toBe(false);
          expect(await options[3].isSelected()).toBe(false);
        });

        it('has an empty label', async () => {
          expect(await multiSelectHarness.getValueText()).toBe('');
        });

        it('updates the model', async () => {
          expect(testInstance.model).toEqual([]);
        });
      });

      describe('when using "select all"', () => {
        beforeEach(async () => {
          await multiSelectHarness.clickSelectAll();
        });

        it('has selected all options', async () => {
          const options = await multiSelectHarness.getOptions();
          for (const option of options) {
            expect(await option.isSelected()).toBe(true);
          }
        });

        it('selected only visible option when filter', async () => {
          await multiSelectHarness.clickSelectAll(); // to clear
          await multiSelectHarness.setFilter('i');
          await multiSelectHarness.clickSelectAll();

          expect(testInstance.model).toEqual(['Audi', 'Mini']);
        });

        it('unselect only visible option when filter', async () => {
          await multiSelectHarness.setFilter('Audi');
          await multiSelectHarness.clickSelectAll(); // to remove audi

          expect(testInstance.model).toEqual(['BMW', 'Volvo', 'Mini', 'Mercedes']);
        });

        it('show indeterminate when not all options selected', async () => {
          await multiSelectHarness.setFilter('Audi');
          await multiSelectHarness.clickSelectAll(); // to remove audi

          const indeterminate = await multiSelectHarness.getIndeterminate();

          expect(indeterminate).toBeTruthy();
        });

        it('show checkmark when all options selected', async () => {
          const checkmark = await multiSelectHarness.getCheckmark();
          expect(checkmark).toBeTruthy();
        });

        it('shows the value in the trigger', async () => {
          expect(await multiSelectHarness.getValueText()).toBe(
            'BMW, Audi, Volvo, Mini, Mercedes(5)',
          );
        });

        it('updates the model', async () => {
          expect(testInstance.model).toEqual(['BMW', 'Audi', 'Volvo', 'Mini', 'Mercedes']);
        });

        describe('and deselecting all', () => {
          beforeEach(async () => {
            await multiSelectHarness.clickSelectAll();
          });

          it('has no selected options', async () => {
            const options = await multiSelectHarness.getOptions();
            for (const option of options) {
              expect(await option.isSelected()).toBe(false);
            }
          });

          it('shows the value in the trigger', async () => {
            expect(await multiSelectHarness.getValueText()).toBe('');
          });

          it('updates the model', async () => {
            expect(testInstance.model).toEqual([]);
          });
        });
      });
    });

    describe('when opening using the keyboard', () => {
      describe('and opening using SPACE', () => {
        beforeEach(async () => {
          await multiSelectHarness.pressKey('Enter');
        });

        it('is open', async () => {
          expect(await multiSelectHarness.isOpen()).toBe(true);
        });
      });

      describe('and opening using ARROW DOWN', () => {
        beforeEach(async () => {
          await multiSelectHarness.pressKey('ArrowDown', DOWN_ARROW, true);
        });

        it('is open', async () => {
          expect(await multiSelectHarness.isOpen()).toBe(true);
        });
      });

      describe('and opening using ARROW UP', () => {
        beforeEach(async () => {
          await multiSelectHarness.pressKey('ArrowUp', UP_ARROW, true);
        });

        it('is open', async () => {
          expect(await multiSelectHarness.isOpen()).toBe(true);
        });
      });

      describe('and opening using HOME key', () => {
        beforeEach(async () => {
          await multiSelectHarness.pressKey('Home', HOME, true);
        });

        it('is open', async () => {
          expect(await multiSelectHarness.isOpen()).toBe(true);
        });
      });

      describe('and opening using END key', () => {
        beforeEach(async () => {
          await multiSelectHarness.pressKey('End', END, true);
        });

        it('is open', async () => {
          expect(await multiSelectHarness.isOpen()).toBe(true);
        });

        it('hilight last option', async () => {
          const options = await multiSelectHarness.getOptions();
          expect(await options[options.length - 1].isActive()).toBe(true);
        });
      });

      describe('and opening using ALT and ARROW DOWN', () => {
        beforeEach(async () => {
          await multiSelectHarness.pressKey('ArrowDown', DOWN_ARROW, true);
        });

        it('is open', async () => {
          expect(await multiSelectHarness.isOpen()).toBe(true);
        });
      });

      describe('and opening using ALT and ARROW UP', () => {
        beforeEach(async () => {
          await multiSelectHarness.pressKey('ArrowUp', UP_ARROW, true);
        });

        it('is open', async () => {
          expect(await multiSelectHarness.isOpen()).toBe(true);
        });
      });

      describe('and opening using ALT and ARROW LEFT', () => {
        beforeEach(async () => {
          await multiSelectHarness.pressKey('ArrowLeft', LEFT_ARROW, true);
        });

        it('is open', async () => {
          expect(await multiSelectHarness.isOpen()).toBe(true);
        });
      });

      describe('and opening using ALT and ARROW RIGHT', () => {
        beforeEach(async () => {
          await multiSelectHarness.pressKey('ArrowRight', RIGHT_ARROW, true);
        });

        it('is open', async () => {
          expect(await multiSelectHarness.isOpen()).toBe(true);
        });
      });

      describe('and opening using ENTER', () => {
        beforeEach(async () => {
          await multiSelectHarness.pressKey(' ');
        });

        it('is open', async () => {
          expect(await multiSelectHarness.isOpen()).toBe(true);
        });

        describe('and closing using ESC', () => {
          beforeEach(async () => {
            vi.spyOn(multiSelectInstance.openedChange, 'emit').mockReturnValue(undefined);
            await multiSelectHarness.closeWithEsc();
          });

          it('is closed', async () => {
            expect(await multiSelectHarness.isOpen()).toBe(false);
            expect(multiSelectInstance.openedChange.emit).toHaveBeenCalledTimes(1);
            expect(multiSelectInstance.openedChange.emit).toHaveBeenCalledWith(false);
          });
        });

        describe('and tabing out', () => {
          beforeEach(async () => {
            vi.spyOn(multiSelectInstance.openedChange, 'emit').mockReturnValue(undefined);
            await multiSelectHarness.pressKey('Tab', TAB);
          });

          it('is closed', async () => {
            expect(await multiSelectHarness.isOpen()).toBe(false);
            expect(multiSelectInstance.openedChange.emit).toHaveBeenCalledTimes(1);
            expect(multiSelectInstance.openedChange.emit).toHaveBeenCalledWith(false);
          });
        });
      });

      describe('and opening using keyboard shortcut', () => {
        beforeEach(async () => {
          await multiSelectHarness.pressKey('c', undefined, true);
        });

        it('should not open', async () => {
          expect(await multiSelectHarness.isOpen()).toBe(false);
        });
      });
    });

    describe('when navigating using keyboard', () => {
      beforeEach(async () => {
        await multiSelectHarness.click();
      });

      it('does not select the option highlighted before closing when reopening with ENTER', async () => {
        const model = testInstance.model;
        await multiSelectHarness.pressKey('ArrowDown', DOWN_ARROW);
        await multiSelectHarness.pressKey('ArrowDown', DOWN_ARROW);
        await multiSelectHarness.pressKey('Tab', TAB);
        expect(await multiSelectHarness.isOpen()).toBe(false);

        await multiSelectHarness.pressKey('Enter');
        expect(await multiSelectHarness.isOpen()).toBe(true);
        expect(testInstance.model).toEqual(model);
      });

      describe('and navigate to next option', () => {
        beforeEach(async () => {
          await multiSelectHarness.pressKey('ArrowDown', DOWN_ARROW);
          await multiSelectHarness.pressKey('ArrowDown', DOWN_ARROW);
        });

        it('sets the first option active', async () => {
          const options = await multiSelectHarness.getOptions();
          expect(await options[1].isActive()).toBe(true);
        });

        describe('and navigate to the next option', () => {
          beforeEach(async () => {
            await multiSelectHarness.pressKey('ArrowDown', DOWN_ARROW);
          });

          it('sets the third option active', async () => {
            const options = await multiSelectHarness.getOptions();
            expect(await options[2].isActive()).toBe(true);
          });

          describe('navigate to previous option', () => {
            beforeEach(async () => {
              await multiSelectHarness.pressKey('ArrowUp', UP_ARROW);
            });

            it('sets the second option active', async () => {
              const options = await multiSelectHarness.getOptions();
              expect(await options[1].isActive()).toBe(true);
            });
          });
        });
      });

      describe('selecting using keyboard', () => {
        beforeEach(async () => {
          await multiSelectHarness.pressKey('ArrowDown', DOWN_ARROW);
          await multiSelectHarness.pressKey(' ');
        });

        it('selects the first option', async () => {
          const options = await multiSelectHarness.getOptions();
          expect(await options[0].isSelected()).toBe(true);
        });

        describe('and deselecting', () => {
          beforeEach(async () => {
            await multiSelectHarness.pressKey('Enter');
          });

          it('deselects the first option', async () => {
            const options = await multiSelectHarness.getOptions();
            expect(await options[0].isSelected()).toBe(false);
          });
        });
      });

      describe('filtering the options', () => {
        beforeEach(async () => {
          await multiSelectHarness.setFilter('i');
        });

        it('shows only matching options', async () => {
          const options = await multiSelectHarness.getOptions();
          expect(options).toHaveLength(2);
          expect(await options[0].getLabelText()).toBe('Audi');
          expect(await options[1].getLabelText()).toBe('Mini');
        });

        describe('and filtering the active option', () => {
          beforeEach(async () => {
            await multiSelectHarness.setFilter('');
            // set second option active
            await multiSelectHarness.pressKey('ArrowDown', DOWN_ARROW);
            await multiSelectHarness.pressKey('ArrowDown', DOWN_ARROW);
            await multiSelectHarness.pressKey('ArrowDown', DOWN_ARROW);
            // filter it
            await multiSelectHarness.setFilter('BMW');
          });

          it('sets the first option active', async () => {
            const options = await multiSelectHarness.getOptions();
            expect(await options[0].isActive()).toBe(true);
          });
        });

        it('highlights the first matching option, even if the active one still matches', async () => {
          await multiSelectHarness.setFilter('');
          for (let i = 0; i < 4; i++) {
            await multiSelectHarness.pressKey('ArrowDown', DOWN_ARROW);
          }
          await multiSelectHarness.setFilter('i');

          const options = await multiSelectHarness.getOptions();
          expect(await options[0].getLabelText()).toBe('Audi');
          expect(await options[0].isActive()).toBe(true);
          expect(await options[1].isActive()).toBe(false);
        });

        it('moves the highlight from "select all" to the first matching option', async () => {
          await multiSelectHarness.setFilter('');
          await multiSelectHarness.pressKey('Home', HOME);
          await multiSelectHarness.setFilter('i');

          const options = await multiSelectHarness.getOptions();
          expect(await options[0].isActive()).toBe(true);
          expect(
            fixture.nativeElement.ownerDocument.querySelectorAll('nx-multi-select-all .is-active'),
          ).toHaveLength(0);
        });

        it('highlights nothing and selects nothing with ENTER when no option matches', async () => {
          const model = testInstance.model;
          await multiSelectHarness.setFilter('zzz');
          const filter = await multiSelectHarness.getFilter();
          expect(await filter!.getAttribute('aria-activedescendant')).toBeNull();
          await multiSelectHarness.pressKey('Enter');
          expect(testInstance.model).toEqual(model);
        });

        describe('and clearing the filter', () => {
          beforeEach(async () => {
            await multiSelectHarness.clickClearFilter();
          });

          it('shows all options', async () => {
            const options = await multiSelectHarness.getOptions();
            expect(options).toHaveLength(5);
          });
        });

        it('shows options with no filter', async () => {
          await multiSelectHarness.setFilter('');
          expect(await multiSelectHarness.getOptions()).toHaveLength(5);
          await multiSelectHarness.setFilter(null!);
          expect(await multiSelectHarness.getOptions()).toHaveLength(5);
          await multiSelectHarness.setFilter(undefined!);
          expect(await multiSelectHarness.getOptions()).toHaveLength(0); // TODO why not 4?
        });

        it('shows options with custom filterFn', async () => {
          multiSelectInstance.filterFn = (query, label) => query === label;

          await multiSelectHarness.setFilter('');
          expect(await multiSelectHarness.getOptions()).toHaveLength(5);
          expect(
            await (await (await multiSelectHarness.getOptions()).at(1)?.getLabel())?.text(),
          ).toBe('Audi');

          await multiSelectHarness.setFilter('Aud');
          expect(await multiSelectHarness.getOptions()).toHaveLength(0);
          await multiSelectHarness.setFilter('Audi');
          expect(await multiSelectHarness.getOptions()).toHaveLength(1);
          expect(
            await (await (await multiSelectHarness.getOptions()).at(0)?.getLabel())?.text(),
          ).toBe('Audi');

          await multiSelectHarness.setFilter('BM');
          expect(await multiSelectHarness.getOptions()).toHaveLength(0);
          await multiSelectHarness.setFilter('BMW');
          expect(await multiSelectHarness.getOptions()).toHaveLength(1);
          expect(
            await (await (await multiSelectHarness.getOptions()).at(0)?.getLabel())?.text(),
          ).toBe('BMW');
        });

        it('shows original options when filter/select then unfilter/unselect', async () => {
          await multiSelectHarness.setFilter('');

          testInstance.model = ['Volvo'];
          await multiSelectHarness.setFilter('Volvo');
          expect(await multiSelectHarness.getOptions()).toHaveLength(1);

          testInstance.model = [];
          await multiSelectHarness.setFilter('');
          expect(await multiSelectHarness.getOptions()).toHaveLength(5);

          const options = await multiSelectHarness.getOptions();

          await Promise.all(
            ['BMW', 'Audi', 'Volvo', 'Mini', 'Mercedes'].map(async (label, i) =>
              expect(await options[i].getLabelText()).toBe(label),
            ),
          );
        });
      });

      describe('without filter', () => {
        beforeEach(() => {
          testInstance.filter = false;
          fixture.detectChanges();
        });

        it('has no filter', async () => {
          expect(await multiSelectHarness.getFilter()).toBeNull();
        });
      });

      describe('with appearance auto', () => {
        beforeEach(async () => {
          testInstance.appearance = 'auto';
          fixture.detectChanges();
          // we need to click again to simulate some form of user interaction to trigger CD
          // in the multiselect itself. there is currently no connection between the formfield and the control
          // that the control should run CD when the formfield changes, only from control to formfield.
          // in reality this is kind of an edge case, it's very unlikely that the formfield appearance gets changed
          // while the overlay is open
          await multiSelectHarness.click();
        });

        it('has no action buttons', async () => {
          expect(await multiSelectHarness.getSelectAllButton()).toBeNull();
        });

        it('has a header in the panel', async () => {
          const panelHeader = await multiSelectHarness.getPanelHeader();

          expect(panelHeader).not.toBeNull();
          expect(await panelHeader?.text()).toBe('Car brand');
        });
      });
    });
  });

  describe('with complex options', () => {
    beforeEach(async () => {
      await createTestComponent(ComplexMultiSelectComponent);
      await multiSelectHarness.click();
    });

    it('shows all options with the selected label', async () => {
      const options = await multiSelectHarness.getOptions();
      expect(options).toHaveLength(3);

      await Promise.all(
        ['Apple', 'Orange', 'Cherry'].map(async (label, i) =>
          expect(await options[i].getLabelText()).toBe(label),
        ),
      );
    });

    describe('and selecting options', () => {
      beforeEach(async () => {
        const options = await multiSelectHarness.getOptions();
        await options[2].click();
        await options[0].click();
      });

      it('shows the value in the label', async () => {
        expect(await multiSelectHarness.getValueText()).toBe('Apple, Cherry(2)');
      });

      it('updates the model', () => {
        expect(testInstance.model).toEqual([
          { label: 'Apple', id: 1, otherLabel: 'A' },
          { label: 'Cherry', id: 3, otherLabel: 'C' },
        ]);
      });

      it('should displayed value in the label, If the selected value still exists after the options have been changed', async () => {
        (testInstance as ComplexMultiSelectComponent).selectValue = 'label';
        testInstance.model = ['Potato'];
        testInstance.options = [
          {
            label: 'Apple',
            otherLabel: 'A',
            id: 1,
          },
          {
            label: 'Potato',
            otherLabel: 'O',
            id: 2,
          },
        ];
        fixture.detectChanges();

        expect(await multiSelectHarness.getValueText()).toBe('Potato(1)');
        expect(testInstance.model).toEqual(['Potato']);
      });
    });

    describe('and using selectValue with a string', () => {
      beforeEach(async () => {
        (testInstance as ComplexMultiSelectComponent).selectValue = 'id';
        await multiSelectHarness.clickOptions([2, 0]);
      });

      it('updates the model', () => {
        expect(testInstance.model).toEqual([1, 3]);
      });

      it('retains selection when options object references change and using selectValue with a string', () => {
        const optionsBefore = testInstance.options;
        const selectionBefore = [optionsBefore[0].id, optionsBefore[2].id];
        expect(testInstance.model).toEqual(selectionBefore);

        testInstance.options = [
          { label: 'Apple', id: 1, otherLabel: 'A' },
          { label: 'Orange', id: 2, otherLabel: 'B' },
          { label: 'Cherry', id: 3, otherLabel: 'C' },
        ];
        fixture.detectChanges();

        // proof object references have changed...
        expect(optionsBefore[0]).not.toBe(testInstance.options[0]);
        // ...but selection remains the same
        expect(testInstance.model).toEqual(selectionBefore);
        expect(multiSelectInstance.value).toEqual(selectionBefore);
      });

      it('keeps the rendered options when options object references change', () => {
        const warn = vi.spyOn(console, 'warn');
        const renderedBefore = Array.from(document.querySelectorAll('nx-multi-select-option'));

        testInstance.options = [
          { label: 'Apple', id: 1, otherLabel: 'A' },
          { label: 'Orange', id: 2, otherLabel: 'B' },
          { label: 'Cherry', id: 3, otherLabel: 'C' },
        ];
        fixture.detectChanges();

        const rendered = Array.from(document.querySelectorAll('nx-multi-select-option'));
        expect(rendered).toHaveLength(3);
        expect(rendered.every((option) => renderedBefore.includes(option))).toBe(true);
        expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('NG0956'));
      });
    });

    describe('and using selectValue with a function', () => {
      beforeEach(async () => {
        (testInstance as ComplexMultiSelectComponent).selectValue = (option: any) => option.id;
        await multiSelectHarness.clickOptions([2, 0]);
      });

      it('updates the model', () => {
        expect(testInstance.model).toEqual([1, 3]);
      });

      it('retains selection when options object references change and using selectValue with a function', () => {
        const optionsBefore = testInstance.options;
        const selectionBefore = [optionsBefore[0].id, optionsBefore[2].id];
        expect(testInstance.model).toEqual(selectionBefore);

        testInstance.options = [
          { label: 'Apple', id: 1, otherLabel: 'A' },
          { label: 'Orange', id: 2, otherLabel: 'B' },
          { label: 'Cherry', id: 3, otherLabel: 'C' },
        ];
        fixture.detectChanges();

        // proof object references have changed...
        expect(optionsBefore[0]).not.toBe(testInstance.options[0]);
        // ...but selection remains the same
        expect(testInstance.model).toEqual(selectionBefore);
        expect(multiSelectInstance.value).toEqual(selectionBefore);
      });
    });

    describe('and using selectLabel with a function', () => {
      beforeEach(async () => {
        (testInstance as ComplexMultiSelectComponent).selectLabel = (option: any) =>
          option.otherLabel;
        await multiSelectHarness.clickOptions([2, 0]);
      });

      it('shows the value in the label', async () => {
        expect(await multiSelectHarness.getValueText()).toBe('A, C(2)');
      });

      it('shows all options with the selected label', async () => {
        const options = await multiSelectHarness.getOptions();
        expect(options).toHaveLength(3);

        await Promise.all(
          ['A', 'O', 'C'].map(async (label, i) =>
            expect(await options[i].getLabelText()).toBe(label),
          ),
        );
      });
    });
  });

  describe('writing a value', () => {
    let complexInstance: ComplexMultiSelectComponent;

    beforeEach(async () => {
      await createTestComponent(ComplexMultiSelectComponent);
      complexInstance = testInstance as ComplexMultiSelectComponent;
    });

    it('reads the value of each option a fixed number of times, however many are selected', fakeAsync(() => {
      const selectValue = vi.fn((option: ComplexOption) => option.id);
      complexInstance.selectValue = selectValue;
      complexInstance.options = Array.from({ length: 100 }, (_, i) => ({
        label: `Option ${i}`,
        otherLabel: `${i}`,
        id: i,
      }));
      fixture.detectChanges();
      tick();
      selectValue.mockClear();

      const ids = complexInstance.options.map((option) => option.id);
      multiSelectInstance.writeValue(ids);
      tick();

      // Once to find the option and once to add it to the selection; searching for each value took 5150 reads.
      expect(selectValue.mock.calls.length).toBeLessThanOrEqual(2 * ids.length);
      expect(multiSelectInstance.value).toEqual(ids);
    }));

    it('reuses the option lookup while the options stay the same', fakeAsync(() => {
      const selectValue = vi.fn((option: ComplexOption) => option.id);
      complexInstance.selectValue = selectValue;
      complexInstance.options = Array.from({ length: 100 }, (_, i) => ({
        label: `Option ${i}`,
        otherLabel: `${i}`,
        id: i,
      }));
      fixture.detectChanges();
      tick();
      const ids = complexInstance.options.map((option) => option.id);
      multiSelectInstance.writeValue(ids);
      tick();
      selectValue.mockClear();

      multiSelectInstance.writeValue(ids);
      tick();

      // Only to add each option to the selection.
      expect(selectValue.mock.calls.length).toBeLessThanOrEqual(ids.length);
      expect(multiSelectInstance.value).toEqual(ids);
    }));

    it('finds options that replaced the previous ones', fakeAsync(() => {
      complexInstance.selectValue = 'id';
      fixture.detectChanges();
      tick();
      multiSelectInstance.writeValue([1]);
      tick();

      complexInstance.options = [
        { label: 'Banana', otherLabel: 'B', id: 4 },
        { label: 'Kiwi', otherLabel: 'K', id: 5 },
      ];
      fixture.detectChanges();
      multiSelectInstance.writeValue([5]);
      tick();

      expect(multiSelectInstance.value).toEqual([5]);
    }));

    it('finds options by the new value when selectValue changes', fakeAsync(() => {
      complexInstance.selectValue = 'id';
      fixture.detectChanges();
      tick();
      multiSelectInstance.writeValue([1]);
      tick();

      complexInstance.selectValue = 'label';
      fixture.detectChanges();
      multiSelectInstance.writeValue(['Cherry']);
      tick();

      expect(multiSelectInstance.value).toEqual(['Cherry']);
    }));

    it('does not warn when the options and the model are replaced together', fakeAsync(() => {
      complexInstance.selectValue = 'id';
      complexInstance.model = [1];
      fixture.detectChanges();
      tick();
      const warn = vi.spyOn(console, 'warn');

      complexInstance.options = [
        { label: 'Banana', otherLabel: 'B', id: 4 },
        { label: 'Kiwi', otherLabel: 'K', id: 5 },
      ];
      complexInstance.model = [5];
      fixture.detectChanges();
      tick();

      expect(multiSelectInstance.value).toEqual([5]);
      expect(warn).not.toHaveBeenCalled();
    }));

    it('warns about a value without an option and selects the others', fakeAsync(() => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      complexInstance.selectValue = 'id';
      fixture.detectChanges();
      tick();

      multiSelectInstance.writeValue([3, 42, 1]);
      tick();

      expect(multiSelectInstance.value).toEqual([1, 3]);
      expect(warn).toHaveBeenCalledWith(
        'NxMultiSelect: Model contains value that does not exist in given options',
        42,
      );
    }));
  });

  describe('grouped', () => {
    let groupedInstance: GroupedMultiSelectComponent;

    beforeEach(async () => {
      await createTestComponent(GroupedMultiSelectComponent);
      groupedInstance = testInstance as GroupedMultiSelectComponent;
    });

    it('renders the options under their group labels', async () => {
      await multiSelectHarness.click();

      expect(await multiSelectHarness.getGroupLabelTexts()).toEqual(['German', 'Swedish']);
      expect(await multiSelectHarness.getOptionLabelTexts()).toEqual([
        'BMW',
        'Audi',
        'Mercedes',
        'Volvo',
        'Saab',
      ]);
    });

    it('labels each group with its group label', async () => {
      await multiSelectHarness.click();

      const [group] = await multiSelectHarness.getGroups();
      const [label] = await multiSelectHarness.getGroupLabels();
      expect(await group.getAttribute('role')).toBe('group');
      expect(await group.getAttribute('aria-labelledby')).toBe(await label.getAttribute('id'));
    });

    it('updates the model with the values of options from different groups', async () => {
      await multiSelectHarness.click();
      await multiSelectHarness.clickOptions([1, 4]);

      expect(testInstance.model).toEqual(['audi', 'saab']);
      expect(await multiSelectHarness.getValueText()).toBe('Audi, Saab(2)');
    });

    it('shows the selected options of the model', async () => {
      testInstance.model = ['volvo', 'bmw'];
      fixture.detectChanges();

      expect(await multiSelectHarness.getValueText()).toBe('BMW, Volvo(2)');
    });

    it('moves selected options to the top of their group', async () => {
      testInstance.model = ['mercedes', 'saab'];
      fixture.detectChanges();
      await multiSelectHarness.click();

      expect(await multiSelectHarness.getOptionLabelTexts()).toEqual([
        'Mercedes',
        'BMW',
        'Audi',
        'Saab',
        'Volvo',
      ]);
      expect(await multiSelectHarness.getDivider()).toBeNull();
    });

    it('selects the options of all groups with "select all"', async () => {
      await multiSelectHarness.click();
      await multiSelectHarness.clickSelectAll();

      expect(testInstance.model).toEqual(['bmw', 'audi', 'mercedes', 'volvo', 'saab']);
    });

    it('navigates across groups with the keyboard', async () => {
      await multiSelectHarness.click();
      for (let i = 0; i < 4; i++) {
        await multiSelectHarness.pressKey('ArrowDown', DOWN_ARROW);
      }

      const options = await multiSelectHarness.getOptions();
      expect(await options[3].getLabelText()).toBe('Volvo');
      expect(await options[3].isActive()).toBe(true);
    });

    describe('when filtering', () => {
      beforeEach(async () => {
        await multiSelectHarness.click();
      });

      it('hides groups without matching options', async () => {
        await multiSelectHarness.setFilter('v');

        expect(await multiSelectHarness.getGroupLabelTexts()).toEqual(['Swedish']);
        expect(await multiSelectHarness.getOptionLabelTexts()).toEqual(['Volvo']);
      });

      it('shows all options of a group whose label matches', async () => {
        await multiSelectHarness.setFilter('germ');

        expect(await multiSelectHarness.getGroupLabelTexts()).toEqual(['German']);
        expect(await multiSelectHarness.getOptionLabelTexts()).toEqual(['BMW', 'Audi', 'Mercedes']);
      });

      it('passes the group label to a custom filter function', async () => {
        groupedInstance.filterFn = vi.fn((query: string, label: string) => label === query);
        fixture.detectChanges();

        await multiSelectHarness.setFilter('Saab');

        expect(groupedInstance.filterFn).toHaveBeenCalledWith('Saab', 'Saab', 'Swedish');
        expect(await multiSelectHarness.getOptionLabelTexts()).toEqual(['Saab']);
      });

      it('shows all groups again after clearing the filter', async () => {
        await multiSelectHarness.setFilter('v');
        await multiSelectHarness.clickClearFilter();

        expect(await multiSelectHarness.getGroupLabelTexts()).toEqual(['German', 'Swedish']);
      });
    });

    it('reads groups with selector functions', async () => {
      groupedInstance.selectGroupLabel = (group: CarGroup) => group.name.toUpperCase();
      groupedInstance.selectGroupOptions = (group: CarGroup) => group.brands.slice(0, 1);
      fixture.detectChanges();
      await multiSelectHarness.click();

      expect(await multiSelectHarness.getGroupLabelTexts()).toEqual(['GERMAN', 'SWEDISH']);
      expect(await multiSelectHarness.getOptionLabelTexts()).toEqual(['BMW', 'Volvo']);
    });

    it('warns and renders an empty label when a group has no label', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      groupedInstance.selectGroupLabel = 'missing';
      fixture.detectChanges();
      await multiSelectHarness.click();

      expect(await multiSelectHarness.getGroupLabelTexts()).toEqual(['', '']);
      expect(warn).toHaveBeenCalledWith(
        'NxMultiSelect: Group has no label',
        groupedInstance.options[0],
      );
    });

    it('warns and skips the group when its options are not an array', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      groupedInstance.selectGroupOptions = 'name';
      fixture.detectChanges();
      await multiSelectHarness.click();

      expect(await multiSelectHarness.getGroups()).toHaveLength(0);
      expect(warn).toHaveBeenCalledWith(
        'NxMultiSelect: Options of group are not an array',
        groupedInstance.options[0],
      );
    });

    it('has no accessibility violations in the grouped options list', async () => {
      await multiSelectHarness.click();

      // Scoped to the list: "select all" nests a focusable checkbox in an option (axe `nested-interactive`), also without groups.
      await expect(document.querySelector('.panel .items')).toBeAccessible();
    });

    describe('with a disabled pre-selected option', () => {
      beforeEach(async () => {
        groupedInstance.selectDisabled = (brand: any) => brand.id === 'volvo';
        testInstance.model = ['volvo'];
        fixture.detectChanges();
        await multiSelectHarness.click();
      });

      it('keeps the disabled option selected when selecting and clearing all', async () => {
        await multiSelectHarness.clickSelectAll();
        expect(testInstance.model).toEqual(['bmw', 'audi', 'mercedes', 'volvo', 'saab']);

        await multiSelectHarness.clickSelectAll();
        expect(testInstance.model).toEqual(['volvo']);
      });

      it('announces the locked selection', async () => {
        expect(await multiSelectHarness.getLockedHintText()).toBe(
          '1 option is pre-selected and cannot be changed.',
        );
      });
    });

    it('selects only the visible options with "select all" while filtered', async () => {
      await multiSelectHarness.click();
      await multiSelectHarness.setFilter('swe');
      await multiSelectHarness.clickSelectAll();

      expect(testInstance.model).toEqual(['volvo', 'saab']);
    });

    it('navigates in the displayed order after reopening with moved options', async () => {
      testInstance.model = ['mercedes', 'saab'];
      fixture.detectChanges();
      await multiSelectHarness.click();
      // Opening with a selection activates the first option, Mercedes.
      for (let i = 0; i < 3; i++) {
        await multiSelectHarness.pressKey('ArrowDown', DOWN_ARROW);
      }

      const options = await multiSelectHarness.getOptions();
      expect(await options[3].getLabelText()).toBe('Saab');
      expect(await options[3].isActive()).toBe(true);
    });

    it('navigates in the displayed order after filtering moved options', async () => {
      await multiSelectHarness.click();
      await multiSelectHarness.clickOption(1);
      // "German" matches, so the whole group stays visible with the selected Audi moved up.
      await multiSelectHarness.setFilter('a');
      await multiSelectHarness.pressKey('Home', HOME);
      await multiSelectHarness.pressKey('ArrowDown', DOWN_ARROW);

      const options = await multiSelectHarness.getOptions();
      expect(await multiSelectHarness.getOptionLabelTexts()).toEqual([
        'Audi',
        'BMW',
        'Mercedes',
        'Saab',
      ]);
      expect(await options[0].isActive()).toBe(true);
    });
  });

  describe('grouped with reactive forms', () => {
    let reactiveInstance: GroupedReactiveMultiSelectComponent;

    beforeEach(async () => {
      await createTestComponent(GroupedReactiveMultiSelectComponent);
      reactiveInstance = testInstance as GroupedReactiveMultiSelectComponent;
    });

    it('shows the initial value of the control', async () => {
      expect(await multiSelectHarness.getValueText()).toBe('Saab(1)');
    });

    it('updates the control when selecting an option', async () => {
      await multiSelectHarness.click();
      // Saab is selected and therefore first in its group.
      await multiSelectHarness.clickOption(0);

      expect(reactiveInstance.control.value).toEqual(['bmw', 'saab']);
    });

    it('shows a value set programmatically', async () => {
      // Outside the zone, `whenStable` would not wait for the timeout in `writeValue`.
      TestBed.inject(NgZone).run(() => reactiveInstance.control.setValue(['audi', 'volvo']));
      fixture.detectChanges();

      expect(await multiSelectHarness.getValueText()).toBe('Audi, Volvo(2)');
    });
  });

  describe('accessibility', () => {
    beforeEach(async () => {
      await createTestComponent(BasicMultiSelectComponent);
    });

    it('has no accessibility violations', async () => {
      await expect(fixture.nativeElement).toBeAccessible();
    });

    it('panel has no accessibility violation', async () => {
      await multiSelectHarness.click();
      fixture.detectChanges();
      await expect(fixture.nativeElement).toBeAccessible();
    });
  });

  describe('binding', () => {
    beforeEach(async () => {
      await createTestComponent(ReactiveMultiSelectComponent);
    });

    it('should has class disable when form is programatically disabled', async () => {
      (testInstance as ReactiveMultiSelectComponent).testForm.disable();
      fixture.detectChanges();

      const nxFormField = fixture.elementRef.nativeElement.querySelector('nx-formfield');
      expect(nxFormField).toHaveClass('is-disabled');
    });

    it('should emit openedChange when opened or closed', async () => {
      vi.spyOn(multiSelectInstance.openedChange, 'emit').mockReturnValue(undefined);
      await multiSelectHarness.click();
      expect(multiSelectInstance.openedChange.emit).toHaveBeenCalled();
      multiSelectInstance._close();
      expect(multiSelectInstance.openedChange.emit).toHaveBeenCalled();
    });
  });

  describe('overlay width with long option label and panelGrow', () => {
    beforeEach(async () => {
      await createTestComponent(LongOptionLabelComponent);
    });

    it('should have the width of the trigger if panelGrow is set to false', async () => {
      const multiselectElement = fixture.debugElement.query(By.css('nx-formfield'));
      multiselectElement.nativeElement.style.width = '400px';
      testInstance.panelGrow = false;
      fixture.detectChanges();

      await multiSelectHarness.click();
      const panel = (await multiSelectHarness.getOverlayPane()) as TestElement;

      const triggerWidth = multiselectElement.nativeElement.getBoundingClientRect().width;
      const panelWidth = (await panel.getDimensions()).width;

      expect(Math.abs(panelWidth - triggerWidth)).toBeLessThanOrEqual(6);
    });

    it('should not have a min width if panelgrow is set to false', async () => {
      const multiselectElement = fixture.debugElement.query(By.css('nx-formfield'));
      multiselectElement.nativeElement.style.width = '400px';
      testInstance.panelGrow = false;
      fixture.detectChanges();
      await multiSelectHarness.click();
      fixture.detectChanges();
      const overlayPane = (await multiSelectHarness.getOverlayPane()) as TestElement;
      expect(await overlayPane.getAttribute('style')).not.toContain('min-width');
    });

    it('should have a width if panelgrow is set to false', async () => {
      const multiselectElement = fixture.debugElement.query(By.css('nx-formfield'));
      multiselectElement.nativeElement.style.width = '400px';
      testInstance.panelGrow = false;
      fixture.detectChanges();
      await multiSelectHarness.click();
      fixture.detectChanges();

      const overlayPane = (await multiSelectHarness.getOverlayPane()) as TestElement;
      expect(await overlayPane.getAttribute('style')).toContain('width');
    });

    it('should have a min width if panelgrow is set to true', async () => {
      const multiselectElement = fixture.debugElement.query(By.css('nx-formfield'));
      multiselectElement.nativeElement.style.width = '400px';
      testInstance.panelGrow = true;
      fixture.detectChanges();
      await multiSelectHarness.click();
      fixture.detectChanges();
      const overlayPane = (await multiSelectHarness.getOverlayPane()) as TestElement;
      expect(await overlayPane.getAttribute('style')).toContain('min-width');
    });

    it('should have a width if panelgrow is set to true', async () => {
      const multiselectElement = fixture.debugElement.query(By.css('nx-formfield'));
      multiselectElement.nativeElement.style.width = '400px';
      testInstance.panelGrow = true;
      fixture.detectChanges();
      await multiSelectHarness.click();
      fixture.detectChanges();
      const overlayPane = (await multiSelectHarness.getOverlayPane()) as TestElement;
      expect(await overlayPane.getAttribute('style')).toContain('width');
    });

    it('should be larger than the trigger if panelGrow is set to true', async () => {
      const multiselectElement = fixture.debugElement.query(By.css('nx-formfield'));
      multiselectElement.nativeElement.style.width = '400px';
      testInstance.panelGrow = true;
      fixture.detectChanges();
      await multiSelectHarness.click();
      fixture.detectChanges();
      const overlayPane = (await multiSelectHarness.getOverlayPane()) as TestElement;
      expect(await overlayPane.getProperty('clientWidth')).toBeGreaterThan(400);
    });

    it('should not grow beyond panelMaxWidth if panelGrow is set to true', async () => {
      const multiselectElement = fixture.debugElement.query(By.css('nx-formfield'));
      multiselectElement.nativeElement.style.width = '300px';
      testInstance.panelGrow = true;
      testInstance.panelMaxWidth = '400px';
      fixture.detectChanges();
      await multiSelectHarness.click();
      fixture.detectChanges();
      const overlayPane = (await multiSelectHarness.getOverlayPane()) as TestElement;
      expect(await overlayPane.getProperty('clientWidth')).toBe(400);
    });
  });

  describe('when type in filter input', () => {
    it('should emit filter value on filter changes', async () => {
      await createTestComponent(MultiSelectWithFilterComponent);
      await multiSelectHarness.click();
      await multiSelectHarness.setFilter('Audi');
      fixture.detectChanges();
      expect((testInstance as MultiSelectWithFilterComponent).filterInput).toBe('Audi');

      await multiSelectHarness.clickClearFilter();
      fixture.detectChanges();
      expect((testInstance as MultiSelectWithFilterComponent).filterInput).toBe('');
    });
  });

  describe('inside a form', () => {
    it('should not log an NG01354 warning for the internal filter input', async () => {
      await createTestComponent(MultiSelectFilterInFormComponent);
      const warnSpy = vi.spyOn(console, 'warn');

      await multiSelectHarness.click();
      fixture.detectChanges();

      expect(warnSpy).not.toHaveBeenCalledWith(expect.stringContaining('NG01354'));
    });
  });

  describe('a11y', () => {
    it('should open and focus option when type character', async () => {
      await createTestComponent(BasicMultiSelectComponent);
      await multiSelectHarness.pressKey('A');

      const options = await multiSelectHarness.getOptions();
      expect(await options[0].isActive()).toBe(true);
      expect(await options[0].getLabelText()).toBe('Audi');
    });

    describe('without filter', () => {
      beforeEach(async () => {
        await createTestComponent(BasicMultiSelectComponent);
        testInstance.filter = false;
        fixture.detectChanges();
      });

      async function activeLabel() {
        for (const option of await multiSelectHarness.getOptions()) {
          if (await option.isActive()) {
            return option.getLabelText();
          }
        }
        return null;
      }

      it('highlights the next option starting with the typed letter', async () => {
        await multiSelectHarness.click();
        await multiSelectHarness.pressKey('m');
        expect(await activeLabel()).toBe('Mini');
      });

      it('highlights the option starting with the quickly typed letters', async () => {
        await multiSelectHarness.click();
        // Dispatched directly, the harness would wait for the typeahead to search after each key.
        const panel = document.querySelector('.panel')!;
        dispatchKeyboardEvent(panel, 'keydown', 0, 'm');
        dispatchKeyboardEvent(panel, 'keydown', 0, 'e');
        await fixture.whenStable();
        expect(await activeLabel()).toBe('Mercedes');
      });

      it('opens on a typed letter and highlights the matching option', async () => {
        await multiSelectHarness.pressKey('v');
        expect(await multiSelectHarness.isOpen()).toBe(true);
        expect(await activeLabel()).toBe('Volvo');
      });
    });
  });

  describe('with pre-selected disabled options', () => {
    beforeEach(async () => {
      await createTestComponent(DisabledPreselectedMultiSelectComponent);
      await multiSelectHarness.click();
    });

    it('should show checkmark when all enabled options are selected', async () => {
      await multiSelectHarness.clickSelectAll();
      const checkmark = await multiSelectHarness.getCheckmark();
      expect(checkmark).toBeTruthy();
    });

    it('should deselect only enabled options when clicking select-all to clear', async () => {
      await multiSelectHarness.clickSelectAll(); // select all enabled
      await multiSelectHarness.clickSelectAll(); // clear enabled

      const comp = fixture.componentInstance as DisabledPreselectedMultiSelectComponent;
      // disabled pre-selected item (BMW) must remain selected
      expect(comp.model).toEqual(['BMW']);
    });

    it('should be indeterminate when only a disabled option is pre-selected', async () => {
      // Only the disabled item (BMW) is selected initially; no enabled item is selected.
      // "Select all" must reflect that something is selected, so it is mixed - not unchecked.
      const indeterminate = await multiSelectHarness.getIndeterminate();
      expect(indeterminate).toBeTruthy();
    });

    it('should be fully checked only when every option (incl. disabled) is selected', async () => {
      await multiSelectHarness.clickSelectAll(); // selects all enabled; disabled already selected

      expect(await multiSelectHarness.getCheckmark()).toBeTruthy();
      expect(await multiSelectHarness.getIndeterminate()).toBeFalsy();
    });

    it('should announce locked hint to screen readers', async () => {
      const hintText = await multiSelectHarness.getLockedHintText();
      expect(hintText).toBe('1 option is pre-selected and cannot be changed.');
    });

    it('should skip the disabled pre-selected option when navigating with arrow keys', async () => {
      // BMW is disabled, pre-selected and (being selected) sorted to the top of the list.
      const options = await multiSelectHarness.getOptions();
      expect(await options[0].getLabelText()).toBe('BMW');
      expect(await options[0].isDisabled()).toBe(true);

      // Anchor on "select all", then arrow down. The disabled option must be skipped over
      // and the first enabled option (Audi) becomes active instead.
      await multiSelectHarness.pressKey('Home', HOME);
      await multiSelectHarness.pressKey('ArrowDown', DOWN_ARROW);
      expect(await options[0].isActive()).toBe(false);
      expect(await options[1].getLabelText()).toBe('Audi');
      expect(await options[1].isActive()).toBe(true);
    });
  });

  describe('selected count on A1', () => {
    beforeEach(async () => {
      await createTestComponent(A1MultiSelectComponent);
      await multiSelectHarness.click();
      await multiSelectHarness.clickOptions([3, 0]);
    });

    it('renders the count in a badge without parentheses', async () => {
      const badge = await multiSelectHarness.getBadge();
      expect(badge).not.toBeNull();
      expect(await badge!.text()).toBe('2');
    });

    it('does not render the parenthesised count text', async () => {
      expect(await multiSelectHarness.getValueText()).toBe('BMW, Mini2');
    });

    it('removes the badge once the selection is cleared', async () => {
      await multiSelectHarness.clickOptions([3, 0]);
      expect(await multiSelectHarness.getBadge()).toBeNull();
    });

    it('is not disabled while the multi select is enabled', async () => {
      const badge = await multiSelectHarness.getBadge();
      expect(await badge!.hasClass('nx-badge-attention--disabled')).toBe(false);
    });

    it('reflects the disabled state of the multi select', async () => {
      (testInstance as A1MultiSelectComponent).disabled = true;
      fixture.detectChanges();

      const badge = await multiSelectHarness.getBadge();
      expect(await badge!.hasClass('nx-badge-attention--disabled')).toBe(true);
    });
  });

  describe('tooltip for a truncated value', () => {
    it('measures the trigger after a value is written', async () => {
      const measure = vi.spyOn(window, 'getComputedStyle');
      await createTestComponent(BasicMultiSelectComponent);
      testInstance.model = ['BMW', 'Audi', 'Volvo', 'Mini', 'Mercedes'];
      fixture.detectChanges();
      await fixture.whenStable();

      expect(measure).toHaveBeenCalledWith(fixture.nativeElement.querySelector('.value'));
    });

    it('passes the measured text on to the tooltip directive', fakeAsync(() => {
      createFixture(BasicMultiSelectComponent);
      fixture.detectChanges();
      tick();

      const trigger = fixture.nativeElement.querySelector('.value');
      trigger.style.width = '40px';
      testInstance.model = ['BMW', 'Audi', 'Volvo', 'Mini', 'Mercedes'];
      fixture.detectChanges();
      flush();
      fixture.detectChanges();
      tick();
      fixture.detectChanges();

      const tooltip = fixture.debugElement.query(By.css('.value')).injector.get(NxTooltipDirective);
      expect(tooltip.message).toBe('BMW, Audi, Volvo, Mini, Mercedes');
    }));

    it('does not schedule an update for a value written before destroy', fakeAsync(() => {
      createFixture(BasicMultiSelectComponent);
      fixture.detectChanges();
      tick();

      multiSelectInstance.options = ['BMW', 'Audi'];
      fixture.destroy();

      expect(() => flush()).not.toThrow();
    }));

    it('does not schedule an update for a value written before its environment injector is destroyed', fakeAsync(() => {
      const environmentInjector = createEnvironmentInjector(
        [],
        TestBed.inject(EnvironmentInjector),
      );
      const componentRef = createComponent(BasicMultiSelectComponent, {
        environmentInjector,
        hostElement: document.createElement('div'),
      });
      componentRef.changeDetectorRef.detectChanges();
      tick();

      componentRef.instance.multiSelect.options = ['BMW', 'Audi'];
      environmentInjector.destroy();

      expect(() => flush()).not.toThrow();
      componentRef.destroy();
    }));
  });
});

@Directive({ standalone: true })
abstract class DropdownTest {
  @ViewChild(NxMultiSelectComponent)
  multiSelect!: NxMultiSelectComponent<any, any>;
  @ViewChild(NxFormfieldComponent)
  formField!: NxFormfieldComponent;

  abstract options: any[];
  filter = true;
  model: any[] = [];
  appearance = 'outline' as AppearanceType;
  panelGrow = false;
  panelMaxWidth = '';
}

@Component({
  selector: 'test-basic-multi-select-component',
  template: `<nx-formfield label="Car brand" [appearance]="appearance">
    <nx-multi-select [(ngModel)]="model" [filter]="filter" [options]="options"></nx-multi-select>
  </nx-formfield>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [OverlayModule, NxDropdownModule, FormsModule, ReactiveFormsModule, NxFormfieldModule],
})
class BasicMultiSelectComponent extends DropdownTest {
  options = ['BMW', 'Audi', 'Volvo', 'Mini', 'Mercedes'];
}

@Component({
  selector: 'test-surface-multi-select-component',
  template: `
    <div nxSurface="attention">
      <nx-formfield label="Car brand" [appearance]="appearance">
        <nx-multi-select
          [(ngModel)]="model"
          [filter]="filter"
          [options]="options"
        ></nx-multi-select>
      </nx-formfield>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    OverlayModule,
    NxDropdownModule,
    FormsModule,
    ReactiveFormsModule,
    NxFormfieldModule,
    NxSurface,
  ],
})
class SurfaceMultiSelectComponent extends DropdownTest {
  options = ['BMW', 'Audi', 'Volvo', 'Mini', 'Mercedes'];
}

@Component({
  selector: 'test-a1-multi-select-component',
  template: `<nx-formfield label="Car brand" [appearance]="appearance">
    <nx-multi-select
      [(ngModel)]="model"
      [filter]="filter"
      [options]="options"
      [disabled]="disabled"
    ></nx-multi-select>
  </nx-formfield>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [OverlayModule, NxDropdownModule, FormsModule, ReactiveFormsModule, NxFormfieldModule],
  providers: [{ provide: ALLIANZ_ONE, useValue: { enabled: signal(true) } }],
})
class A1MultiSelectComponent extends DropdownTest {
  options = ['BMW', 'Audi', 'Volvo', 'Mini', 'Mercedes'];
  disabled = false;
}

@Component({
  selector: 'test-intl-override-multi-select',
  template: `<nx-formfield label="Car brand" [appearance]="appearance">
    <nx-multi-select [(ngModel)]="model" [filter]="filter" [options]="options"></nx-multi-select>
  </nx-formfield>`,
  imports: [OverlayModule, NxDropdownModule, FormsModule, ReactiveFormsModule, NxFormfieldModule],
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [{ provide: NxDropdownIntl, useClass: CustomIntl }],
})
class IntlOverrideMultiSelect extends DropdownTest {
  options = ['BMW', 'Audi', 'Volvo', 'Mini', 'Mercedes'];

  constructor(public intl: NxDropdownIntl) {
    super();
  }
}

@Component({
  selector: 'test-long-option-label-component',
  template: `<nx-formfield label="Car brand" [appearance]="appearance">
    <nx-multi-select
      [(ngModel)]="model"
      [filter]="filter"
      [options]="options"
      [panelGrow]="panelGrow"
      [panelMaxWidth]="panelMaxWidth"
    ></nx-multi-select>
  </nx-formfield>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule, NxFormfieldModule, FormsModule],
})
class LongOptionLabelComponent extends DropdownTest {
  options = [
    'Lorem ipsum dolor sit amet, consectetur adipisici elit, sed eiusmod tempor incidunt ut labore et dolore magna aliqua, sed eiusmod tempor incidunt ut',
    'Audi',
    'Volvo',
    'Mini',
    'Mercedes',
  ];
}
interface ComplexOption {
  label: string;
  otherLabel: string;
  id: number;
}

@Component({
  selector: 'test-complex-multi-select-component',
  template: `<nx-formfield label="Car brand" [appearance]="appearance">
    <nx-multi-select
      [selectLabel]="selectLabel"
      [selectValue]="selectValue"
      [(ngModel)]="model"
      [filter]="filter"
      [options]="options"
    ></nx-multi-select>
  </nx-formfield>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [OverlayModule, NxDropdownModule, FormsModule, ReactiveFormsModule, NxFormfieldModule],
})
class ComplexMultiSelectComponent extends DropdownTest {
  options: ComplexOption[] = [
    {
      label: 'Apple',
      otherLabel: 'A',
      id: 1,
    },
    {
      label: 'Orange',
      otherLabel: 'O',
      id: 2,
    },
    {
      label: 'Cherry',
      otherLabel: 'C',
      id: 3,
    },
  ];

  selectLabel: string | ((option: ComplexOption) => string) = 'label';
  selectValue: string | ((option: ComplexOption) => any) = '';
}

interface CarBrand {
  id: string;
  label: string;
}

interface CarGroup {
  name: string;
  brands: CarBrand[];
}

function getCarGroups(): CarGroup[] {
  return [
    {
      name: 'German',
      brands: [
        { id: 'bmw', label: 'BMW' },
        { id: 'audi', label: 'Audi' },
        { id: 'mercedes', label: 'Mercedes' },
      ],
    },
    {
      name: 'Swedish',
      brands: [
        { id: 'volvo', label: 'Volvo' },
        { id: 'saab', label: 'Saab' },
      ],
    },
  ];
}

@Component({
  selector: 'test-grouped-reactive-multi-select-component',
  template: `<nx-formfield label="Car brand" [appearance]="appearance">
    <nx-multi-select
      grouped
      [formControl]="control"
      [options]="options"
      selectGroupLabel="name"
      selectGroupOptions="brands"
      selectLabel="label"
      selectValue="id"
    ></nx-multi-select>
  </nx-formfield>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule, ReactiveFormsModule, NxFormfieldModule],
})
class GroupedReactiveMultiSelectComponent extends DropdownTest {
  options: CarGroup[] = getCarGroups();
  control = new FormControl<string[]>(['saab']);
}

@Component({
  selector: 'test-grouped-multi-select-component',
  template: `<nx-formfield label="Car brand" [appearance]="appearance">
    <nx-multi-select
      grouped
      [(ngModel)]="model"
      [filter]="filter"
      [filterFn]="filterFn"
      [options]="options"
      [selectGroupLabel]="selectGroupLabel"
      [selectGroupOptions]="selectGroupOptions"
      [selectLabel]="selectLabel"
      [selectValue]="selectValue"
      [selectDisabled]="selectDisabled"
    ></nx-multi-select>
  </nx-formfield>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDropdownModule, FormsModule, NxFormfieldModule],
})
class GroupedMultiSelectComponent extends DropdownTest {
  options: CarGroup[] = getCarGroups();

  filterFn: NxMultiSelectFilterFn | undefined;
  selectDisabled: ((brand: any) => boolean) | undefined;
  selectGroupLabel: string | ((group: CarGroup) => string) = 'name';
  selectGroupOptions: string | ((group: CarGroup) => CarBrand[]) = 'brands';
  // `S` is inferred from the groups, so selector functions for options can't be typed with the option type.
  selectLabel = (brand: any): string => brand.label;
  selectValue = (brand: any): string => brand.id;
}

@Component({
  selector: 'test-reactive-multi-select-component',
  template: `<form [formGroup]="testForm">
    <nx-formfield>
      <nx-multi-select formControlName="testControl" [options]="options"></nx-multi-select>
    </nx-formfield>
  </form>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [OverlayModule, NxDropdownModule, FormsModule, ReactiveFormsModule, NxFormfieldModule],
})
class ReactiveMultiSelectComponent extends DropdownTest {
  options = ['BMW', 'Audi', 'Volvo', 'Mini'];

  testForm = new FormBuilder().group({
    testControl: ['BMW'],
  });
}

@Component({
  selector: 'test-error-multi-select-component',
  template: `<form [formGroup]="testForm">
    <nx-formfield>
      <nx-multi-select formControlName="testControl" [options]="options"></nx-multi-select>
      <nx-error nxFormfieldError> this is error </nx-error>
    </nx-formfield>
  </form>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    OverlayModule,
    NxDropdownModule,
    FormsModule,
    ReactiveFormsModule,
    NxFormfieldModule,
    NxErrorComponent,
    NxFormfieldErrorDirective,
  ],
})
class ErrorMultiSelectComponent extends DropdownTest {
  options = ['BMW', 'Audi', 'Volvo', 'Mini'];

  testForm = new FormBuilder().group({
    testControl: ['', Validators.required],
  });

  @ViewChild(NxFormfieldErrorDirective)
  error!: NxFormfieldErrorDirective;
}

@Component({
  selector: 'test-multi-select-with-filter-component',
  template: `<nx-formfield>
    <nx-multi-select [options]="options" filter (filterInput)="test($event)"></nx-multi-select>
  </nx-formfield>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [OverlayModule, NxDropdownModule, FormsModule, ReactiveFormsModule, NxFormfieldModule],
})
class MultiSelectWithFilterComponent extends DropdownTest {
  options = ['BMW', 'Audi', 'Volvo', 'Mini'];
  filterInput = '';

  test(query: string) {
    this.filterInput = query;
  }
}

@Component({
  selector: 'test-multi-select-filter-in-form-component',
  template: `<form [formGroup]="testForm">
    <nx-formfield>
      <nx-multi-select formControlName="testControl" [options]="options" filter></nx-multi-select>
    </nx-formfield>
  </form>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [OverlayModule, NxDropdownModule, FormsModule, ReactiveFormsModule, NxFormfieldModule],
})
class MultiSelectFilterInFormComponent extends DropdownTest {
  options = ['BMW', 'Audi', 'Volvo', 'Mini'];
  testForm = new FormBuilder().group({
    testControl: [['BMW'], Validators.required],
  });
}

@Component({
  selector: 'test-tab-index-multi-select-component',
  template: `<nx-formfield>
    <nx-multi-select
      [options]="options"
      [tabIndex]="tabIndex"
      [disabled]="disabled"
    ></nx-multi-select>
  </nx-formfield>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [OverlayModule, NxDropdownModule, FormsModule, ReactiveFormsModule, NxFormfieldModule],
})
class TabIndexMultiSelectComponent extends DropdownTest {
  options = ['BMW', 'Audi', 'Volvo', 'Mini'];
  tabIndex = 0;
  disabled = false;
}

@Component({
  selector: 'test-disabled-preselected-multi-select-component',
  template: `<nx-formfield label="Car brand" [appearance]="appearance">
    <nx-multi-select
      [(ngModel)]="model"
      [options]="options"
      selectLabel="label"
      selectValue="value"
      selectDisabled="disabled"
    ></nx-multi-select>
  </nx-formfield>`,
  imports: [OverlayModule, NxDropdownModule, FormsModule, ReactiveFormsModule, NxFormfieldModule],
})
class DisabledPreselectedMultiSelectComponent extends DropdownTest {
  options = [
    { label: 'BMW', value: 'BMW', disabled: true },
    { label: 'Audi', value: 'Audi', disabled: false },
    { label: 'Volvo', value: 'Volvo', disabled: false },
  ];
  override model: any[] = ['BMW'];
}
