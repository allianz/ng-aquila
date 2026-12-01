import { NxErrorComponent, NxErrorModule } from '@allianz/ng-aquila/base';
import {
  ChangeDetectionStrategy,
  Component,
  DebugElement,
  Directive,
  QueryList,
  signal,
  Type,
  ViewChild,
  ViewChildren,
} from '@angular/core';
import { ComponentFixture, fakeAsync, TestBed, tick, waitForAsync } from '@angular/core/testing';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { By } from '@angular/platform-browser';

import { NxCardModule } from './card.module';
import { NxSelectableCardComponent } from './selectable-card.component';
import { NxSelectableCardChangeEvent } from './selectable-card-change-event';

@Directive({ standalone: true })
abstract class SelectableCardTest {
  @ViewChild(NxSelectableCardComponent)
  selectableCardInstance!: NxSelectableCardComponent;
  @ViewChildren(NxErrorComponent)
  errors!: QueryList<NxErrorComponent>;

  checked = false;
  disabled = false;
  testForm!: FormGroup;
  customError!: boolean;
}

describe('NxSelectableCardComponent', () => {
  let fixture: ComponentFixture<SelectableCardTest>;
  let testInstance: SelectableCardTest;
  let selectableCardInstance: NxSelectableCardComponent;
  let inputElement: HTMLInputElement;
  let selectableCardDebugElement: DebugElement;
  let selectableCardNativeElement: HTMLElement;
  let labelElement: HTMLLabelElement;
  let errors: QueryList<NxErrorComponent>;

  function createTestComponent(component: Type<SelectableCardTest>) {
    fixture = TestBed.createComponent(component);
    fixture.detectChanges();
    testInstance = fixture.componentInstance;
    selectableCardInstance = testInstance.selectableCardInstance;
    inputElement = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    selectableCardDebugElement = fixture.debugElement.query(
      By.directive(NxSelectableCardComponent),
    );
    selectableCardNativeElement = selectableCardDebugElement.nativeElement;
    labelElement = fixture.nativeElement.querySelector('label') as HTMLLabelElement;
    errors = testInstance.errors;
  }

  function assertChecked(checked: boolean) {
    fixture.detectChanges();
    expect(testInstance.checked).toBe(checked);
    expect(selectableCardInstance.checked).toBe(checked);
    expect(inputElement.checked).toBe(checked);
  }

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [
        NxCardModule,
        FormsModule,
        ReactiveFormsModule,
        NxErrorModule,
        SelectableCardA11y,
        SelectableCardA11yWithError,
        BasicSelectableCard,
        ReactiveSelectableCard,
        DynamicErrorSelectableCard,
        ExpertSelectableCard,
        HighlightSelectableCard,
        ElevatedSelectableCard,
      ],
    }).compileComponents();
  }));

  it('Should create the test component without errors', () => {
    createTestComponent(BasicSelectableCard);
    expect(testInstance).toBeTruthy();
  });

  it('Should label refer to the hidden input', () => {
    createTestComponent(BasicSelectableCard);
    expect(inputElement).not.toBeNull();
    expect(labelElement).not.toBeNull();
    expect(labelElement.htmlFor).toBe(inputElement.id);
  });

  it('Should be disabled', () => {
    createTestComponent(BasicSelectableCard);
    testInstance.disabled = true;
    fixture.detectChanges();
    expect(inputElement.disabled).toBe(true);
  });

  it('toggles the checked state based on [checked] input', () => {
    createTestComponent(BasicSelectableCard);
    assertChecked(false);
    testInstance.checked = true;
    assertChecked(true);
  });

  it('emits proper change event objects on card checked change', fakeAsync(() => {
    createTestComponent(BasicSelectableCard);

    vi.spyOn(selectableCardInstance.checkedChange, 'emit').mockReturnValue(undefined);
    const spy = vi.fn().mockName('Card selection spy');
    const subscription =
      fixture.componentInstance.selectableCardInstance.selectionChange.subscribe(spy);
    labelElement.click();
    fixture.detectChanges();
    tick();
    expect(spy).toHaveBeenCalledWith(expect.any(NxSelectableCardChangeEvent));
    expect(selectableCardInstance.checkedChange.emit).toHaveBeenCalledWith(true);

    subscription.unsubscribe();
  }));

  describe('appearance', () => {
    it('has default appearance', () => {
      createTestComponent(BasicSelectableCard);
      expect(selectableCardInstance.appearance).toBe('default');
      expect(labelElement).not.toHaveClass('is-expert');
    });

    it('has expert appearance', () => {
      createTestComponent(ExpertSelectableCard);
      expect(selectableCardInstance.appearance).toBe('expert');
      expect(selectableCardNativeElement).toHaveClass('is-expert');
    });
  });

  describe('highlight', () => {
    it('does not have the highlight', () => {
      createTestComponent(BasicSelectableCard);
      expect(selectableCardInstance.highlight).toBe(false);
      expect(selectableCardNativeElement).not.toHaveClass('is-highlight');
    });

    it('has the highlight', () => {
      createTestComponent(HighlightSelectableCard);
      expect(selectableCardInstance.highlight).toBe(true);
      expect(selectableCardNativeElement).toHaveClass('is-highlight');
    });

    it('has the highlight header', () => {
      createTestComponent(HighlightSelectableCard);
      const hightlightHeader = selectableCardNativeElement.querySelector('.nx-card-highlight');
      expect(hightlightHeader).toBeTruthy();
      expect(hightlightHeader?.textContent?.trim()).toContain('Highlight');
    });
  });

  describe('elevated', () => {
    it('is not elevated by default', () => {
      createTestComponent(BasicSelectableCard);
      expect(selectableCardInstance.elevated()).toBe(false);
      expect(selectableCardNativeElement).not.toHaveClass('is-elevated');
    });

    it('has the is-elevated class when elevated', () => {
      createTestComponent(ElevatedSelectableCard);
      expect(selectableCardInstance.elevated()).toBe(true);
      expect(selectableCardNativeElement).toHaveClass('is-elevated');
    });
  });

  describe('reactive support', () => {
    // Ensures that setDisabledState is implemented correctly.
    it('accepts disabled from the form model', fakeAsync(() => {
      createTestComponent(ReactiveSelectableCard);
      testInstance.testForm.controls.card.disable();

      fixture.detectChanges();
      tick();

      expect(inputElement.disabled).toBe(true);

      testInstance.testForm.controls.card.enable();

      fixture.detectChanges();
      tick();

      expect(inputElement.disabled).toBe(false);
    }));

    it('toggles error states accordingly when in a reactive form', fakeAsync(() => {
      createTestComponent(ReactiveSelectableCard);
      expect(selectableCardNativeElement).not.toHaveClass('has-error');
      selectableCardInstance.ngControl!.control!.markAsTouched();
      fixture.detectChanges();
      expect(selectableCardNativeElement).toHaveClass('has-error');
    }));
  });

  describe('a11y', () => {
    it('default card has no accessibility violations', async () => {
      createTestComponent(BasicSelectableCard);
      await expect(fixture.nativeElement).toBeAccessible();
    });

    it('expert card has no accessibility violations', async () => {
      createTestComponent(ExpertSelectableCard);
      await expect(fixture.nativeElement).toBeAccessible();
    });

    it('should use nx-error IDs for aria-describedby', fakeAsync(() => {
      createTestComponent(DynamicErrorSelectableCard);
      selectableCardInstance.ngControl!.control!.markAsTouched();
      fixture.detectChanges();

      expect(errors).toHaveLength(
        inputElement.attributes.getNamedItem('aria-describedby')!.value.split(' ').length,
      );

      expect(inputElement.attributes.getNamedItem('aria-describedby')!.value).toBe(
        errors.toArray()[0].id,
      );
      testInstance.customError = true;
      fixture.detectChanges();

      const errorIds = inputElement.attributes.getNamedItem('aria-describedby')!.value.split(' ');

      expect(errorIds).toHaveLength(errors.length);

      errors.toArray().forEach((errorId) => {
        expect(errorIds).toContain(errorId.id);
      });
    }));

    it('should set aria-label, aria-labelledBy', () => {
      createTestComponent(SelectableCardA11y);

      expect(inputElement.getAttribute('aria-label')).toBeNull();
      expect(inputElement.getAttribute('aria-labelledby')).toBeNull();

      (testInstance as SelectableCardA11y).ariaLabel.set('label');
      (testInstance as SelectableCardA11y).ariaLabelledBy.set('labelBy');
      fixture.detectChanges();

      expect(inputElement.getAttribute('aria-label')).toBe('label');
      expect(inputElement.getAttribute('aria-labelledby')).toBe('labelBy');
    });

    it('should set aria-describedby from ariaDescribedBy input', () => {
      createTestComponent(SelectableCardA11y);

      expect(inputElement.getAttribute('aria-describedby')).toBeNull();

      (testInstance as SelectableCardA11y).ariaDescribedBy.set('external-hint');
      fixture.detectChanges();

      expect(inputElement.getAttribute('aria-describedby')).toBe('external-hint');
    });

    it('should merge ariaDescribedBy input with projected error id', () => {
      createTestComponent(SelectableCardA11yWithError);
      (testInstance as SelectableCardA11yWithError).ariaDescribedBy.set('my-hint');
      fixture.detectChanges();

      expect(inputElement.getAttribute('aria-describedby')).toBe(`my-hint ${errors.first.id}`);
    });
  });
});

@Component({
  selector: 'test-selectable-card-a11y',
  template: `
    <nx-selectable-card
      [ariaLabel]="ariaLabel()"
      [ariaLabelledBy]="ariaLabelledBy()"
      [ariaDescribedBy]="ariaDescribedBy()"
    >
      <p>Content</p>
    </nx-selectable-card>
  `,
  imports: [NxCardModule],
})
class SelectableCardA11y extends SelectableCardTest {
  ariaLabel = signal<string | null>(null);
  ariaLabelledBy = signal<string | null>(null);
  ariaDescribedBy = signal<string | null>(null);
}

@Component({
  selector: 'test-selectable-card-a11y-with-error',
  template: `
    <nx-selectable-card [ariaDescribedBy]="ariaDescribedBy()">
      <p>Content</p>
      <nx-error>Required</nx-error>
    </nx-selectable-card>
  `,
  imports: [NxCardModule, NxErrorModule],
})
class SelectableCardA11yWithError extends SelectableCardTest {
  ariaDescribedBy = signal<string | null>(null);
}

@Component({
  selector: 'test-basic-selectable-card',
  template: `
    <nx-selectable-card [disabled]="disabled" [checked]="checked">
      <p>
        Neque porro quisquam est qui dolorem ipsum quia dolor sit amet, consectetur, adipisci velit
      </p>
    </nx-selectable-card>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxCardModule, FormsModule, ReactiveFormsModule, NxErrorModule],
})
class BasicSelectableCard extends SelectableCardTest {}

@Component({
  selector: 'test-expert-selectable-card',
  template: `
    <nx-selectable-card appearance="expert">
      <p>
        Neque porro quisquam est qui dolorem ipsum quia dolor sit amet, consectetur, adipisci velit
      </p>
    </nx-selectable-card>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxCardModule, FormsModule, ReactiveFormsModule, NxErrorModule],
})
class ExpertSelectableCard extends SelectableCardTest {}

@Component({
  selector: 'test-highlight-selectable-card',
  template: `
    <nx-selectable-card highlight>
      <div nxHighlightHeader>Highlight</div>
      <p>
        Neque porro quisquam est qui dolorem ipsum quia dolor sit amet, consectetur, adipisci velit
      </p>
    </nx-selectable-card>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxCardModule, FormsModule, ReactiveFormsModule, NxErrorModule],
})
class HighlightSelectableCard extends SelectableCardTest {}

@Component({
  selector: 'test-elevated-selectable-card',
  template: `<nx-selectable-card elevated></nx-selectable-card>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxCardModule, FormsModule, ReactiveFormsModule, NxErrorModule],
})
class ElevatedSelectableCard extends SelectableCardTest {}

@Component({
  selector: 'test-reactive-selectable-card',
  template: `
    <form [formGroup]="testForm">
      <nx-selectable-card formControlName="card">
        <p>
          Neque porro quisquam est qui dolorem ipsum quia dolor sit amet, consectetur, adipisci
          velit
        </p>
      </nx-selectable-card>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxCardModule, FormsModule, ReactiveFormsModule, NxErrorModule],
})
class ReactiveSelectableCard extends SelectableCardTest {
  constructor() {
    super();

    const fb = new FormBuilder();

    this.testForm = fb.group({
      card: [false, Validators.requiredTrue],
    });
  }
}

@Component({
  selector: 'test-dynamic-error-selectable-card',
  template: `
    <form [formGroup]="testForm">
      <nx-selectable-card formControlName="card">
        <p>
          Neque porro quisquam est qui dolorem ipsum quia dolor sit amet, consectetur, adipisci
          velit
        </p>
        @if (testForm.controls.card.hasError('required')) {
          <nx-error appearance="text"> This card must be selected. </nx-error>
        }
        @if (customError) {
          <nx-error appearance="text"> Another Error </nx-error>
        }
      </nx-selectable-card>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxCardModule, FormsModule, ReactiveFormsModule, NxErrorModule],
})
class DynamicErrorSelectableCard extends SelectableCardTest {
  constructor() {
    super();

    const fb = new FormBuilder();

    this.testForm = fb.group({
      card: [false, Validators.requiredTrue],
    });
  }
}
