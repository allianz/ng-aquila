import { NxErrorComponent } from '@allianz/ng-aquila/base';
import { ALLIANZ_ONE } from '@allianz/ng-aquila/config/allianz-one/token';
import { NxInfoIconComponent } from '@allianz/ng-aquila/info-icon';
import { DOWN_ARROW, ENTER, UP_ARROW } from '@angular/cdk/keycodes';
import { OverlayContainer } from '@angular/cdk/overlay';
import { _getFocusedElementPierceShadowDom } from '@angular/cdk/platform';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  Injectable,
  signal,
  Type,
  ViewChild,
} from '@angular/core';
import {
  ComponentFixture,
  fakeAsync,
  flush,
  inject,
  TestBed,
  tick,
  waitForAsync,
} from '@angular/core/testing';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';

import { dispatchKeyboardEvent } from '../cdk-test-utils';
import {
  InputModeType,
  NxTimefieldComponent,
  TIMEFIELD_DEFAULT_OPTIONS,
} from './timefield.component';
import { NxTimefieldModule } from './timefield.module';
import { NxTimefieldIntl } from './timefield-intl';

@Directive({ standalone: true })
abstract class TimefieldTest {
  @ViewChild(NxTimefieldComponent)
  timefieldInstance!: NxTimefieldComponent;

  label = '';
  negative = false;
  disabled = false;
  readonly = false;
  required = false;
  time = '';
  twelveHourFormat = false;
  withTimepicker = false;
  inputMode = '';
}

@Injectable()
class MyIntl extends NxTimefieldIntl {
  inputFieldHoursAriaLabel = 'stunden';
  inputFieldMinutesAriaLabel = 'minuten';
}

describe('NxTimefieldComponent', () => {
  let fixture: ComponentFixture<TimefieldTest>;
  let testInstance: TimefieldTest;
  let timefieldInstance: NxTimefieldComponent;
  let timefieldElement: HTMLElement;
  let inputElementHours: HTMLInputElement;
  let inputElementMinutes: HTMLInputElement;
  let overlayContainer: OverlayContainer;

  function createTestComponent(component: Type<TimefieldTest>) {
    fixture = TestBed.createComponent(component);
    fixture.detectChanges();
    testInstance = fixture.componentInstance;
    timefieldInstance = testInstance.timefieldInstance;
    timefieldElement = fixture.nativeElement.querySelector('nx-timefield');
    inputElementHours = fixture.nativeElement.querySelector(
      '.nx-timefield-input__field__hours',
    ) as HTMLInputElement;
    inputElementMinutes = fixture.nativeElement.querySelector(
      '.nx-timefield-input__field__minutes',
    ) as HTMLInputElement;
  }

  const assertTime = (time?: string | null) => {
    fixture.detectChanges();

    switch (time) {
      case null:
        expect(timefieldInstance.time).toBeNull();
        break;
      case undefined:
        expect(timefieldInstance.time).toBeUndefined();
        break;
      default:
        expect(timefieldInstance.time).toBe(time);
    }
  };
  const flushAndAssertTime = (time?: string | null) => {
    fixture.detectChanges();
    tick();
    fixture.detectChanges();
    tick();
    assertTime(time);
  };

  function getPickerListElement() {
    return overlayContainer.getContainerElement().querySelector('.option-list');
  }

  function getPickerOptions() {
    return overlayContainer
      .getContainerElement()
      .querySelectorAll<HTMLLIElement>('.option-list li');
  }

  function getToggleButton() {
    return fixture.nativeElement.querySelector('.nx-timepicker-toggle-button') as HTMLButtonElement;
  }

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [
        NxTimefieldModule,
        FormsModule,
        ReactiveFormsModule,
        DefaultOptionsProvderTimefield,
        SimpleTimefield,
        ConfigurableTimefield,
        ReactiveTimefield,
        TemplateDrivenTimefield,
        TemplateDrivenOnPushTimefield,
        OverrideDefaultLabelsTimefield,
        CustomValidationTimefield,
        InlineTimefield,
        ProjectedContentTimefield,
      ],
    }).compileComponents();

    inject([OverlayContainer], (oc: OverlayContainer) => {
      overlayContainer = oc;
    })();
  }));

  it('should create a simple timefield component', () => {
    createTestComponent(SimpleTimefield);
    expect(timefieldInstance).toBeTruthy();
  });

  it('does not point the formfield label at the non-labelable timefield', () => {
    createTestComponent(SimpleTimefield);

    expect(timefieldElement.querySelector('.nx-formfield__label')!.hasAttribute('for')).toBe(false);
  });

  // `<label for>` cannot reach the hours input, since the id sits on the nx-timefield host.
  it('focuses the hours input when the label of an empty timefield is clicked', () => {
    createTestComponent(SimpleTimefield);

    timefieldElement.querySelector<HTMLElement>('.nx-formfield__label')!.click();

    expect(document.activeElement).toBe(inputElementHours);
  });

  it('focuses the minutes input when the label of a filled timefield is clicked', () => {
    createTestComponent(SimpleTimefield);
    inputElementHours.value = '10';
    inputElementHours.dispatchEvent(new Event('input'));
    inputElementMinutes.value = '30';
    inputElementMinutes.dispatchEvent(new Event('input'));
    inputElementMinutes.blur();
    fixture.detectChanges();

    timefieldElement.querySelector<HTMLElement>('.nx-formfield__label')!.click();

    expect(document.activeElement).toBe(inputElementMinutes);
  });

  it('focuses the hours input when the space next to the inputs is clicked', () => {
    createTestComponent(SimpleTimefield);

    timefieldElement.querySelector<HTMLElement>('.nx-formfield__input')!.click();

    expect(document.activeElement).toBe(inputElementHours);
  });

  it('keeps focus in the minutes input when the space next to the inputs is clicked', () => {
    createTestComponent(SimpleTimefield);
    inputElementMinutes.focus();

    timefieldElement.querySelector<HTMLElement>('.nx-formfield__input')!.click();

    expect(document.activeElement).toBe(inputElementMinutes);
  });

  describe('inline', () => {
    it('should forward inline to the inner formfield and keep an accessible name', () => {
      createTestComponent(InlineTimefield);
      const formfieldElement = timefieldElement.querySelector('nx-formfield')!;
      expect(formfieldElement).not.toHaveClass('nx-formfield--inline');

      (testInstance as InlineTimefield).inline = true;
      fixture.detectChanges();

      expect(formfieldElement).toHaveClass('nx-formfield--inline');
      expect(timefieldInstance.getLabelledBy()).toBeTruthy();
    });
  });

  describe('projected content forwarding', () => {
    it('forwards a projected nxFormfieldPrefix into the inner formfield', () => {
      createTestComponent(ProjectedContentTimefield);
      expect(timefieldElement.querySelector('.nx-formfield__prefix')!.textContent).toContain(
        'content-prefix',
      );
    });

    it('forwards a projected nxFormfieldSuffix into the inner formfield', () => {
      createTestComponent(ProjectedContentTimefield);
      expect(timefieldElement.querySelector('.nx-formfield__suffix')!.textContent).toContain(
        'content-suffix',
      );
    });

    it('forwards a projected nxFormfieldAppendix into the inner formfield', () => {
      createTestComponent(ProjectedContentTimefield);
      expect(timefieldElement.querySelector('.nx-formfield__appendix')!.textContent).toContain(
        'content-appendix',
      );
    });

    it('does not render an appendix container when no appendix or label-info content is projected', () => {
      createTestComponent(SimpleTimefield);
      expect(timefieldElement.querySelector('.nx-formfield__appendix')).toBeNull();
    });

    it('routes a projected nxLabelInfo icon into the appendix under NDBX (default)', () => {
      createTestComponent(ProjectedContentTimefield);
      expect(timefieldElement.querySelector('.nx-formfield__appendix nx-info-icon')).not.toBeNull();
      expect(timefieldElement.querySelector('.nx-formfield__label-holder nx-info-icon')).toBeNull();
    });

    it('renders the internal timepicker toggle button alongside a projected suffix, as distinct content', () => {
      createTestComponent(ProjectedContentTimefield);
      (testInstance as ProjectedContentTimefield).withTimepicker = true;
      fixture.detectChanges();

      const suffix = timefieldElement.querySelector('.nx-formfield__suffix')!;
      expect(suffix.querySelector('.nx-timepicker-toggle-button')).toBeTruthy();
      expect(suffix.textContent).toContain('content-suffix');
    });
  });

  it('should set minimum minutes to 0 by default', () => {
    createTestComponent(SimpleTimefield);
    expect(timefieldInstance.minMinutes).toBe(0);
  });

  it('should set minimum hours to 0 by default', () => {
    createTestComponent(SimpleTimefield);
    expect(timefieldInstance.minHours).toBe(0);
  });

  it('should set maximum minutes to 59 by default', () => {
    createTestComponent(SimpleTimefield);
    expect(timefieldInstance.maxMinutes).toBe(59);
  });

  it('should set maximum hours to 23 by default', () => {
    createTestComponent(SimpleTimefield);
    expect(timefieldInstance.maxHours).toBe(23);
  });

  it('should set 12h toggle to false by default', () => {
    createTestComponent(SimpleTimefield);
    expect(timefieldInstance._toggleAMPM).toBeFalsy();
  });

  it('should have default inputmode="decimal"', () => {
    createTestComponent(SimpleTimefield);
    expect(inputElementHours.getAttribute('inputmode')).toBe('decimal');
    expect(inputElementMinutes.getAttribute('inputmode')).toBe('decimal');
  });

  it('should be able to set inputmode', fakeAsync(() => {
    createTestComponent(InputModeTimefield);
    const templateInstance = testInstance as InputModeTimefield;
    fixture.detectChanges();
    flush();
    templateInstance.inputMode = 'numeric';
    fixture.detectChanges();
    flush();
    expect(inputElementHours.getAttribute('inputmode')).toBe('numeric');
    expect(inputElementMinutes.getAttribute('inputmode')).toBe('numeric');

    templateInstance.inputMode = 'text';
    fixture.detectChanges();
    flush();
    expect(inputElementHours.getAttribute('inputmode')).toBe('text');
    expect(inputElementMinutes.getAttribute('inputmode')).toBe('text');
  }));

  it('should prevent setting time if timeformat is not in ISO 24h format', fakeAsync(() => {
    createTestComponent(TemplateDrivenTimefield);
    const templateInstance = testInstance as TemplateDrivenTimefield;
    flushAndAssertTime('00:00');
    templateInstance.today = '00:00:00';
    flushAndAssertTime(null);
    templateInstance.today = '00-00';
    flushAndAssertTime(null);
    templateInstance.today = '00/00';
    flushAndAssertTime(null);
    templateInstance.today = '00.00';
    flushAndAssertTime(null);
  }));

  it('should set time correctly in 24h format in template driven form with onPush change detection', fakeAsync(() => {
    createTestComponent(TemplateDrivenOnPushTimefield);
    flushAndAssertTime('00:00');
  }));

  it('should not set hours field if it is not between 0 and 23 in a template driven form', fakeAsync(() => {
    createTestComponent(TemplateDrivenTimefield);
    const templateInstance = testInstance as TemplateDrivenTimefield;
    templateInstance.today = '24:00';
    flushAndAssertTime(null);
    fixture.detectChanges();
    tick();
    expect(timefieldInstance.hours).toBe('');
  }));

  it('should not set minutes field if it is not between 0 and 59 in a template driven form', fakeAsync(() => {
    createTestComponent(TemplateDrivenTimefield);
    const templateInstance = testInstance as TemplateDrivenTimefield;
    templateInstance.today = '22:62';
    flushAndAssertTime(null);
    fixture.detectChanges();
    tick();
    expect(timefieldInstance.minutes).toBe('');
  }));

  it('should show error when hours field is not between 0 and 23 in a reactive form', fakeAsync(() => {
    createTestComponent(ReactiveTimefield);
    const reactInstance = testInstance as ReactiveTimefield;
    reactInstance.twelveHourFormat = true;
    reactInstance.testForm.setValue({ today: '24:00' });
    fixture.detectChanges();
    tick();
    fixture.detectChanges();
    tick();
    expect(inputElementHours.value).toBe('');
    inputElementMinutes.click();
    fixture.detectChanges();
    tick();
    expect(reactInstance.testForm.status).toBe('INVALID');
  }));

  it('should validate time fields when control is non required', fakeAsync(() => {
    createTestComponent(CustomValidationTimefield);
    const reactInstance = testInstance as CustomValidationTimefield;
    reactInstance.twelveHourFormat = true;
    inputElementHours.value = '25';
    inputElementHours.value = '60';

    inputElementHours.dispatchEvent(new Event('input'));
    inputElementHours.focus();
    inputElementHours.blur();

    fixture.detectChanges();
    tick();

    expect(reactInstance.testForm.status).toBe('INVALID');
  }));

  it('should validate time fields when input non-number character', fakeAsync(() => {
    createTestComponent(CustomValidationTimefield);
    const reactInstance = testInstance as CustomValidationTimefield;
    reactInstance.twelveHourFormat = true;
    inputElementHours.value = 'hh';

    inputElementHours.dispatchEvent(new Event('input'));
    inputElementHours.focus();
    inputElementHours.blur();

    fixture.detectChanges();
    tick();

    expect(reactInstance.testForm.status).toBe('INVALID');
  }));

  it('should show error when minutes field is not between 0 and 59 in a reactive form', fakeAsync(() => {
    createTestComponent(ReactiveTimefield);
    const reactInstance = testInstance as ReactiveTimefield;
    reactInstance.twelveHourFormat = true;
    reactInstance.testForm.setValue({ today: '11:60' });
    fixture.detectChanges();
    tick();
    fixture.detectChanges();
    tick();
    expect(inputElementMinutes.value).toBe('');
    inputElementMinutes.click();
    fixture.detectChanges();
    tick();
    expect(reactInstance.testForm.status).toBe('INVALID');
  }));

  it('should show error message and link input aria-descridebby with error id', () => {
    createTestComponent(ReactiveTimefield);
    inputElementHours.value = 'd';
    inputElementHours.dispatchEvent(new Event('input'));
    inputElementHours.focus();
    inputElementHours.blur();
    fixture.detectChanges();

    const error = fixture.nativeElement.querySelector('.nx-error__content');
    expect(error).toBeTruthy();
    expect(inputElementMinutes.getAttribute('aria-describedby')).toBe(error?.id);
    expect(inputElementHours.getAttribute('aria-describedby')).toBe(error?.id);
  });

  it('should not log an NG01354 warning for the internal AM/PM toggle inside a form', () => {
    createTestComponent(ReactiveTimefield);
    const reactInstance = testInstance as ReactiveTimefield;
    const warnSpy = vi.spyOn(console, 'warn');

    reactInstance.twelveHourFormat = true;
    fixture.detectChanges();

    expect(warnSpy).not.toHaveBeenCalledWith(expect.stringContaining('NG01354'));
  });

  it('should not set value for any non-numeric entries', fakeAsync(() => {
    createTestComponent(TemplateDrivenTimefield);
    const templateInstance = testInstance as TemplateDrivenTimefield;
    templateInstance.today = 'abcd';
    flushAndAssertTime(null);
    fixture.detectChanges();
    tick();
    expect(timefieldInstance.minutes).toBe('');
  }));

  it('should emit change event in 24h ISO format', fakeAsync(() => {
    createTestComponent(TemplateDrivenTimefield);
    const templateInstance = testInstance as TemplateDrivenTimefield;
    flushAndAssertTime('00:00');
    const spy = vi.spyOn(timefieldInstance.valueChange, 'emit');
    templateInstance.today = '12:00';
    flushAndAssertTime('12:00');
    expect(timefieldInstance.valueChange.emit).toHaveBeenCalledWith('12:00');
    expect(spy).toHaveBeenCalledTimes(1);
  }));

  it('should not show timepicker by default', () => {
    createTestComponent(SimpleTimefield);
    expect(getToggleButton()).toBeFalsy();
  });

  it('should show timepicker when withTimepicker is true', () => {
    createTestComponent(ConfigurableTimefield);
    fixture.componentInstance.withTimepicker = true;
    fixture.detectChanges();
    fixture.detectChanges();
    expect(getToggleButton()).toBeTruthy();
  });

  it('should show timepicker when enabled via default options', () => {
    createTestComponent(DefaultOptionsProvderTimefield);
    expect(getToggleButton()).toBeTruthy();
  });

  describe('twelveHourFormat', () => {
    it('should set twelveHourFormat programmatically', () => {
      createTestComponent(ConfigurableTimefield);
      timefieldInstance.twelveHourFormat = true;
      fixture.detectChanges();
      expect(timefieldInstance._toggleAMPM).toBe('AM');
      timefieldInstance.twelveHourFormat = false;
      fixture.detectChanges();
      expect(timefieldInstance._toggleAMPM).toBeNull();
    });

    it('should set minumum minutes to 0 by default', () => {
      createTestComponent(ConfigurableTimefield);
      timefieldInstance.twelveHourFormat = true;
      fixture.detectChanges();
      expect(timefieldInstance.minMinutes).toBe(0);
    });

    it('should set minumum hours to 1 by default', () => {
      createTestComponent(ConfigurableTimefield);
      timefieldInstance.twelveHourFormat = true;
      fixture.detectChanges();
      expect(timefieldInstance.minHours).toBe(1);
    });

    it('should set maximum minutes to 59 by default', () => {
      createTestComponent(ConfigurableTimefield);
      timefieldInstance.twelveHourFormat = true;
      fixture.detectChanges();
      expect(timefieldInstance.maxMinutes).toBe(59);
    });

    it('should set maximum hours to 12 by default', () => {
      createTestComponent(ConfigurableTimefield);
      timefieldInstance.twelveHourFormat = true;
      fixture.detectChanges();
      expect(timefieldInstance.maxHours).toBe(12);
    });

    it('should always set the model value in 24h format', fakeAsync(() => {
      createTestComponent(TemplateDrivenTimefield);
      const templateInstance = testInstance as TemplateDrivenTimefield;
      flushAndAssertTime('00:00');
      templateInstance.twelveHourFormat = true;
      fixture.detectChanges();
      expect(timefieldInstance._toggleAMPM).toBe('AM');
      inputElementHours.value = '12';
      inputElementMinutes.value = '00';
      fixture.detectChanges();
      tick();
      flushAndAssertTime('00:00');
      fixture.detectChanges();
      tick();
      expect(timefieldInstance.minutes).toBe('00');
      expect(timefieldInstance.hours).toBe('00');
    }));

    it('should switch correctly between am/pm and set correct 24h time in model', () => {
      createTestComponent(ConfigurableTimefield);
      timefieldInstance.twelveHourFormat = true;
      fixture.detectChanges();
      expect(timefieldInstance._toggleAMPM).toBe('AM');
      expect(timefieldInstance.minHours).toBe(1);
      expect(timefieldInstance.maxHours).toBe(12);
      timefieldInstance.twelveHourFormat = false;
      fixture.detectChanges();
      expect(timefieldInstance._toggleAMPM).toBeNull();
      expect(timefieldInstance.minHours).toBe(0);
      expect(timefieldInstance.maxHours).toBe(23);
    });
  });

  describe('disabled', () => {
    it('should update view on disabled change', () => {
      createTestComponent(ConfigurableTimefield);
      timefieldInstance.disabled = true;
      fixture.detectChanges();
      expect(timefieldElement).toHaveClass('is-disabled');
    });
  });

  describe('readonly', () => {
    it('should mark hours and minutes inputs as readonly', () => {
      createTestComponent(ConfigurableTimefield);
      testInstance.readonly = true;
      fixture.detectChanges();
      expect(inputElementHours.readOnly).toBe(true);
      expect(inputElementMinutes.readOnly).toBe(true);
    });

    it('should not open the timepicker overlay when readonly', () => {
      createTestComponent(ConfigurableTimefield);
      testInstance.withTimepicker = true;
      testInstance.readonly = true;
      fixture.detectChanges();
      getToggleButton().click();
      fixture.detectChanges();
      expect(getPickerListElement()).toBeFalsy();
    });

    it('should set readonly programmatically with setReadonly', () => {
      createTestComponent(ConfigurableTimefield);
      timefieldInstance.setReadonly(true);
      fixture.detectChanges();
      expect(inputElementHours.readOnly).toBe(true);
      expect(inputElementMinutes.readOnly).toBe(true);

      timefieldInstance.setReadonly(false);
      fixture.detectChanges();
      expect(inputElementHours.readOnly).toBe(false);
      expect(inputElementMinutes.readOnly).toBe(false);
    });
  });

  describe('negative', () => {
    it('should update view on negative change', () => {
      createTestComponent(ConfigurableTimefield);
      timefieldInstance.negative = true;
      fixture.detectChanges();
      expect(timefieldElement).toHaveClass('is-negative');
    });
  });

  describe('blur', () => {
    it('should zero pad the hours field if the value is <10', () => {
      createTestComponent(SimpleTimefield);
      inputElementHours.value = '0';
      inputElementHours.dispatchEvent(new Event('input'));
      inputElementHours.focus();
      fixture.detectChanges();
      expect(_getFocusedElementPierceShadowDom()).toEqual(inputElementHours);
      expect(inputElementHours.value).toBe('0');
      inputElementHours.blur();
      fixture.detectChanges();
      expect(timefieldInstance.hours).toBe('00');
      expect(inputElementHours.value).toBe('00');
    });

    it('should zero pad the minutes field if the value is <10', () => {
      createTestComponent(SimpleTimefield);
      inputElementMinutes.value = '0';
      inputElementMinutes.dispatchEvent(new Event('input'));
      inputElementMinutes.focus();
      fixture.detectChanges();
      expect(_getFocusedElementPierceShadowDom()).toEqual(inputElementMinutes);
      expect(inputElementMinutes.value).toBe('0');
      inputElementMinutes.blur();
      fixture.detectChanges();
      expect(timefieldInstance.minutes).toBe('00');
      expect(inputElementMinutes.value).toBe('00');
    });

    it('should zero pad the hours field if the value is <10 when focus goes from hours to minutes field', () => {
      createTestComponent(SimpleTimefield);
      inputElementHours.value = '0';
      inputElementHours.dispatchEvent(new Event('input'));
      inputElementHours.focus();
      fixture.detectChanges();
      expect(_getFocusedElementPierceShadowDom()).toEqual(inputElementHours);
      expect(inputElementHours.value).toBe('0');

      inputElementMinutes.focus();
      fixture.detectChanges();
      expect(_getFocusedElementPierceShadowDom()).toEqual(inputElementMinutes);
      expect(timefieldInstance.hours).toBe('00');
      expect(inputElementHours.value).toBe('00');
    });
  });

  describe('overlay opening and closing', () => {
    it('should open overlay on toggle button click', () => {
      createTestComponent(ConfigurableTimefield);
      fixture.componentInstance.withTimepicker = true;
      fixture.detectChanges();
      getToggleButton().click();
      fixture.detectChanges();
      expect(getPickerListElement()).toBeTruthy();
    });

    it('should open overlay on toggle button keydown events', () => {
      createTestComponent(ConfigurableTimefield);
      fixture.componentInstance.withTimepicker = true;
      fixture.detectChanges();
      getToggleButton().click();
      fixture.detectChanges();
      expect(getPickerListElement()).toBeTruthy();
    });

    it('should open overlay on input field keydown events', () => {
      createTestComponent(ConfigurableTimefield);
      fixture.componentInstance.withTimepicker = true;
      fixture.detectChanges();
      inputElementHours.focus();
      inputElementHours.value = '1';
      dispatchKeyboardEvent(inputElementHours, 'keydown', 49);
      fixture.detectChanges();
      expect(getPickerListElement()).toBeTruthy();
    });

    it('should keep focus on input field when an option was clicked', () => {
      createTestComponent(ConfigurableTimefield);
      fixture.componentInstance.withTimepicker = true;
      fixture.detectChanges();
      inputElementHours.focus();
      inputElementHours.value = '1';
      dispatchKeyboardEvent(inputElementHours, 'keydown', 49);
      fixture.detectChanges();
      expect(getPickerListElement()).toBeTruthy();
      const options = getPickerOptions();
      options[0].click();
      fixture.detectChanges();
      expect(_getFocusedElementPierceShadowDom()).toEqual(inputElementHours);
    });

    it('should keep focus on toggle button when an option was clicked', () => {
      createTestComponent(ConfigurableTimefield);
      fixture.componentInstance.withTimepicker = true;
      fixture.detectChanges();
      const toggleButton = getToggleButton();
      toggleButton.click();
      toggleButton.focus();
      fixture.detectChanges();
      expect(_getFocusedElementPierceShadowDom()).toEqual(toggleButton);
      const options = getPickerOptions();
      options[0].click();
      fixture.detectChanges();
      expect(_getFocusedElementPierceShadowDom()).toEqual(toggleButton);
    });

    it('should close overlay when backdrop is clicked', () => {
      createTestComponent(ConfigurableTimefield);
      fixture.componentInstance.withTimepicker = true;
      fixture.detectChanges();
      const toggleButton = getToggleButton();
      toggleButton.click();
      toggleButton.focus();
      fixture.detectChanges();
      expect(getPickerListElement()).toBeTruthy();
      const backdrop = overlayContainer
        .getContainerElement()
        .querySelector('.cdk-overlay-backdrop') as HTMLDivElement;
      backdrop.click();
      fixture.detectChanges();
      expect(getPickerListElement()).toBeFalsy();
    });

    it('should close overlay when the component loses focus', () => {
      createTestComponent(ConfigurableTimefield);
      fixture.componentInstance.withTimepicker = true;
      fixture.detectChanges();
      const toggleButton = getToggleButton();
      toggleButton.click();
      toggleButton.focus();
      fixture.detectChanges();
      expect(_getFocusedElementPierceShadowDom()).toEqual(toggleButton);
      expect(getPickerListElement()).toBeTruthy();
      toggleButton.blur();
      fixture.detectChanges();
      expect(getPickerListElement()).toBeFalsy();
    });
  });

  describe('validation', () => {
    it('should not show the error initially', () => {
      createTestComponent(ReactiveTimefield);
      const reactInstance = testInstance as ReactiveTimefield;
      expect(reactInstance.testForm.touched).toBe(false);
      expect(reactInstance.testForm.status).toBe('INVALID');
      expect(timefieldElement).not.toHaveClass('has-error');
      expect(timefieldElement).toHaveClass('ng-untouched');
    });

    it('should reflect the error state', fakeAsync(() => {
      createTestComponent(ReactiveTimefield);
      const reactInstance = testInstance as ReactiveTimefield;
      assertTime(null);
      expect(reactInstance.testForm.status).toBe('INVALID');
      reactInstance.testForm.patchValue({ today: '00:00' });
      fixture.detectChanges();
      tick();
      assertTime('00:00');
      expect(reactInstance.testForm.status).toBe('VALID');
    }));

    it('should mark as touched on blur only', () => {
      createTestComponent(ReactiveTimefield);
      const form = (testInstance as ReactiveTimefield).testForm;
      expect(form.touched).toBe(false);
      // test input event to avoid a regression
      inputElementHours.value = '0';
      inputElementHours.dispatchEvent(new Event('input'));
      inputElementHours.focus();
      fixture.detectChanges();
      expect(form.touched).toBe(false);
      inputElementHours.blur();
      fixture.detectChanges();
      expect(form.touched).toBe(true);
    });

    it('should mark as touched when option is selected', () => {
      createTestComponent(ReactiveTimefield);
      fixture.componentInstance.withTimepicker = true;
      fixture.detectChanges();
      const form = (testInstance as ReactiveTimefield).testForm;
      const toggleButton = getToggleButton();
      toggleButton.click();
      fixture.detectChanges();
      const options = getPickerOptions();
      options[0].click();
      fixture.detectChanges();

      expect(form.touched).toBe(true);
    });

    it('should mark as touched when the panel closes without selecting', () => {
      createTestComponent(ReactiveTimefield);
      fixture.componentInstance.withTimepicker = true;
      fixture.detectChanges();
      const form = (testInstance as ReactiveTimefield).testForm;
      const toggleButton = getToggleButton();
      toggleButton.click();
      fixture.detectChanges();
      const backdrop = overlayContainer
        .getContainerElement()
        .querySelector('.cdk-overlay-backdrop') as HTMLDivElement;
      backdrop.click();
      fixture.detectChanges();
      expect(form.touched).toBe(true);
    });

    it('should show error only when all inputs have lost focus', () => {
      createTestComponent(ReactiveTimefield);

      inputElementHours.value = '25';
      inputElementHours.dispatchEvent(new Event('input'));
      inputElementHours.focus();
      fixture.detectChanges();
      expect(timefieldElement).not.toHaveClass('has-error');

      inputElementMinutes.dispatchEvent(new Event('input'));
      inputElementMinutes.focus();
      fixture.detectChanges();
      expect(timefieldElement).not.toHaveClass('has-error');

      inputElementMinutes.blur();
      fixture.detectChanges();
      expect(timefieldElement).toHaveClass('has-error');
    });

    it('should reflect error state when control validator changes', () => {
      createTestComponent(ReactiveTimefield);
      const reactInstance = testInstance as ReactiveTimefield;
      const formControl = reactInstance.testForm.get('today') as FormControl;

      inputElementHours.dispatchEvent(new Event('input'));
      inputElementHours.focus();
      inputElementHours.blur();
      fixture.detectChanges();
      expect(timefieldElement).toHaveClass('has-error');

      formControl.clearValidators();
      formControl.updateValueAndValidity();
      fixture.detectChanges();
      expect(timefieldElement).not.toHaveClass('has-error');

      formControl.setValidators(() => ({ customError: true }));
      formControl.updateValueAndValidity();
      fixture.detectChanges();
      expect(timefieldElement).toHaveClass('has-error');
    });
  });

  describe('selection in timepicker', () => {
    it('should be possible to select via click when input is focused', () => {
      createTestComponent(ConfigurableTimefield);
      fixture.componentInstance.withTimepicker = true;
      fixture.detectChanges();
      inputElementHours.focus();
      inputElementHours.value = '1';
      dispatchKeyboardEvent(inputElementHours, 'keydown', 49, '1');
      fixture.detectChanges();
      const options = getPickerOptions();
      options[0].click();
      fixture.detectChanges();
      expect(inputElementHours.value).toBe('00');
      expect(inputElementMinutes.value).toBe('00');
      expect(getPickerListElement()).toBeFalsy();
    });

    it('should be possible to select via keyboard when input is focused', async () => {
      createTestComponent(ConfigurableTimefield);
      fixture.componentInstance.withTimepicker = true;
      fixture.detectChanges();
      inputElementHours.focus();
      inputElementHours.value = '1';
      dispatchKeyboardEvent(inputElementHours, 'keydown', 49, '1');
      fixture.detectChanges();
      inputElementHours.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      dispatchKeyboardEvent(inputElementHours, 'keydown', ENTER, 'Enter');
      fixture.detectChanges();
      // this should really be 01 because "1" was entered, but the whole logic has its flaws right now
      // should be improved later
      expect(inputElementHours.value).toBe('00');
      expect(getPickerListElement()).toBeFalsy();
      dispatchKeyboardEvent(inputElementHours, 'keydown', 49, '1');
      fixture.detectChanges();
      await fixture.whenStable();
      dispatchKeyboardEvent(inputElementHours, 'keydown', DOWN_ARROW, 'ArrowDown');
      fixture.detectChanges();
      dispatchKeyboardEvent(inputElementHours, 'keydown', ENTER, 'Enter');
      fixture.detectChanges();
      expect(inputElementHours.value).toBe('00');
      expect(inputElementMinutes.value).toBe('30');
      expect(getPickerListElement()).toBeFalsy();
    });

    it('should not reference an option in aria-activedescendant once closed', () => {
      createTestComponent(ConfigurableTimefield);
      fixture.componentInstance.withTimepicker = true;
      fixture.detectChanges();
      getToggleButton().click();
      fixture.detectChanges();
      dispatchKeyboardEvent(inputElementHours, 'keydown', DOWN_ARROW, 'ArrowDown');
      fixture.detectChanges();
      expect(inputElementHours.getAttribute('aria-activedescendant')).toBeTruthy();

      dispatchKeyboardEvent(inputElementHours, 'keydown', ENTER, 'Enter');
      fixture.detectChanges();

      expect(getPickerListElement()).toBeFalsy();
      expect(inputElementHours.hasAttribute('aria-activedescendant')).toBe(false);
      expect(inputElementMinutes.hasAttribute('aria-activedescendant')).toBe(false);
    });

    it('should reference a rendered option in aria-activedescendant after reopening', async () => {
      createTestComponent(ConfigurableTimefield);
      fixture.componentInstance.withTimepicker = true;
      fixture.detectChanges();
      getToggleButton().click();
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
      expect(inputElementHours.getAttribute('aria-activedescendant')).toBeTruthy();
      getPickerOptions()[2].click();
      fixture.detectChanges();

      getToggleButton().click();
      fixture.detectChanges();
      expect(inputElementHours.hasAttribute('aria-activedescendant')).toBe(false);
      await fixture.whenStable();
      fixture.detectChanges();

      const id = inputElementHours.getAttribute('aria-activedescendant');
      expect(document.getElementById(id!)?.textContent?.trim()).toBe(
        getPickerOptions()[2].textContent?.trim(),
      );
    });

    it('should be possible to select via click when toggle button is focused', () => {
      createTestComponent(ConfigurableTimefield);
      fixture.componentInstance.withTimepicker = true;
      fixture.detectChanges();
      const toggleButton = getToggleButton();
      toggleButton.click();
      toggleButton.focus();
      fixture.detectChanges();
      const options = getPickerOptions();
      options[0].click();
      fixture.detectChanges();
      expect(inputElementHours.value).toBe('00');
      expect(inputElementMinutes.value).toBe('00');
      expect(getPickerListElement()).toBeFalsy();
    });

    it('should be possible to select via keyboard when toggle button is focused', fakeAsync(() => {
      createTestComponent(ConfigurableTimefield);
      fixture.componentInstance.withTimepicker = true;
      fixture.detectChanges();
      const toggleButton = getToggleButton();
      toggleButton.click();
      toggleButton.focus();
      fixture.detectChanges();
      flush();
      dispatchKeyboardEvent(inputElementHours, 'keydown', ENTER, 'Enter');
      fixture.detectChanges();
      flush();
      expect(inputElementHours.value).toBe('00');
      expect(inputElementMinutes.value).toBe('00');
      expect(getPickerListElement()).toBeFalsy();
      toggleButton.click();
      toggleButton.focus();
      fixture.detectChanges();
      flush();
      dispatchKeyboardEvent(inputElementHours, 'keydown', DOWN_ARROW, 'ArrowDown');
      fixture.detectChanges();
      flush();
      dispatchKeyboardEvent(inputElementHours, 'keydown', ENTER, 'Enter');
      fixture.detectChanges();
      flush();
      expect(inputElementHours.value).toBe('00');
      expect(inputElementMinutes.value).toBe('30');
      expect(getPickerListElement()).toBeFalsy();
    }));

    it('should update active option when typing', () => {
      createTestComponent(ConfigurableTimefield);
      fixture.componentInstance.withTimepicker = true;
      fixture.detectChanges();
      inputElementHours.focus();
      inputElementHours.value = '0';
      dispatchKeyboardEvent(inputElementHours, 'keydown', 48, '0');
      fixture.detectChanges();
      inputElementHours.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      const targetOption = Array.from(getPickerOptions()).find(
        (option) => option.textContent === '00:00',
      );
      expect(targetOption).toBeTruthy();
      expect(inputElementHours.getAttribute('aria-activedescendant')).toBe(targetOption!.id);
    });

    it('should update active item on keydown events', () => {
      createTestComponent(ConfigurableTimefield);
      fixture.componentInstance.withTimepicker = true;
      fixture.detectChanges();
      inputElementHours.focus();
      inputElementHours.value = '0';
      dispatchKeyboardEvent(inputElementHours, 'keydown', 48, '0');
      fixture.detectChanges();
      inputElementHours.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      dispatchKeyboardEvent(inputElementHours, 'keydown', DOWN_ARROW, 'ArrowDown');
      fixture.detectChanges();
      const firstOption = Array.from(getPickerOptions()).find(
        (option) => option.textContent === '00:00',
      );
      const secondOption = Array.from(getPickerOptions()).find(
        (option) => option.textContent === '00:30',
      );
      expect(firstOption).toBeTruthy();
      expect(secondOption).toBeTruthy();
      expect(inputElementHours.getAttribute('aria-activedescendant')).toBe(secondOption!.id);
      dispatchKeyboardEvent(inputElementHours, 'keydown', UP_ARROW, 'ArrowUp');
      fixture.detectChanges();
      expect(inputElementHours.getAttribute('aria-activedescendant')).toBe(firstOption!.id);
    });
  });

  describe('typing behaviour', () => {
    function press(target: HTMLElement, key: string, init: KeyboardEventInit = {}) {
      const event = new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true,
        ...init,
      });
      target.dispatchEvent(event);
      fixture.detectChanges();
      return event;
    }

    function paste(target: HTMLElement, text: string) {
      const clipboardData = new DataTransfer();
      clipboardData.setData('text/plain', text);
      target.dispatchEvent(
        new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }),
      );
      fixture.detectChanges();
    }

    beforeEach(() => createTestComponent(SimpleTimefield));

    it('moves focus to the minutes when the hours are filled', () => {
      inputElementHours.focus();
      inputElementHours.value = '12';
      inputElementHours.setSelectionRange(2, 2);
      inputElementHours.dispatchEvent(new Event('input'));
      expect(document.activeElement).toBe(inputElementMinutes);
    });

    it('advances to the minutes after a digit that cannot start a 12h hour', () => {
      timefieldInstance.twelveHourFormat = true;
      fixture.detectChanges();
      inputElementHours.focus();
      inputElementHours.value = '2';
      inputElementHours.setSelectionRange(1, 1);
      inputElementHours.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      expect(inputElementHours.value).toBe('02');
      expect(document.activeElement).toBe(inputElementMinutes);

      inputElementHours.focus();
      inputElementHours.value = '1';
      inputElementHours.setSelectionRange(1, 1);
      inputElementHours.dispatchEvent(new Event('input'));
      expect(document.activeElement).toBe(inputElementHours);

      inputElementHours.value = '3';
      inputElementHours.setSelectionRange(1, 1);
      inputElementHours.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      expect(inputElementHours.value).toBe('03');
      expect(document.activeElement).toBe(inputElementMinutes);
    });

    it('pads a minutes digit that cannot start a valid minute', () => {
      inputElementMinutes.focus();
      inputElementMinutes.value = '5';
      inputElementMinutes.setSelectionRange(1, 1);
      inputElementMinutes.dispatchEvent(new Event('input'));
      expect(inputElementMinutes.value).toBe('5');

      inputElementMinutes.value = '7';
      inputElementMinutes.setSelectionRange(1, 1);
      inputElementMinutes.dispatchEvent(new Event('input'));
      expect(inputElementMinutes.value).toBe('07');
      expect(timefieldInstance.minutes).toBe('07');
      expect(document.activeElement).toBe(inputElementMinutes);
    });

    it('moves to the minutes after pasting two digits into the hours', () => {
      inputElementHours.focus();
      paste(inputElementHours, '12');
      expect(inputElementHours.value).toBe('12');
      expect(document.activeElement).toBe(inputElementMinutes);
    });

    it('keeps the minutes when pasting only hours', () => {
      timefieldInstance.hours = '08';
      timefieldInstance.minutes = '34';
      fixture.detectChanges();
      paste(inputElementHours, '12');
      expect(inputElementHours.value).toBe('12');
      expect(inputElementMinutes.value).toBe('34');
      expect(timefieldInstance.time).toBe('12:34');
    });

    it('keeps the hours when pasting into the minutes', () => {
      timefieldInstance.hours = '08';
      fixture.detectChanges();
      paste(inputElementMinutes, '45');
      expect(inputElementHours.value).toBe('08');
      expect(inputElementMinutes.value).toBe('45');
      expect(timefieldInstance.time).toBe('08:45');
    });

    it('ignores pasted text without digits', () => {
      timefieldInstance.hours = '08';
      fixture.detectChanges();
      paste(inputElementHours, 'abc');
      expect(inputElementHours.value).toBe('08');
    });

    it('pads a pasted time with single digits', () => {
      paste(inputElementHours, '9:5');
      expect(timefieldInstance.time).toBe('09:05');
    });

    it('does not paste into a readonly timefield', () => {
      timefieldInstance.hours = '08';
      timefieldInstance.readonly.set(true);
      fixture.detectChanges();
      paste(inputElementHours, '12:30');
      expect(inputElementHours.value).toBe('08');
    });

    it('copies a partial time as displayed after select all', () => {
      timefieldInstance.hours = '12';
      fixture.detectChanges();
      inputElementHours.focus();
      press(inputElementHours, 'a', { metaKey: true, ctrlKey: true });
      const container = fixture.nativeElement.querySelector('.time-input') as HTMLElement;
      const clipboardData = new DataTransfer();
      container.dispatchEvent(
        new ClipboardEvent('copy', { clipboardData, bubbles: true, cancelable: true }),
      );
      expect(clipboardData.getData('text/plain')).toBe('12:');
    });

    it('copies nothing from an empty timefield', () => {
      inputElementHours.focus();
      press(inputElementHours, 'a', { metaKey: true, ctrlKey: true });
      const container = fixture.nativeElement.querySelector('.time-input') as HTMLElement;
      const clipboardData = new DataTransfer();
      const event = new ClipboardEvent('copy', { clipboardData, bubbles: true, cancelable: true });
      container.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
      expect(clipboardData.getData('text/plain')).toBe('');
    });

    it('applies the auto-advance rules to a digit typed after select all', () => {
      timefieldInstance.twelveHourFormat = true;
      timefieldInstance.hours = '10';
      timefieldInstance.minutes = '30';
      fixture.detectChanges();
      inputElementHours.focus();
      press(inputElementHours, 'a', { metaKey: true, ctrlKey: true });
      const container = fixture.nativeElement.querySelector('.time-input') as HTMLElement;

      press(container, '3');
      fixture.detectChanges();

      expect(inputElementHours.value).toBe('03');
      expect(inputElementMinutes.value).toBe('');
      expect(document.activeElement).toBe(inputElementMinutes);
    });

    it('does not hijack Shift+ArrowRight at the end of the hours', () => {
      timefieldInstance.hours = '12';
      fixture.detectChanges();
      inputElementHours.focus();
      inputElementHours.setSelectionRange(2, 2);
      expect(press(inputElementHours, 'ArrowRight', { shiftKey: true }).defaultPrevented).toBe(
        false,
      );
      expect(document.activeElement).toBe(inputElementHours);
    });

    it('selects and copies the time of a readonly timefield', () => {
      timefieldInstance.hours = '12';
      timefieldInstance.minutes = '34';
      timefieldInstance.readonly.set(true);
      fixture.detectChanges();
      inputElementHours.focus();
      press(inputElementHours, 'a', { metaKey: true, ctrlKey: true });
      const container = fixture.nativeElement.querySelector('.time-input') as HTMLElement;
      expect(document.activeElement).toBe(container);

      const clipboardData = new DataTransfer();
      container.dispatchEvent(
        new ClipboardEvent('copy', { clipboardData, bubbles: true, cancelable: true }),
      );
      expect(clipboardData.getData('text/plain')).toBe('12:34');

      press(container, 'Delete');
      expect(inputElementHours.value).toBe('12');
    });

    it('pads a digit that advances to the minutes even if the hours were already padded', () => {
      timefieldInstance.twelveHourFormat = true;
      timefieldInstance.hours = '02';
      fixture.detectChanges();
      inputElementHours.focus();
      inputElementHours.select();
      inputElementHours.value = '2';
      inputElementHours.setSelectionRange(1, 1);
      inputElementHours.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      expect(inputElementHours.value).toBe('02');
    });

    it('replaces the whole time when pasting digits after select all', () => {
      timefieldInstance.hours = '12';
      timefieldInstance.minutes = '34';
      fixture.detectChanges();
      inputElementHours.focus();
      press(inputElementHours, 'a', { metaKey: true, ctrlKey: true });
      const container = fixture.nativeElement.querySelector('.time-input') as HTMLElement;

      paste(container, '9');

      expect(inputElementHours.value).toBe('9');
      expect(inputElementMinutes.value).toBe('');
    });

    it('does not focus the container when clicking next to the inputs', () => {
      timefieldInstance.hours = '12';
      fixture.detectChanges();
      const separator = fixture.nativeElement.querySelector(
        '.nx-timefield-hours-separator',
      ) as HTMLElement;
      const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
      separator.dispatchEvent(event);

      expect(event.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(inputElementMinutes);
    });

    it('lets a mousedown on an input place the caret natively', () => {
      const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
      inputElementHours.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });

    it('pastes a time with a dot separator', () => {
      paste(inputElementHours, '9.30');
      expect(timefieldInstance.time).toBe('09:30');
    });

    it('moves the highlighted picker option when a time is pasted', () => {
      createTestComponent(ConfigurableTimefield);
      fixture.componentInstance.withTimepicker = true;
      fixture.detectChanges();
      getToggleButton().click();
      fixture.detectChanges();

      paste(inputElementHours, '15:30');

      expect(timefieldInstance['_keyManager']?.activeItem?.value()).toBe('15:30');
    });

    it('does not edit a readonly timefield with the keyboard', () => {
      timefieldInstance.hours = '12';
      timefieldInstance.minutes = '34';
      timefieldInstance.readonly.set(true);
      fixture.detectChanges();
      inputElementMinutes.focus();
      inputElementMinutes.setSelectionRange(0, 0);
      press(inputElementMinutes, 'Backspace');
      expect(inputElementHours.value).toBe('12');
    });

    it('moves from hours to minutes with ArrowRight at the end of the hours', () => {
      timefieldInstance.hours = '12';
      fixture.detectChanges();
      inputElementHours.focus();
      inputElementHours.setSelectionRange(1, 1);
      expect(press(inputElementHours, 'ArrowRight').defaultPrevented).toBe(false);
      expect(document.activeElement).toBe(inputElementHours);

      inputElementHours.setSelectionRange(2, 2);
      expect(press(inputElementHours, 'ArrowRight').defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(inputElementMinutes);
      expect(inputElementMinutes.selectionStart).toBe(0);
    });

    it('moves from minutes to hours with ArrowLeft at the start of the minutes', () => {
      timefieldInstance.hours = '12';
      timefieldInstance.minutes = '34';
      fixture.detectChanges();
      inputElementMinutes.focus();
      inputElementMinutes.setSelectionRange(1, 1);
      press(inputElementMinutes, 'ArrowLeft');
      expect(document.activeElement).toBe(inputElementMinutes);

      inputElementMinutes.setSelectionRange(0, 0);
      press(inputElementMinutes, 'ArrowLeft');
      expect(document.activeElement).toBe(inputElementHours);
      expect(inputElementHours.selectionStart).toBe(2);
    });

    it('focuses the hours and deletes their last digit on Backspace at the start of the minutes', () => {
      timefieldInstance.hours = '12';
      timefieldInstance.minutes = '34';
      fixture.detectChanges();
      inputElementMinutes.focus();
      inputElementMinutes.setSelectionRange(0, 0);

      press(inputElementMinutes, 'Backspace');

      expect(document.activeElement).toBe(inputElementHours);
      expect(inputElementHours.value).toBe('1');
      expect(inputElementMinutes.value).toBe('34');
      expect(timefieldInstance.hours).toBe('1');
    });

    it('selects the whole time on select all and clears it on Delete', () => {
      timefieldInstance.hours = '12';
      timefieldInstance.minutes = '34';
      fixture.detectChanges();
      inputElementHours.focus();

      expect(press(inputElementHours, 'a', { metaKey: true, ctrlKey: true }).defaultPrevented).toBe(
        true,
      );
      const container = fixture.nativeElement.querySelector('.time-input') as HTMLElement;
      expect(document.activeElement).toBe(container);

      press(container, 'Delete');
      expect(inputElementHours.value).toBe('');
      expect(inputElementMinutes.value).toBe('');
      expect(document.activeElement).toBe(inputElementHours);
    });

    it('copies the whole time after select all', () => {
      timefieldInstance.hours = '12';
      timefieldInstance.minutes = '34';
      fixture.detectChanges();
      inputElementHours.focus();
      press(inputElementHours, 'a', { metaKey: true, ctrlKey: true });
      const container = fixture.nativeElement.querySelector('.time-input') as HTMLElement;

      const clipboardData = new DataTransfer();
      container.dispatchEvent(
        new ClipboardEvent('copy', { clipboardData, bubbles: true, cancelable: true }),
      );
      expect(clipboardData.getData('text/plain')).toBe('12:34');
    });

    it('pastes a full time across both inputs', () => {
      paste(inputElementHours, '09:45');
      expect(document.activeElement).toBe(inputElementMinutes);
      expect(inputElementMinutes.selectionStart).toBe(2);
      expect(inputElementMinutes.selectionEnd).toBe(2);
      expect(inputElementHours.value).toBe('09');
      expect(inputElementMinutes.value).toBe('45');
      expect(timefieldInstance.time).toBe('09:45');
    });

    it('distributes pasted digits across both inputs', () => {
      paste(inputElementHours, '1730');
      expect(timefieldInstance.time).toBe('17:30');
    });
  });

  describe('a11y', () => {
    it('has no accessibility violations', async () => {
      createTestComponent(SimpleTimefield);
      await expect(fixture.nativeElement).toBeAccessible();
    });

    it('has no accessibility violations when overlay is opened', async () => {
      createTestComponent(ConfigurableTimefield);
      fixture.componentInstance.withTimepicker = true;
      fixture.detectChanges();
      const toggleButton = getToggleButton();
      toggleButton.click();
      fixture.detectChanges();

      await expect(fixture.nativeElement).toBeAccessible();
    });

    it('should overwrite the default aria labels', () => {
      createTestComponent(OverrideDefaultLabelsTimefield);
      expect(inputElementHours.getAttribute('aria-label')).toBe('stunden');
      expect(inputElementMinutes.getAttribute('aria-label')).toBe('minuten');
    });
  });
});

describe('NxTimefieldComponent projected content under Allianz One', () => {
  let fixture: ComponentFixture<ProjectedContentTimefield>;
  let timefieldElement: HTMLElement;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [NxTimefieldModule, FormsModule, ReactiveFormsModule, ProjectedContentTimefield],
      providers: [{ provide: ALLIANZ_ONE, useValue: { enabled: signal(true) } }],
    }).compileComponents();
  }));

  it('routes a projected nxLabelInfo icon next to the label under Allianz One', () => {
    fixture = TestBed.createComponent(ProjectedContentTimefield);
    fixture.detectChanges();
    timefieldElement = fixture.nativeElement.querySelector('nx-timefield');

    expect(
      timefieldElement.querySelector('.nx-formfield__label-holder nx-info-icon'),
    ).not.toBeNull();
  });
});

describe('NxTimefieldComponent appearance under Allianz One', () => {
  let fixture: ComponentFixture<ConfigurableTimefield>;
  let overlayContainer: OverlayContainer;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [NxTimefieldModule, ConfigurableTimefield],
      providers: [{ provide: ALLIANZ_ONE, useValue: { enabled: signal(true) } }],
    }).compileComponents();
    overlayContainer = TestBed.inject(OverlayContainer);
  }));

  it('applies the outline appearance without formfield default options', () => {
    fixture = TestBed.createComponent(ConfigurableTimefield);
    fixture.componentInstance.withTimepicker = true;
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('.nx-timefield__wrapper')?.classList).toContain('has-outline');
    expect(element.querySelector('nx-formfield')?.classList).toContain('has-outline');

    (element.querySelector('.nx-timepicker-toggle-button') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(
      overlayContainer.getContainerElement().querySelector('section[role="dialog"]')?.classList,
    ).toContain('has-outline');
  });
});

@Component({
  selector: 'test-simple-timefield',
  template: `<nx-timefield label="Time"></nx-timefield>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxTimefieldModule, FormsModule, ReactiveFormsModule],
})
class SimpleTimefield extends TimefieldTest {}

@Component({
  selector: 'test-inline-timefield',
  template: `<nx-timefield label="Time" [inline]="inline"></nx-timefield>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxTimefieldModule, FormsModule, ReactiveFormsModule],
})
class InlineTimefield extends TimefieldTest {
  inline = false;
}

@Component({
  selector: 'test-projected-content-timefield',
  template: `
    <nx-timefield [label]="label" [withTimepicker]="withTimepicker" [inline]="inline">
      <span nxFormfieldPrefix>content-prefix</span>
      <span nxFormfieldSuffix>content-suffix</span>
      <span nxFormfieldAppendix>content-appendix</span>
      <nx-info-icon nxLabelInfo>Field help</nx-info-icon>
    </nx-timefield>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxTimefieldModule, FormsModule, ReactiveFormsModule, NxInfoIconComponent],
})
class ProjectedContentTimefield extends TimefieldTest {
  inline = false;
}

@Component({
  selector: 'test-configurable-timefield',
  template: `
    <nx-timefield
      [label]="label"
      [twelveHourFormat]="twelveHourFormat"
      [withTimepicker]="withTimepicker"
      [negative]="negative"
      [disabled]="disabled"
      [readonly]="readonly"
      [required]="required"
    ></nx-timefield>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxTimefieldModule, FormsModule, ReactiveFormsModule],
})
class ConfigurableTimefield extends TimefieldTest {}

@Component({
  selector: 'test-reactive-timefield',
  template: `
    <form [formGroup]="testForm">
      <nx-timefield
        formControlName="today"
        [twelveHourFormat]="twelveHourFormat"
        [withTimepicker]="withTimepicker"
      >
        <nx-error> This is error </nx-error>
      </nx-timefield>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxTimefieldModule, FormsModule, ReactiveFormsModule, NxErrorComponent],
})
class ReactiveTimefield extends TimefieldTest {
  testForm!: FormGroup;

  constructor(private readonly fb: FormBuilder) {
    super();
    this.createForm();
  }

  createForm() {
    this.testForm = this.fb.group({
      today: ['', Validators.required],
    });
  }
}
@Component({
  selector: 'test-template-driven-timefield',
  template: `<nx-timefield
    [twelveHourFormat]="twelveHourFormat"
    [(ngModel)]="today"
  ></nx-timefield>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxTimefieldModule, FormsModule, ReactiveFormsModule],
})
class TemplateDrivenTimefield extends TimefieldTest {
  today = '00:00';
}

@Component({
  selector: 'test-template-driven-on-push-timefield',
  template: `<nx-timefield
    [twelveHourFormat]="twelveHourFormat"
    [(ngModel)]="today"
  ></nx-timefield>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NxTimefieldModule, FormsModule, ReactiveFormsModule],
})
class TemplateDrivenOnPushTimefield extends TimefieldTest {
  today = '00:00';
}

@Component({
  selector: 'test-override-default-labels-timefield',
  template: `<nx-timefield twelveHourFormat></nx-timefield>`,
  providers: [{ provide: NxTimefieldIntl, useClass: MyIntl }],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxTimefieldModule, FormsModule, ReactiveFormsModule],
})
class OverrideDefaultLabelsTimefield extends TimefieldTest {}

@Component({
  selector: 'test-default-options-provder-timefield',
  template: `<nx-timefield twelveHourFormat></nx-timefield>`,
  providers: [{ provide: TIMEFIELD_DEFAULT_OPTIONS, useValue: { withTimepicker: true } }],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxTimefieldModule],
})
class DefaultOptionsProvderTimefield extends TimefieldTest {}

@Component({
  selector: 'test-custom-validation-timefield',
  template: `
    <form [formGroup]="testForm">
      <nx-timefield
        formControlName="today"
        [twelveHourFormat]="twelveHourFormat"
        enableTimeValidation
      >
        <nx-error> This is error </nx-error>
      </nx-timefield>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxTimefieldModule, FormsModule, ReactiveFormsModule, NxErrorComponent],
})
class CustomValidationTimefield extends TimefieldTest {
  testForm!: FormGroup;

  constructor(private readonly fb: FormBuilder) {
    super();
    this.createForm();
  }

  createForm() {
    this.testForm = this.fb.group({
      today: [''],
    });
  }
}
@Component({
  selector: 'test-input-mode-timefield',
  template: `<nx-timefield label="Time" [inputMode]="inputMode"></nx-timefield>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxTimefieldModule, FormsModule, ReactiveFormsModule],
})
class InputModeTimefield extends TimefieldTest {
  inputMode: InputModeType = 'decimal';
}
