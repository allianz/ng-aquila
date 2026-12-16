import { NxExpertModule } from '@allianz/ng-aquila/config';
import {
  NxFormfieldComponent,
  NxFormfieldErrorDirective,
  NxFormfieldHintDirective,
  NxFormfieldSuffixDirective,
} from '@allianz/ng-aquila/formfield';
import { NxInputModule } from '@allianz/ng-aquila/input';
import { NxMomentDateModule } from '@allianz/ng-aquila/moment-date-adapter';
import {
  ChangeDetectionStrategy,
  Component,
  contentChildren,
  Directive,
  Signal,
  viewChild,
} from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import moment, { Moment } from 'moment';

import { NxDatepickerComponent } from '../datepicker/datepicker.component';
import { NxDatepickerToggleComponent } from '../datepicker/datepicker-toggle';
import { DateRange, NxDateRangeComponent } from './date-range.component';

describe('DateRangeComponent', () => {
  let fixture: ComponentFixture<DateRangeTestBase>;

  let nativeInputs: HTMLInputElement[];

  describe('basic', () => {
    let component: BasicDateRangeField;

    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [BasicDateRangeField],
      }).compileComponents();

      fixture = TestBed.createComponent(BasicDateRangeField);
      component = fixture.componentInstance as BasicDateRangeField;

      nativeInputs = fixture.nativeElement.querySelectorAll('input');

      fixture.detectChanges();
    });

    it('should create', () => {
      expect(component).toBeTruthy();
    });

    it('should reflect model in view', async () => {
      fixture.detectChanges();
      await fixture.whenStable();

      const startDateInput = nativeInputs[0];
      const endDateInput = nativeInputs[1];
      expect(startDateInput.value).toBe('03/05/2020');
      expect(endDateInput.value).toBe('03/05/2021');
    });

    it('should reflect user input in the model', async () => {
      fixture.detectChanges();
      await fixture.whenStable();

      const startDateInput = nativeInputs[0];

      startDateInput.value = '11/11/2011';
      startDateInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(component.dateRangeModel.start.format('MM/DD/YYYY')).toBe('11/11/2011');
    });

    it('should result in null value on invalid input', async () => {
      fixture.detectChanges();
      await fixture.whenStable();

      const startDateInput = nativeInputs[0];

      startDateInput.value = '11/112011';
      startDateInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(component.dateRangeModel.start).toBeNull();
    });

    it('should accept null as initial value', async () => {
      fixture.detectChanges();
      await fixture.whenStable();

      const startDateInput = nativeInputs[0];

      startDateInput.value = '11/112011';
      startDateInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(component.dateRangeModel.start).toBeNull();
    });
  });

  describe('with null initial value', () => {
    let component: DateRangeWithNull;
    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [DateRangeWithNull],
      }).compileComponents();

      fixture = TestBed.createComponent(DateRangeWithNull);
      component = fixture.componentInstance as DateRangeWithNull;

      nativeInputs = fixture.nativeElement.querySelectorAll('input');

      fixture.detectChanges();
    });

    it('should create', async () => {
      expect(component).toBeTruthy();
      expect(component.dateRangeModel).toBeUndefined();
      expect(nativeInputs[0].value).toBe('');
      expect(nativeInputs[1].value).toBe('');
      expect(component.dateRangeComponent().value!.start).toBeNull();
      expect(component.dateRangeComponent().value!.end).toBeNull();
    });

    it('should update model on user input', async () => {
      fixture.detectChanges();
      await fixture.whenStable();

      const startDateInput = nativeInputs[0];

      startDateInput.value = '11/11/2011';
      startDateInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(component.dateRangeComponent().value).not.toBeNull();
      expect(component.dateRangeComponent().value!.start).not.toBeNull();
      expect(component.dateRangeComponent().value!.start!.format('MM/DD/YYYY')).toBe('11/11/2011');
      expect(component.dateRangeComponent().value!.end).toBeNull();
    });

    it('should focus the start date input when the label of an empty range is clicked', () => {
      fixture.nativeElement.querySelector('.nx-formfield__label').click();

      expect(document.activeElement).toBe(nativeInputs[0]);
    });

    it('should focus the end date input when the label of a half filled range is clicked', async () => {
      nativeInputs[0].value = '11/11/2011';
      nativeInputs[0].dispatchEvent(new Event('input'));
      fixture.detectChanges();
      await fixture.whenStable();

      fixture.nativeElement.querySelector('.nx-formfield__label').click();

      expect(document.activeElement).toBe(nativeInputs[1]);
    });
  });

  describe('with reactive forms', async () => {
    let component: DateRangeReactiveForm;
    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [DateRangeReactiveForm],
      }).compileComponents();

      fixture = TestBed.createComponent(DateRangeReactiveForm);
      component = fixture.componentInstance as DateRangeReactiveForm;

      nativeInputs = fixture.nativeElement.querySelectorAll('input');

      fixture.detectChanges();
    });

    it('should create', async () => {
      expect(component).toBeTruthy();
      expect(component).toBeDefined();
      expect(component.dateRangeComponent().value!.start).not.toBeNull();
      expect(component.dateRangeComponent().value!.end).not.toBeNull();
      expect(nativeInputs[0].value).toBe('03/05/2020');
      expect(nativeInputs[1].value).toBe('03/05/2021');
    });

    it('should not point the formfield label at the non-labelable date range', () => {
      expect(fixture.nativeElement.querySelector('.nx-formfield__label').hasAttribute('for')).toBe(
        false,
      );
    });

    // `<label for>` cannot reach the inputs, since the id sits on the nx-date-range host.
    it('should focus the end date input when the label of a filled range is clicked', () => {
      fixture.nativeElement.querySelector('.nx-formfield__label').click();

      expect(document.activeElement).toBe(nativeInputs[1]);
    });

    it('should update model on user input', async () => {
      fixture.detectChanges();
      await fixture.whenStable();

      const startDateInput = nativeInputs[0];

      startDateInput.value = '11/11/2011';
      startDateInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(component.dateRangeComponent().value).not.toBeNull();
      expect(component.dateRangeComponent().value!.start).not.toBeNull();
      expect(component.dateRangeComponent().value!.start!.format('MM/DD/YYYY')).toBe('11/11/2011');
    });

    it('should show validation errors', async () => {
      fixture.detectChanges();
      await fixture.whenStable();

      const startDateInput = nativeInputs[0];
      const endDateInput = nativeInputs[1];

      startDateInput.focus();
      startDateInput.value = '';
      startDateInput.dispatchEvent(new Event('input'));
      startDateInput.dispatchEvent(new Event('blur'));
      endDateInput.focus();
      endDateInput.value = '';
      endDateInput.dispatchEvent(new Event('input'));
      endDateInput.dispatchEvent(new Event('blur'));

      fixture.detectChanges();
      await fixture.whenStable();

      let errorMessages = fixture.nativeElement.querySelectorAll('nx-error');
      expect(component.dateRangeForm.get('range')!.errors).not.toBeNull();
      expect(component.dateRangeForm.get('range')!.errors!.required).toBeTruthy();

      expect(errorMessages.length).toBeGreaterThan(0);
      expect(errorMessages[0].textContent).toContain('Required: Please enter a date range.');

      startDateInput.focus();
      startDateInput.value = '11/11/2011';
      startDateInput.dispatchEvent(new Event('input'));
      startDateInput.dispatchEvent(new Event('blur'));

      errorMessages = fixture.nativeElement.querySelectorAll('nx-error');
      expect(component.dateRangeForm.get('range')!.errors).not.toBeNull();
      expect(component.dateRangeForm.get('range')!.errors!.nxDateRangeIncomplete).toBeTruthy();
    });

    it('should remove validation errors on valid input', async () => {
      fixture.detectChanges();
      await fixture.whenStable();

      const startDateInput = nativeInputs[0];
      const endDateInput = nativeInputs[1];

      startDateInput.focus();
      startDateInput.value = '';
      startDateInput.dispatchEvent(new Event('input'));
      startDateInput.dispatchEvent(new Event('blur'));
      endDateInput.focus();
      endDateInput.value = '';
      endDateInput.dispatchEvent(new Event('input'));
      endDateInput.dispatchEvent(new Event('blur'));

      fixture.detectChanges();
      await fixture.whenStable();

      let errorMessages = fixture.nativeElement.querySelectorAll('nx-error');
      expect(component.dateRangeForm.get('range')!.errors).not.toBeNull();
      expect(component.dateRangeForm.get('range')!.errors!.required).toBeTruthy();

      expect(errorMessages.length).toBeGreaterThan(0);
      expect(errorMessages[0].textContent).toContain('Required: Please enter a date range.');

      // valid input
      startDateInput.focus();
      startDateInput.value = '11/11/2011';
      startDateInput.dispatchEvent(new Event('input'));
      startDateInput.dispatchEvent(new Event('blur'));
      endDateInput.focus();
      endDateInput.value = '12/12/2012';
      endDateInput.dispatchEvent(new Event('input'));
      endDateInput.dispatchEvent(new Event('blur'));
      fixture.detectChanges();
      await fixture.whenStable();
      errorMessages = fixture.nativeElement.querySelectorAll('nx-error');
      expect(component.dateRangeForm.get('range')!.errors).toBeNull();
      expect(component.dateRangeForm.get('range')!.valid).toBeTruthy();
      expect(errorMessages.length).toBe(0);
    });

    it('should connect hints and error message with aria-describedby', async () => {
      fixture.detectChanges();
      await fixture.whenStable();

      const startDateInput = nativeInputs[0];
      const endDateInput = nativeInputs[1];

      startDateInput.focus();
      startDateInput.value = '';
      startDateInput.dispatchEvent(new Event('input'));
      startDateInput.dispatchEvent(new Event('blur'));
      endDateInput.focus();
      endDateInput.value = '';
      endDateInput.dispatchEvent(new Event('input'));
      endDateInput.dispatchEvent(new Event('blur'));

      fixture.detectChanges();
      await fixture.whenStable();

      const errorMessages = fixture.nativeElement.querySelectorAll('nx-error');
      const hint = fixture.nativeElement.querySelector('[nxformfieldhint]');
      expect(startDateInput.getAttribute('aria-describedby')).toContain(hint.id);
      expect(startDateInput.getAttribute('aria-describedby')).toContain(errorMessages[0].id);
      expect(endDateInput.getAttribute('aria-describedby')).toContain(hint.id);
      expect(endDateInput.getAttribute('aria-describedby')).toContain(errorMessages[0].id);
    });
  });

  describe('inside a form', () => {
    it('should not log an NG01354 warning for the internal start/end date inputs', async () => {
      await TestBed.configureTestingModule({
        imports: [DateRangeReactiveForm],
      }).compileComponents();

      fixture = TestBed.createComponent(DateRangeReactiveForm);
      const warnSpy = vi.spyOn(console, 'warn');

      fixture.detectChanges();
      await fixture.whenStable();

      expect(warnSpy).not.toHaveBeenCalledWith(expect.stringContaining('NG01354'));
    });
  });

  describe('disabled', () => {
    let component: DateRangeDisabledTestComponent;
    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [DateRangeDisabledTestComponent],
      }).compileComponents();

      fixture = TestBed.createComponent(DateRangeDisabledTestComponent);
      component = fixture.componentInstance as DateRangeDisabledTestComponent;

      nativeInputs = fixture.nativeElement.querySelectorAll('input');

      fixture.detectChanges();
    });

    it('should create', async () => {
      fixture.detectChanges();
      await fixture.whenStable();

      expect(component).toBeTruthy();
      expect(component).toBeDefined();
      expect(component.dateRangeComponent().disabled).toBeFalsy();
      expect(nativeInputs[0].disabled).toBeFalsy();
      expect(nativeInputs[1].disabled).toBeFalsy();
    });

    it('should make inputs disabled', async () => {
      fixture.detectChanges();
      await fixture.whenStable();
      component.disabledAttribute = true;

      fixture.detectChanges();
      await fixture.whenStable();

      expect(component).toBeTruthy();
      expect(component).toBeDefined();
      expect(component.dateRangeComponent().disabled).toBe(true);
      expect(nativeInputs[0].disabled).toBe(true);
      expect(nativeInputs[1].disabled).toBe(true);
    });

    it('should make the datepicker toggle disabled', async () => {
      component.disabledAttribute = true;

      fixture.detectChanges();
      await fixture.whenStable();

      const datepickerToggleButton = fixture.nativeElement.querySelector(
        '.nx-datepicker-toggle-button',
      ) as HTMLButtonElement;
      expect(datepickerToggleButton.disabled).toBe(true);
    });
  });

  describe('readonly', () => {
    let component: DateRangeReadonlyTestComponent;
    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [DateRangeReadonlyTestComponent],
      }).compileComponents();

      fixture = TestBed.createComponent(DateRangeReadonlyTestComponent);
      component = fixture.componentInstance as DateRangeReadonlyTestComponent;

      nativeInputs = fixture.nativeElement.querySelectorAll('input');

      fixture.detectChanges();
    });

    it('should create', async () => {
      fixture.detectChanges();
      await fixture.whenStable();

      expect(component).toBeTruthy();
      expect(component).toBeDefined();
      expect(component.dateRangeComponent().disabled).toBeFalsy();
      expect(nativeInputs[0].disabled).toBeFalsy();
      expect(nativeInputs[1].disabled).toBeFalsy();
    });

    it('should make inputs disabled', async () => {
      component.readonlyAttribute = true;

      fixture.detectChanges();
      await fixture.whenStable();

      expect(component).toBeTruthy();
      expect(component).toBeDefined();
      expect(component.dateRangeComponent().readonly).toBe(true);
      expect(nativeInputs[0].readOnly).toBe(true);
      expect(nativeInputs[1].readOnly).toBe(true);
    });

    it('should make the datepicker toggle disabled', async () => {
      component.readonlyAttribute = true;

      fixture.detectChanges();
      await fixture.whenStable();

      const datepickerToggleButton = fixture.nativeElement.querySelector(
        '.nx-datepicker-toggle-button',
      ) as HTMLButtonElement;
      expect(datepickerToggleButton.disabled).toBe(true);
    });
  });

  describe('maxStartDate validation', () => {
    let component: DateRangeMaxStartDateTestComponent;
    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [DateRangeMaxStartDateTestComponent],
      }).compileComponents();

      fixture = TestBed.createComponent(DateRangeMaxStartDateTestComponent);
      component = fixture.componentInstance as DateRangeMaxStartDateTestComponent;
      nativeInputs = fixture.nativeElement.querySelectorAll('input');
      fixture.detectChanges();
    });

    it('should return nxDateRangeMaxStart error when start date exceeds maxStartDate', async () => {
      fixture.detectChanges();
      await fixture.whenStable();

      const startDateInput = nativeInputs[0];
      startDateInput.value = '05/01/2020';
      startDateInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(component.dateRangeComponent().ngControl?.errors?.nxDateRangeMaxStart).toBeTruthy();
    });

    it('should not return nxDateRangeMaxStart error when start date equals maxStartDate', async () => {
      fixture.detectChanges();
      await fixture.whenStable();

      const startDateInput = nativeInputs[0];
      startDateInput.value = '04/15/2020';
      startDateInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(component.dateRangeComponent().ngControl?.errors?.nxDateRangeMaxStart).toBeFalsy();
    });

    it('should not return nxDateRangeMaxStart error when start date is before maxStartDate', async () => {
      fixture.detectChanges();
      await fixture.whenStable();

      const startDateInput = nativeInputs[0];
      startDateInput.value = '04/01/2020';
      startDateInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(component.dateRangeComponent().ngControl?.errors?.nxDateRangeMaxStart).toBeFalsy();
    });
  });

  describe('minEndDate validation', () => {
    let component: DateRangeMinEndDateTestComponent;
    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [DateRangeMinEndDateTestComponent],
      }).compileComponents();

      fixture = TestBed.createComponent(DateRangeMinEndDateTestComponent);
      component = fixture.componentInstance as DateRangeMinEndDateTestComponent;
      nativeInputs = fixture.nativeElement.querySelectorAll('input');
      fixture.detectChanges();
    });

    it('should return nxDateRangeMinEnd error when end date is before minEndDate', async () => {
      fixture.detectChanges();
      await fixture.whenStable();

      const endDateInput = nativeInputs[1];
      endDateInput.value = '04/01/2020';
      endDateInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(component.dateRangeComponent().ngControl?.errors?.nxDateRangeMinEnd).toBeTruthy();
    });

    it('should not return nxDateRangeMinEnd error when end date equals minEndDate', async () => {
      fixture.detectChanges();
      await fixture.whenStable();

      const endDateInput = nativeInputs[1];
      endDateInput.value = '04/20/2020';
      endDateInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(component.dateRangeComponent().ngControl?.errors?.nxDateRangeMinEnd).toBeFalsy();
    });

    it('should not return nxDateRangeMinEnd error when end date is after minEndDate', async () => {
      fixture.detectChanges();
      await fixture.whenStable();

      const endDateInput = nativeInputs[1];
      endDateInput.value = '05/01/2020';
      endDateInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(component.dateRangeComponent().ngControl?.errors?.nxDateRangeMinEnd).toBeFalsy();
    });
  });

  describe('with tabindex -1 on toggle', () => {
    let component: DateRangeWithExpert;
    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [DateRangeWithExpert],
      }).compileComponents();

      fixture = TestBed.createComponent(DateRangeWithExpert);
      component = fixture.componentInstance as DateRangeWithExpert;

      nativeInputs = fixture.nativeElement.querySelectorAll('input');

      fixture.detectChanges();
    });

    it('should focus end date input when datepicker is closed with tabindex -1', async () => {
      fixture.detectChanges();
      await fixture.whenStable();

      const datepicker = component.dateRangeComponent().datepicker();
      expect(datepicker).toBeDefined();

      if (datepicker?._datepickerInputEndDate) {
        // Spy on the _focus method of the end date input
        vi.spyOn(datepicker._datepickerInputEndDate, '_focus').mockReturnValue(undefined);

        // Open the datepicker
        datepicker.open();
        fixture.detectChanges();
        await fixture.whenStable();

        // Close the datepicker
        datepicker.close();
        fixture.detectChanges();
        await fixture.whenStable();

        // Verify that _focus was called on the end date input
        expect(datepicker._datepickerInputEndDate._focus).toHaveBeenCalled();
      }
    });
  });
});

@Directive({ standalone: true })
abstract class DateRangeTestBase {
  abstract readonly dateRangeComponent: Signal<NxDateRangeComponent<Moment>>;
}

@Component({
  selector: 'test-basic-date-range-field',
  template: `
    <nx-formfield>
      <nx-date-range
        [(ngModel)]="dateRangeModel"
        [datepicker]="formRangeDatePicker"
      ></nx-date-range>
      <nx-datepicker-toggle [for]="formRangeDatePicker" nxFormfieldSuffix></nx-datepicker-toggle>
      <nx-datepicker #formRangeDatePicker [rangeMode]="true"></nx-datepicker>
    </nx-formfield>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    NxFormfieldComponent,
    NxDateRangeComponent,
    NxMomentDateModule,
    NxInputModule,
    FormsModule,
    ReactiveFormsModule,
    NxDatepickerComponent,
    NxDatepickerToggleComponent,
  ],
})
class BasicDateRangeField implements DateRangeTestBase {
  dateRangeComponent = viewChild.required(NxDateRangeComponent<Moment>);
  dateRangeModel = {
    start: moment([2020, 2, 5]),
    end: moment([2021, 2, 5]),
  };
}
@Component({
  selector: 'test-date-range-with-null',
  template: `
    <nx-formfield>
      <nx-date-range [(ngModel)]="dateRangeModel"></nx-date-range>
    </nx-formfield>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    NxFormfieldComponent,
    NxDateRangeComponent,
    NxMomentDateModule,
    NxInputModule,
    FormsModule,
    ReactiveFormsModule,
  ],
})
class DateRangeWithNull implements DateRangeTestBase {
  dateRangeComponent = viewChild.required(NxDateRangeComponent<Moment>);
  dateRangeModel?: DateRange<Moment>;
}

@Component({
  selector: 'test-date-range-reactive-form',
  template: `
    <form [formGroup]="dateRangeForm">
      <nx-formfield label="Date Range Component">
        <nx-date-range placeholder="mm/dd/yyyy" formControlName="range"></nx-date-range>

        <nx-error nxFormfieldError>
          @if (dateRangeForm.controls.range.errors?.required) {
            Required: Please enter a date range.
          }
        </nx-error>
        <span aria-label="Please provide date in the US format" nxFormfieldHint>
          MM/DD/YYYY - MM/DD/YYYY
        </span>
      </nx-formfield>
      <button #focusTarget>FocusTarget</button>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    NxFormfieldComponent,
    NxFormfieldHintDirective,
    NxDateRangeComponent,
    NxMomentDateModule,
    NxInputModule,
    FormsModule,
    ReactiveFormsModule,
  ],
})
class DateRangeReactiveForm implements DateRangeTestBase {
  dateRangeComponent = viewChild.required(NxDateRangeComponent<Moment>);
  errorMessages = contentChildren(NxFormfieldErrorDirective);
  dateRangeForm = new FormBuilder().group({
    range: [
      {
        start: moment([2020, 2, 5]),
        end: moment([2021, 2, 5]),
      },
      Validators.required,
    ],
  });
}

@Component({
  selector: 'test-date-range-disabled-test-component',
  template: `
    <nx-formfield>
      <nx-date-range
        [disabled]="disabledAttribute"
        [(ngModel)]="dateRangeModel"
        [datepicker]="myDatePicker"
      ></nx-date-range>
      <nx-datepicker-toggle
        [disabled]="disabledAttribute"
        #datePickerToggle
        [for]="myDatePicker"
        nxFormfieldSuffix
      ></nx-datepicker-toggle>
      <nx-datepicker #myDatePicker [rangeMode]="true"></nx-datepicker>
    </nx-formfield>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    NxFormfieldComponent,
    NxDateRangeComponent,
    NxMomentDateModule,
    NxInputModule,
    FormsModule,
    ReactiveFormsModule,
    NxDatepickerComponent,
    NxDatepickerToggleComponent,
    NxFormfieldSuffixDirective,
  ],
})
class DateRangeDisabledTestComponent implements DateRangeTestBase {
  dateRangeComponent = viewChild.required(NxDateRangeComponent<Moment>);
  disabledAttribute = false;
  datePickerToggle = viewChild.required(NxDatepickerToggleComponent);
  dateRangeModel = {
    start: moment([2020, 2, 5]),
    end: moment([2021, 2, 5]),
  };
}

@Component({
  selector: 'test-date-range-readonly-test-component',
  template: `
    <nx-formfield>
      <nx-date-range
        [readonly]="readonlyAttribute"
        [(ngModel)]="dateRangeModel"
        [datepicker]="myDatePicker"
      ></nx-date-range>
      <nx-datepicker-toggle
        [disabled]="readonlyAttribute"
        #datePickerToggle
        [for]="myDatePicker"
        nxFormfieldSuffix
      ></nx-datepicker-toggle>

      <nx-datepicker #myDatePicker [rangeMode]="true"></nx-datepicker>
    </nx-formfield>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    NxFormfieldComponent,
    NxDateRangeComponent,
    NxMomentDateModule,
    NxInputModule,
    FormsModule,
    ReactiveFormsModule,
    NxDatepickerComponent,
    NxDatepickerToggleComponent,
    NxFormfieldSuffixDirective,
  ],
})
class DateRangeReadonlyTestComponent implements DateRangeTestBase {
  dateRangeComponent = viewChild.required(NxDateRangeComponent<Moment>);
  readonlyAttribute = false;
  datePickerToggle = viewChild.required(NxDatepickerToggleComponent);
  dateRangeModel = {
    start: moment([2020, 2, 5]),
    end: moment([2021, 2, 5]),
  };
}

@Component({
  selector: 'test-date-range-with-expert',
  template: `
    <nx-formfield>
      <nx-date-range [(ngModel)]="dateRangeModel" [datepicker]="myDatePicker"></nx-date-range>
      <nx-datepicker-toggle
        #datePickerToggle
        [for]="myDatePicker"
        nxFormfieldSuffix
      ></nx-datepicker-toggle>
      <nx-datepicker #myDatePicker [rangeMode]="true"></nx-datepicker>
    </nx-formfield>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    NxFormfieldComponent,
    NxDateRangeComponent,
    NxMomentDateModule,
    NxInputModule,
    FormsModule,
    ReactiveFormsModule,
    NxDatepickerComponent,
    NxDatepickerToggleComponent,
    NxFormfieldSuffixDirective,
    NxExpertModule,
  ],
})
class DateRangeWithExpert implements DateRangeTestBase {
  dateRangeComponent = viewChild.required(NxDateRangeComponent<Moment>);
  datePickerToggle = viewChild.required(NxDatepickerToggleComponent);
  dateRangeModel = {
    start: moment([2020, 2, 5]),
    end: moment([2021, 2, 5]),
  };
}

@Component({
  selector: 'test-date-range-max-start-date-test-component',
  template: `
    <nx-formfield>
      <nx-date-range [(ngModel)]="dateRangeModel" [maxStartDate]="maxStartDate"></nx-date-range>
    </nx-formfield>
  `,
  imports: [
    NxFormfieldComponent,
    NxDateRangeComponent,
    NxMomentDateModule,
    NxInputModule,
    FormsModule,
    ReactiveFormsModule,
  ],
})
class DateRangeMaxStartDateTestComponent implements DateRangeTestBase {
  dateRangeComponent = viewChild.required(NxDateRangeComponent<Moment>);
  maxStartDate = moment([2020, 3, 15]);
  dateRangeModel = {
    start: moment([2020, 2, 5]),
    end: moment([2020, 5, 1]),
  };
}

@Component({
  selector: 'test-date-range-min-end-date-test-component',
  template: `
    <nx-formfield>
      <nx-date-range [(ngModel)]="dateRangeModel" [minEndDate]="minEndDate"></nx-date-range>
    </nx-formfield>
  `,
  imports: [
    NxFormfieldComponent,
    NxDateRangeComponent,
    NxMomentDateModule,
    NxInputModule,
    FormsModule,
    ReactiveFormsModule,
  ],
})
class DateRangeMinEndDateTestComponent implements DateRangeTestBase {
  dateRangeComponent = viewChild.required(NxDateRangeComponent<Moment>);
  minEndDate = moment([2020, 3, 20]);
  dateRangeModel = {
    start: moment([2020, 2, 5]),
    end: moment([2020, 5, 1]),
  };
}
