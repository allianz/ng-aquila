import { NxDatepickerComponent, NxDatepickerToggleComponent } from '@allianz/ng-aquila/datefield';
import { NxFormfieldComponent, NxFormfieldModule } from '@allianz/ng-aquila/formfield';
import { NxMomentDateModule } from '@allianz/ng-aquila/moment-date-adapter';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  Signal,
  ViewChild,
  viewChild,
} from '@angular/core';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import {
  FormControl,
  FormGroup,
  FormsModule,
  NgModel,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import moment, { Moment } from 'moment';

import { NxDatefieldModule } from '../datefield.module';
import { NxDatemaskComponent } from './datemask.component';

describe('DatemaskComponent', () => {
  let component: DateRangeTestBase;
  let fixture: ComponentFixture<DateRangeTestBase>;

  let nativeInputs: HTMLInputElement[];

  describe('basic', () => {
    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [NxDatemaskComponent],
      }).compileComponents();

      fixture = TestBed.createComponent(DatemaskTestBasic);
      component = fixture.componentInstance;
      fixture.detectChanges();
    });

    it('should create', () => {
      expect(component).toBeTruthy();
    });

    it('should have a default format of DD.MM.YYYY', () => {
      expect(component.datemaskComponent().format()).toBe(`DD.MM.YYYY`);

      const untypedComponent: any = component.datemaskComponent();
      expect(untypedComponent._inputs().length).toBe(3);
      expect(untypedComponent._dayInput().elementRef.nativeElement).toBe(
        untypedComponent._inputs()[0].elementRef.nativeElement,
      );
      expect(untypedComponent._monthInput().elementRef.nativeElement).toBe(
        untypedComponent._inputs()[1].elementRef.nativeElement,
      );
      expect(untypedComponent._yearInput().elementRef.nativeElement).toBe(
        untypedComponent._inputs()[2].elementRef.nativeElement,
      );

      expect(component.datemaskComponent().separator()).toBe('.');
    });

    it('should not point the formfield label at the non-labelable datemask', () => {
      expect(fixture.nativeElement.querySelector('.nx-formfield__label').hasAttribute('for')).toBe(
        false,
      );
    });

    // `<label for>` cannot reach the segments, since the id sits on the nx-datemask host.
    it('should focus the leading segment when the formfield label is clicked', () => {
      const untypedComponent: any = component.datemaskComponent();

      fixture.nativeElement.querySelector('.nx-formfield__label').click();

      expect(document.activeElement).toBe(untypedComponent._dayInput().elementRef.nativeElement);
    });
  });

  describe(`formats`, () => {
    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [DatemaskTestFormat],
      }).compileComponents();

      fixture = TestBed.createComponent(DatemaskTestFormat);
      component = fixture.componentInstance;
      fixture.detectChanges();
    });

    it('should adapt to format setting', () => {
      expect(component.datemaskComponent().format()).toBe(`YYYY-MM-DD`);

      const untypedComponent: any = component.datemaskComponent();
      expect(untypedComponent._inputs().length).toBe(3);

      expect(untypedComponent._yearInput().elementRef.nativeElement).toBe(
        untypedComponent._inputs()[0].elementRef.nativeElement,
      );
      expect(untypedComponent._monthInput().elementRef.nativeElement).toBe(
        untypedComponent._inputs()[1].elementRef.nativeElement,
      );
      expect(untypedComponent._dayInput().elementRef.nativeElement).toBe(
        untypedComponent._inputs()[2].elementRef.nativeElement,
      );

      expect(component.datemaskComponent().separator()).toBe('-');
    });

    it('should adapt to format setting during runtime', () => {
      expect(component.datemaskComponent().format()).toBe(`YYYY-MM-DD`);
      expect(component.datemaskComponent().separator()).toBe('-');

      const formatComponent = component as DatemaskTestFormat;
      formatComponent.format = 'DD.MM.YYYY';

      fixture.detectChanges();

      expect(component.datemaskComponent().format()).toBe(`DD.MM.YYYY`);
      const untypedComponent: any = component.datemaskComponent();
      expect(untypedComponent._inputs().length).toBe(3);
      expect(untypedComponent._dayInput().elementRef.nativeElement).toBe(
        untypedComponent._inputs()[0].elementRef.nativeElement,
      );
      expect(untypedComponent._monthInput().elementRef.nativeElement).toBe(
        untypedComponent._inputs()[1].elementRef.nativeElement,
      );
      expect(untypedComponent._yearInput().elementRef.nativeElement).toBe(
        untypedComponent._inputs()[2].elementRef.nativeElement,
      );

      expect(component.datemaskComponent().separator()).toBe('.');
    });

    // The leading segment follows the format, so here the label focuses the year, not the day.
    it('should focus the leading segment of the format when the formfield label is clicked', () => {
      const untypedComponent: any = component.datemaskComponent();

      fixture.nativeElement.querySelector('.nx-formfield__label').click();

      expect(document.activeElement).toBe(untypedComponent._yearInput().elementRef.nativeElement);
    });

    it('should throw error on invalid date formats', () => {
      const formatComponent = component as DatemaskTestFormat;
      expect(() => {
        formatComponent.format = 'none';
        fixture.detectChanges();
      }).toThrowError(
        'Provided date format "none" not an accepted format. Make sure to provide a complete Date formate with numeric values only and 4 digit years. ',
      );
    });
  });

  describe(`forms`, () => {
    let datemaskFormComponent: DatemaskTestForm;

    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [DatemaskTestForm],
      }).compileComponents();

      fixture = TestBed.createComponent(DatemaskTestForm);
      component = fixture.componentInstance;
      datemaskFormComponent = component as DatemaskTestForm;
      fixture.detectChanges();

      nativeInputs = fixture.nativeElement.querySelectorAll('input');
    });

    it(`should reflect value updates in the form object`, () => {
      expect(datemaskFormComponent.datemaskForm.controls.date.value).toBeNull();

      const dayInput = nativeInputs[0];
      dayInput.value = '30';
      dayInput.dispatchEvent(new Event('input'));

      const monthInput = nativeInputs[1];
      monthInput.value = '05';
      monthInput.dispatchEvent(new Event('input'));

      const yearInput = nativeInputs[2];
      yearInput.value = '1999';
      yearInput.dispatchEvent(new Event('input'));

      fixture.detectChanges();

      expect(datemaskFormComponent.datemaskForm.controls.date.value).not.toBeNull();

      const momentValue = datemaskFormComponent.datemaskForm.controls.date
        .value as unknown as Moment;
      expect(momentValue.isValid).toBeTruthy();
      expect(momentValue.year()).toBe(1999);
      expect(momentValue.month()).toBe(4); // Months are 0-indexed in Moment.js
      expect(momentValue.date()).toBe(30);
    });

    it(`should validate against min and max dates`, () => {
      expect(datemaskFormComponent.datemaskForm.controls.date.value).toBeNull();

      const dayInput = nativeInputs[0];
      dayInput.value = '30';
      dayInput.dispatchEvent(new Event('input'));

      const monthInput = nativeInputs[1];
      monthInput.value = '05';
      monthInput.dispatchEvent(new Event('input'));

      const yearInput = nativeInputs[2];
      yearInput.value = '1999';
      yearInput.dispatchEvent(new Event('input'));

      fixture.detectChanges();

      //   'Sun May 30 1999 00:00:00 GMT+0000'
      expect(datemaskFormComponent.datemaskForm.controls.date.errors).not.toBeNull();
      expect(datemaskFormComponent.datemaskForm.controls.date.errors!.nxDatefieldMin).toBeDefined();

      yearInput.value = '2030';
      yearInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      expect(datemaskFormComponent.datemaskForm.controls.date.errors).not.toBeNull();
      expect(datemaskFormComponent.datemaskForm.controls.date.errors?.nxDatefieldMax).toBeDefined();

      dayInput.value = '16';
      dayInput.dispatchEvent(new Event('input'));
      monthInput.value = '06';
      monthInput.dispatchEvent(new Event('input'));
      yearInput.value = '2022';
      yearInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      expect(datemaskFormComponent.datemaskForm.controls.date.errors).not.toBeNull();
      expect(
        datemaskFormComponent.datemaskForm.controls.date.errors?.nxDatefieldFilter,
      ).toBeDefined();
    });

    it('should stay pristine on init', () => {
      expect(datemaskFormComponent.datemaskForm.controls.date.pristine).toBe(true);
    });

    it('should stay pristine when the value is set programmatically', async () => {
      datemaskFormComponent.datemaskForm.controls.date.setValue(moment([2022, 5, 15]));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(datemaskFormComponent.datemaskForm.controls.date.pristine).toBe(true);
    });

    it('should become dirty on user input', () => {
      const dayInput = nativeInputs[0];
      dayInput.value = '30';
      dayInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      expect(datemaskFormComponent.datemaskForm.controls.date.dirty).toBe(true);
    });

    it('should reset input values on empty or invalid model values', async () => {
      const testDate = moment('2025-12-15', moment.ISO_8601);
      const testDateExpectedInputs = ['15', '12', '2025'];
      const emptyExpectedInputs = ['', '', ''];
      async function setValueAndAssert(value: any, expectedInputs: string[]) {
        datemaskFormComponent.datemaskForm.controls.date.setValue(value);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(nativeInputs[0].value).toBe(expectedInputs[0]);
        expect(nativeInputs[1].value).toBe(expectedInputs[1]);
        expect(nativeInputs[2].value).toBe(expectedInputs[2]);
      }

      await setValueAndAssert(testDate, testDateExpectedInputs);
      await setValueAndAssert(null, emptyExpectedInputs);
      await setValueAndAssert(testDate, testDateExpectedInputs);
      await setValueAndAssert(undefined, emptyExpectedInputs);
      await setValueAndAssert(testDate, testDateExpectedInputs);
      await setValueAndAssert('invalid-date-string', emptyExpectedInputs);
      await setValueAndAssert(testDate, testDateExpectedInputs);
      await setValueAndAssert(false, emptyExpectedInputs);
    });

    it('should stay pristine when deleting on the container while empty', () => {
      const container = fixture.nativeElement.querySelector('.datemask-container');
      container.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace' }));
      fixture.detectChanges();

      expect(datemaskFormComponent.datemaskForm.controls.date.pristine).toBe(true);
    });

    it('should clear the value and become dirty when deleting on the container', async () => {
      nativeInputs[0].value = '15';
      nativeInputs[0].dispatchEvent(new Event('input'));
      nativeInputs[1].value = '06';
      nativeInputs[1].dispatchEvent(new Event('input'));
      nativeInputs[2].value = '2022';
      nativeInputs[2].dispatchEvent(new Event('input'));
      fixture.detectChanges();
      expect(datemaskFormComponent.datemaskForm.controls.date.value).not.toBeNull();

      const container = fixture.nativeElement.querySelector('.datemask-container');
      container.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace' }));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(datemaskFormComponent.datemaskForm.controls.date.value).toBeNull();
      expect(datemaskFormComponent.datemaskForm.controls.date.dirty).toBe(true);
      expect(nativeInputs[0].value).toBe('');
      expect(nativeInputs[1].value).toBe('');
      expect(nativeInputs[2].value).toBe('');
    });
  });

  describe('inside a form', () => {
    it('should not log an NG01354 warning for the internal day/month/year inputs', async () => {
      await TestBed.configureTestingModule({
        imports: [DatemaskTestForm],
      }).compileComponents();

      fixture = TestBed.createComponent(DatemaskTestForm);
      const warnSpy = vi.spyOn(console, 'warn');

      fixture.detectChanges();

      expect(warnSpy).not.toHaveBeenCalledWith(expect.stringContaining('NG01354'));
    });
  });

  describe(`separator greying`, () => {
    let separators: HTMLElement[];

    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [DatemaskIncompleteTestForm],
      }).compileComponents();

      fixture = TestBed.createComponent(DatemaskIncompleteTestForm);
      component = fixture.componentInstance;
      fixture.detectChanges();
      await fixture.whenStable();

      nativeInputs = fixture.nativeElement.querySelectorAll('input');
      separators = Array.from(fixture.nativeElement.querySelectorAll('.datemask-container > div'));
    });

    it('greys both separators while the mask is empty', () => {
      expect(separators[0]).toHaveClass('separator-as-placeholder');
      expect(separators[1]).toHaveClass('separator-as-placeholder');
    });

    it('keeps the separator black while the following input is focused', () => {
      nativeInputs[1].focus();
      nativeInputs[0].value = '15';
      nativeInputs[0].dispatchEvent(new Event('input'));
      fixture.detectChanges();

      expect(separators[0]).not.toHaveClass('separator-as-placeholder');
    });

    it('greys the separator when the following input is empty and unfocused', () => {
      nativeInputs[0].focus();
      nativeInputs[0].value = '15';
      nativeInputs[0].dispatchEvent(new Event('input'));
      fixture.detectChanges();

      nativeInputs[2].focus();
      fixture.detectChanges();

      expect(nativeInputs[1].value).toBe('');
      expect(separators[0]).toHaveClass('separator-as-placeholder');
    });
  });

  describe(`keyboard`, () => {
    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [DatemaskTestBasic],
      }).compileComponents();

      fixture = TestBed.createComponent(DatemaskTestBasic);
      component = fixture.componentInstance;
      fixture.detectChanges();

      nativeInputs = fixture.nativeElement.querySelectorAll('input');
    });

    it('should navigate with arrow keys', () => {
      nativeInputs[0].focus();

      nativeInputs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
      expect(document.activeElement).toBe(nativeInputs[1]);

      nativeInputs[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
      expect(document.activeElement).toBe(nativeInputs[2]);

      nativeInputs[2].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
      expect(document.activeElement).toBe(nativeInputs[1]);

      nativeInputs[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
      expect(document.activeElement).toBe(nativeInputs[0]);
    });

    it('should navigate after input completed', () => {
      nativeInputs[0].focus();

      const dayInput = nativeInputs[0];
      dayInput.value = '30';
      dayInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      expect(document.activeElement).toBe(nativeInputs[1]);

      const monthInput = nativeInputs[1];
      monthInput.value = '05';
      monthInput.dispatchEvent(new Event('input'));
      expect(document.activeElement).toBe(nativeInputs[2]);
    });

    it('should focus previous input after deletion', () => {
      const dayInput = nativeInputs[0];
      dayInput.value = '30';
      dayInput.dispatchEvent(new Event('input'));

      const monthInput = nativeInputs[1];
      monthInput.value = '05';
      monthInput.dispatchEvent(new Event('input'));

      const yearInput = nativeInputs[2];
      yearInput.value = '1999';
      yearInput.dispatchEvent(new Event('input'));

      fixture.detectChanges();

      yearInput.focus();

      // Clear the year input and verify focus moves to month input
      yearInput.value = '';
      yearInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace' }));
      yearInput.dispatchEvent(new Event('input'));
      expect(document.activeElement).toBe(nativeInputs[1]);

      // Clear the month input and verify focus moves to day input
      monthInput.value = '';
      monthInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace' }));
      monthInput.dispatchEvent(new Event('input'));
      expect(document.activeElement).toBe(nativeInputs[0]);

      // Clear the day input - focus should remain on day input (first field)
      dayInput.value = '';
      dayInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace' }));
      dayInput.dispatchEvent(new Event('input'));
      expect(document.activeElement).toBe(nativeInputs[0]);
    });
  });

  describe('blur formatting', () => {
    let test: DatemaskIncompleteTestForm;

    function typeInto(index: number, value: string) {
      nativeInputs[index].value = value;
      nativeInputs[index].dispatchEvent(new Event('input'));
    }

    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [DatemaskIncompleteTestForm],
      }).compileComponents();

      fixture = TestBed.createComponent(DatemaskIncompleteTestForm);
      component = fixture.componentInstance;
      test = component as DatemaskIncompleteTestForm;
      fixture.detectChanges();
      nativeInputs = fixture.nativeElement.querySelectorAll('input');
    });

    it('should pad a single digit day on blur and notify the control', async () => {
      typeInto(0, '3');
      typeInto(1, '05');
      typeInto(2, '2021');
      fixture.detectChanges();
      test.datemaskForm.controls.date.markAsPristine();

      nativeInputs[0].dispatchEvent(new Event('blur'));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(nativeInputs[0].value).toBe('03');
      expect(test.datemaskForm.controls.date.dirty).toBe(true);
      const value = test.datemaskForm.controls.date.value as Moment;
      expect(moment(value).format('YYYY-MM-DD')).toBe('2021-05-03');
    });

    // a single digit month always advances the focus, so the blur that pads it is the
    // real one triggered by that focus move, not a dispatched event
    it('should pad a single digit month on blur and notify the control', async () => {
      typeInto(0, '03');
      typeInto(1, '5');
      typeInto(2, '2021');
      fixture.detectChanges();
      await fixture.whenStable();

      expect(nativeInputs[1].value).toBe('05');
      expect(test.datemaskForm.controls.date.dirty).toBe(true);
      // an unpadded '03.5.2021' does not parse, so a valid control value can only come
      // from the padded date being pushed through handleChange()
      const value = test.datemaskForm.controls.date.value as Moment;
      expect(moment(value).format('YYYY-MM-DD')).toBe('2021-05-03');
    });

    it('should not expand the year when the date does not parse', async () => {
      typeInto(0, '31');
      typeInto(1, '02');
      typeInto(2, '21');
      fixture.detectChanges();
      test.datemaskForm.controls.date.markAsPristine();

      nativeInputs[2].dispatchEvent(new Event('blur'));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(nativeInputs[2].value).toBe('21');
      expect(test.datemaskForm.controls.date.pristine).toBe(true);
    });
  });

  describe('containerKeydown', () => {
    let test: DatemaskIncompleteTestForm;
    let container: HTMLElement;

    function typeInto(index: number, value: string) {
      nativeInputs[index].value = value;
      nativeInputs[index].dispatchEvent(new Event('input'));
    }

    function fillMask() {
      typeInto(0, '15');
      typeInto(1, '06');
      typeInto(2, '2022');
      fixture.detectChanges();
    }

    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [DatemaskIncompleteTestForm],
      }).compileComponents();

      fixture = TestBed.createComponent(DatemaskIncompleteTestForm);
      component = fixture.componentInstance;
      test = component as DatemaskIncompleteTestForm;
      fixture.detectChanges();
      nativeInputs = fixture.nativeElement.querySelectorAll('input');
      container = fixture.nativeElement.querySelector('.datemask-container');
    });

    it('should ignore keydown events bubbling up from the inputs', async () => {
      fillMask();
      nativeInputs[2].focus();

      nativeInputs[2].dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true }),
      );
      fixture.detectChanges();
      await fixture.whenStable();

      expect(nativeInputs[0].value).toBe('15');
      expect(nativeInputs[1].value).toBe('06');
      expect(nativeInputs[2].value).toBe('2022');
      expect(test.datemaskForm.controls.date.value).not.toBeNull();
    });

    it('should clear the mask and focus the first input on Delete', async () => {
      fillMask();

      container.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete' }));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(nativeInputs[0].value).toBe('');
      expect(nativeInputs[1].value).toBe('');
      expect(nativeInputs[2].value).toBe('');
      expect(test.datemaskForm.controls.date.value).toBeNull();
      expect(test.datemaskForm.controls.date.dirty).toBe(true);
      expect(document.activeElement).toBe(nativeInputs[0]);
    });

    it('should replace the mask with a typed digit and notify the control', async () => {
      fillMask();

      container.dispatchEvent(new KeyboardEvent('keydown', { key: '7' }));
      fixture.detectChanges();
      await fixture.whenStable();

      // the focus advances off the day input, whose blur pads the single digit
      expect(nativeInputs[0].value).toBe('07');
      expect(nativeInputs[1].value).toBe('');
      expect(nativeInputs[2].value).toBe('');
      expect(test.datemaskForm.controls.date.value).toBeNull();
      expect(test.datemaskForm.controls.date.dirty).toBe(true);
    });
  });

  describe('parsing and incomplete dates', () => {
    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [DatemaskIncompleteTestForm],
      }).compileComponents();

      fixture = TestBed.createComponent(DatemaskIncompleteTestForm);
      component = fixture.componentInstance;
      fixture.detectChanges();
      nativeInputs = fixture.nativeElement.querySelectorAll('input');
    });

    it('should not show error for completely empty date mask', () => {
      const test = fixture.componentRef.instance as DatemaskIncompleteTestForm;
      expect(test.datemaskForm.controls.date.errors).toBeNull();
    });

    it('should return error on partially filled mask', () => {
      const test = fixture.componentRef.instance as DatemaskIncompleteTestForm;
      expect(test.datemaskForm.controls.date.errors).toBeNull();

      const dayInput = nativeInputs[0];
      dayInput.value = '30';
      dayInput.dispatchEvent(new Event('input'));

      fixture.detectChanges();

      expect(test.datemaskForm.controls.date.errors).not.toBeNull();
      expect(test.datemaskForm.controls.date.errors!.nxDatefieldParse).not.toBeNull();
      let parseError = test.datemaskForm.controls.date.errors!.nxDatefieldParse;

      expect(parseError.text).toBe('30..');
      expect(parseError.format).toBe('DD.MM.YYYY');
      expect(parseError.dayMissing).toBeUndefined();
      expect(parseError.monthMissing).toBeTruthy();
      expect(parseError.yearMissing).toBeTruthy();

      const yearInput = nativeInputs[2];
      yearInput.value = '2020';
      yearInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      expect(test.datemaskForm.controls.date.errors).not.toBeNull();
      expect(test.datemaskForm.controls.date.errors!.nxDatefieldParse).not.toBeNull();
      parseError = test.datemaskForm.controls.date.errors!.nxDatefieldParse;

      expect(parseError.text).toBe('30..2020');
      expect(parseError.format).toBe('DD.MM.YYYY');
      expect(parseError.dayMissing).toBeUndefined();
      expect(parseError.monthMissing).toBeTruthy();
      expect(parseError.yearMissing).toBeUndefined();
    });

    it('should remove error after clearing all inputs', () => {
      const test = fixture.componentRef.instance as DatemaskIncompleteTestForm;
      expect(test.datemaskForm.controls.date.errors).toBeNull();

      const dayInput = nativeInputs[0];
      dayInput.value = '30';
      dayInput.dispatchEvent(new Event('input'));

      const yearInput = nativeInputs[2];
      yearInput.value = '2020';
      yearInput.dispatchEvent(new Event('input'));

      fixture.detectChanges();
      let parseError = test.datemaskForm.controls.date.errors!.nxDatefieldParse;

      expect(test.datemaskForm.controls.date.errors).not.toBeNull();
      expect(test.datemaskForm.controls.date.errors!.nxDatefieldParse).not.toBeNull();
      parseError = test.datemaskForm.controls.date.errors!.nxDatefieldParse;

      expect(parseError.text).toBe('30..2020');
      expect(parseError.format).toBe('DD.MM.YYYY');
      expect(parseError.dayMissing).toBeUndefined();
      expect(parseError.monthMissing).toBeTruthy();
      expect(parseError.yearMissing).toBeUndefined();

      dayInput.value = '';
      dayInput.dispatchEvent(new Event('input'));

      yearInput.value = '';
      yearInput.dispatchEvent(new Event('input'));

      fixture.detectChanges();
      expect(test.datemaskForm.controls.date.errors).toBeNull();
    });
  });

  describe('DatemaskWithDatePicker', () => {
    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [DatemaskWithDatePicker],
      }).compileComponents();

      fixture = TestBed.createComponent(DatemaskWithDatePicker);
      component = fixture.componentInstance;
      fixture.detectChanges();
      nativeInputs = fixture.nativeElement.querySelectorAll('input');
    });

    it('should disable all input fields and datepicker toggle when disabled is true', fakeAsync(() => {
      const test = fixture.componentRef.instance as DatemaskWithDatePicker;

      test.disabled = true;
      fixture.detectChanges();
      tick();

      const updatedInputs = fixture.nativeElement.querySelectorAll('input');
      updatedInputs.forEach((input: HTMLInputElement) => {
        expect(input.disabled).toBe(true);
      });
      expect(test.datepickerComponent.disabled()).toBe(true);
      expect(test.datepickerToggleComponent.disabled()).toBe(true);

      const toggle = fixture.nativeElement.querySelector('.nx-datepicker-toggle');
      expect(toggle, 'nx-datepicker-toggle').not.toBeNull();
      expect(toggle.classList.contains('nx-datepicker-toggle--disabled')).toBe(true);
    }));

    it('should update the model and mark it dirty when a date is picked', async () => {
      const test = fixture.componentRef.instance as DatemaskWithDatePicker;
      test.ngModelDirective().control.markAsPristine();

      test.datepickerComponent.select(moment([2021, 2, 10]));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(test.datemaskComponent().value).not.toBeNull();
      expect(test.ngModelDirective().value).not.toBeNull();
      expect(test.ngModelDirective().dirty).toBe(true);
    });
  });

  describe('readonly state', () => {
    let test: DatemaskIncompleteTestForm;
    let container: HTMLElement;

    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [DatemaskIncompleteTestForm],
      }).compileComponents();

      fixture = TestBed.createComponent(DatemaskIncompleteTestForm);
      component = fixture.componentInstance;
      test = component as DatemaskIncompleteTestForm;
      fixture.detectChanges();
      nativeInputs = fixture.nativeElement.querySelectorAll('input');
      container = fixture.nativeElement.querySelector('.datemask-container');
      test.datemaskForm.controls.date.setValue(moment([2022, 5, 15]));
      test.datemaskComponent().readonly = true;
      fixture.detectChanges();
      await fixture.whenStable();
    });

    function pasteIntoFirstInput(text: string) {
      const clipboardData = new DataTransfer();
      clipboardData.setData('text', text);
      nativeInputs[0].dispatchEvent(new ClipboardEvent('paste', { clipboardData }));
    }

    function expectUnchanged() {
      expect(Array.from(nativeInputs).map((input) => input.value)).toEqual(['15', '06', '2022']);
      expect(test.datemaskForm.controls.date.value?.toString()).toBe(
        moment([2022, 5, 15]).toString(),
      );
      expect(test.datemaskForm.controls.date.dirty).toBe(false);
    }

    for (const key of ['Delete', 'Backspace', '7']) {
      it(`should not change the value on ${key} after select-all`, async () => {
        container.dispatchEvent(new KeyboardEvent('keydown', { key }));
        fixture.detectChanges();
        await fixture.whenStable();

        expectUnchanged();
      });
    }

    it('should not change the value on paste', async () => {
      pasteIntoFirstInput('01012000');
      fixture.detectChanges();
      await fixture.whenStable();

      expectUnchanged();
    });

    it('should not fill an empty datemask on paste', async () => {
      test.datemaskForm.controls.date.setValue(null);
      fixture.detectChanges();
      await fixture.whenStable();

      pasteIntoFirstInput('01012000');
      fixture.detectChanges();
      await fixture.whenStable();

      expect(Array.from(nativeInputs).map((input) => input.value)).toEqual(['', '', '']);
      expect(test.datemaskForm.controls.date.value).toBeNull();
    });
  });

  describe('disabled state', () => {
    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [DatemaskDisabledTest],
      }).compileComponents();

      fixture = TestBed.createComponent(DatemaskDisabledTest);
      component = fixture.componentInstance;
      fixture.detectChanges();
    });

    it('should dim the separators standing in for placeholders when disabled', async () => {
      const separatorColor = () =>
        getComputedStyle(fixture.nativeElement.querySelector('.separator-as-placeholder')).color;
      const placeholderColor = separatorColor();

      (component as DatemaskDisabledTest).disabled = true;
      fixture.detectChanges();
      await fixture.whenStable();

      const formfield = fixture.nativeElement.querySelector('.nx-formfield');
      expect(formfield.classList.contains('is-disabled')).toBe(true);

      expect(separatorColor()).toBe(getComputedStyle(formfield).color);
      expect(separatorColor()).not.toBe(placeholderColor);
    });

    it('should not be focusable or accept typed digits when disabled', async () => {
      (component as DatemaskDisabledTest).disabled = true;
      fixture.detectChanges();
      await fixture.whenStable();

      const container: HTMLElement = fixture.nativeElement.querySelector('.datemask-container');
      expect(container.hasAttribute('tabindex')).toBe(false);

      container.dispatchEvent(new KeyboardEvent('keydown', { key: '5', bubbles: true }));
      fixture.detectChanges();

      const inputs: HTMLInputElement[] = Array.from(
        fixture.nativeElement.querySelectorAll('input'),
      );
      expect(inputs.map((input) => input.value)).toEqual(['', '', '']);
      expect((component as DatemaskDisabledTest).datemaskModel).toBeNull();
    });
  });
});

@Directive({ standalone: true })
abstract class DateRangeTestBase {
  abstract readonly datemaskComponent: Signal<NxDatemaskComponent<Moment>>;

  @ViewChild(NxDatepickerComponent)
  datepickerComponent!: NxDatepickerComponent<any>;
  @ViewChild(NxDatepickerToggleComponent)
  datepickerToggleComponent!: NxDatepickerToggleComponent<any>;
}

@Component({
  selector: 'test-datemask-test-basic',
  template: `
    <nx-formfield>
      <nx-datemask [(ngModel)]="datemaskModel"></nx-datemask>
    </nx-formfield>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    NxFormfieldComponent,
    NxMomentDateModule,
    FormsModule,
    ReactiveFormsModule,
    NxDatemaskComponent,
  ],
})
export class DatemaskTestBasic extends DateRangeTestBase {
  datemaskComponent = viewChild.required(NxDatemaskComponent<Moment>);
  datemaskModel = moment([2022, 5, 20]);
}
@Component({
  selector: 'test-datemask-test-form',
  template: `
    <form [formGroup]="datemaskForm">
      <nx-formfield>
        <nx-datemask
          formControlName="date"
          [min]="minDate"
          [max]="maxDate"
          [dateFilter]="dateFilter"
        ></nx-datemask>
      </nx-formfield>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    NxFormfieldComponent,
    NxMomentDateModule,
    FormsModule,
    ReactiveFormsModule,
    NxDatemaskComponent,
  ],
})
export class DatemaskTestForm extends DateRangeTestBase {
  datemaskComponent = viewChild.required(NxDatemaskComponent<Moment>);
  datemaskModel = moment([2022, 5, 20]);
  minDate = moment([2022, 5, 5]);
  maxDate = moment([2022, 5, 25]);
  dateFilter(date: moment.Moment | null): boolean {
    if (date === null) {
      return false;
    }

    // exclude weekends
    if (date.date() % 2) {
      return true;
    }

    return false;
  }

  datemaskForm = new FormGroup({
    date: new FormControl<moment.Moment | string | null>(null, Validators.required),
  });
}
@Component({
  selector: 'test-datemask-incomplete-test-form',
  template: `
    <form [formGroup]="datemaskForm">
      <nx-formfield>
        <nx-datemask formControlName="date"></nx-datemask>
      </nx-formfield>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    NxFormfieldComponent,
    NxMomentDateModule,
    FormsModule,
    ReactiveFormsModule,
    NxDatemaskComponent,
  ],
})
export class DatemaskIncompleteTestForm extends DateRangeTestBase {
  datemaskComponent = viewChild.required(NxDatemaskComponent<Moment>);

  datemaskForm = new FormGroup({
    date: new FormControl<moment.Moment | string | null>(null),
  });
}
@Component({
  selector: 'test-datemask-test-format',
  template: `
    <nx-formfield>
      <nx-datemask [(ngModel)]="datemaskModel" [format]="format"></nx-datemask>
    </nx-formfield>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    NxFormfieldComponent,
    NxMomentDateModule,
    FormsModule,
    ReactiveFormsModule,
    NxDatemaskComponent,
  ],
})
export class DatemaskTestFormat extends DateRangeTestBase {
  datemaskComponent = viewChild.required(NxDatemaskComponent<Moment>);
  datemaskModel = moment([2022, 5, 20]);
  format = 'YYYY-MM-DD';
}

@Component({
  selector: 'test-datemask-disabled',
  template: `
    <nx-formfield>
      <nx-datemask [(ngModel)]="datemaskModel" [disabled]="disabled"></nx-datemask>
    </nx-formfield>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxFormfieldComponent, NxMomentDateModule, FormsModule, NxDatemaskComponent],
})
export class DatemaskDisabledTest extends DateRangeTestBase {
  datemaskComponent = viewChild.required(NxDatemaskComponent<Moment>);
  datemaskModel: Moment | null = null;
  disabled = false;
}

@Component({
  selector: 'test-datemask-with-date-picker',
  template: `
    <nx-formfield>
      <nx-datemask
        [(ngModel)]="datemaskModel"
        [datepicker]="myDatepicker"
        [format]="format"
        [disabled]="disabled"
      ></nx-datemask>
      <nx-datepicker-toggle [for]="myDatepicker" nxFormfieldSuffix></nx-datepicker-toggle>
      <nx-datepicker #myDatepicker></nx-datepicker>
    </nx-formfield>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    NxFormfieldComponent,
    NxMomentDateModule,
    FormsModule,
    ReactiveFormsModule,
    NxDatemaskComponent,
    NxDatepickerToggleComponent,
    NxDatepickerComponent,
    NxFormfieldModule,
    NxDatefieldModule,
  ],
})
export class DatemaskWithDatePicker extends DateRangeTestBase {
  datemaskComponent = viewChild.required(NxDatemaskComponent<Moment>);
  ngModelDirective = viewChild.required(NgModel);
  datemaskModel = moment([2022, 5, 20]);
  format = 'YYYY-MM-DD';
  disabled = false;
}
