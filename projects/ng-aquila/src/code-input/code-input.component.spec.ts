import { NxErrorComponent } from '@allianz/ng-aquila/base';
import { CONTROL, DOWN_ARROW, RIGHT_ARROW, UP_ARROW } from '@angular/cdk/keycodes';
import { _getFocusedElementPierceShadowDom } from '@angular/cdk/platform';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  Injectable,
  Type,
  ViewChild,
} from '@angular/core';
import {
  ComponentFixture,
  fakeAsync,
  flush,
  flushMicrotasks,
  TestBed,
  tick,
  waitForAsync,
} from '@angular/core/testing';
import {
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';

import { createKeyboardEvent, dispatchFakeEvent, dispatchKeyboardEvent } from '../cdk-test-utils';
import { NxCodeInputComponent, NxCodeInputMode } from './code-input.component';
import { NxCodeInputModule } from './code-input.module';
import { NxCodeInputIntl } from './code-input-intl';

@Injectable()
class MyIntl extends NxCodeInputIntl {
  inputFieldAriaLabel = 'Test';
  ofLabel = 'testOf';
}

@Directive({ standalone: true })
abstract class CodeInputTest {
  @ViewChild(NxCodeInputComponent)
  codeInputInstance!: NxCodeInputComponent;

  negative = false;
  disabled = false;
  tabindex = 0;
  type = 'text';
  inputMode: NxCodeInputMode = 'text';
  digitsOnly = false;

  onSubmit() {}
}

describe('NxCodeInputComponent', () => {
  let fixture: ComponentFixture<CodeInputTest>;
  let testInstance: CodeInputTest;
  let codeInputElement: HTMLElement;
  let inputElement: HTMLInputElement;

  function createTestComponent(component: Type<CodeInputTest>) {
    fixture = TestBed.createComponent(component);
    fixture.detectChanges();
    testInstance = fixture.componentInstance;

    codeInputElement = fixture.nativeElement.querySelector('nx-code-input');
    inputElement = fixture.nativeElement.querySelector('.nx-code-input__field') as HTMLInputElement;
  }

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [
        NxCodeInputModule,
        FormsModule,
        ReactiveFormsModule,
        CodeInputTest1,
        CodeInputTest2,
        CodeInputTest3,
        NumberCodeInput,
        ConfigurableCodeInput,
        OverrideDefaultLabelsCodeInput,
        CodeInputWithError,
      ],
      providers: [],
    }).compileComponents();
  }));

  it('creates a 4 character input form', () => {
    createTestComponent(CodeInputTest1);
    expect(testInstance).toBeTruthy();
    expect(testInstance.codeInputInstance._keyCode).toEqual(['', '', '', '']);
  });

  it('should have a codeLength of 4', () => {
    createTestComponent(CodeInputTest1);
    expect(testInstance.codeInputInstance.codeLength).toBe(4);
  });

  it('should not log an NG01354 warning for the internal per-digit inputs inside a form', () => {
    fixture = TestBed.createComponent(CodeInputTest2);
    const warnSpy = vi.spyOn(console, 'warn');

    fixture.detectChanges();

    expect(warnSpy).not.toHaveBeenCalledWith(expect.stringContaining('NG01354'));
  });

  it('should be a 6 input form per default', () => {
    createTestComponent(CodeInputTest2);
    expect(testInstance.codeInputInstance.codeLength).toBe(6);
  });

  it('should have a class nx-code-input', () => {
    createTestComponent(CodeInputTest1);
    expect(codeInputElement).toHaveClass('nx-code-input');
  });

  it('should auto capitalize input', fakeAsync(() => {
    createTestComponent(CodeInputTest1);
    inputElement.value = 'a';
    inputElement.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    tick();
    expect(inputElement.value).toBe('A');
  }));

  it('should be rendered invalid', () => {
    createTestComponent(CodeInputTest1);
    expect(codeInputElement).toHaveClass('ng-invalid');
  });

  // `fakeAsync` + `flushMicrotasks`: creating the component queues an `ngModel` write-back
  // that resets the input to its empty model value. Draining it up front stops it from
  // landing in the middle of the test and wiping the value set below.
  it('should set selection range on keydown paste', fakeAsync(() => {
    createTestComponent(CodeInputTest1);
    flushMicrotasks();

    inputElement.value = '1';
    inputElement.focus();
    expect(inputElement.selectionStart).toBe(1);
    expect(inputElement.selectionEnd).toBe(1);
    dispatchKeyboardEvent(inputElement, 'keydown', CONTROL);
    fixture.detectChanges();
    expect(inputElement.selectionStart).toBe(0);
    expect(inputElement.selectionEnd).toBe(1);
  }));

  it('should set selection range on mousedown', fakeAsync(() => {
    createTestComponent(CodeInputTest1);
    flushMicrotasks();

    inputElement.value = '1';
    inputElement.focus();
    expect(inputElement.selectionStart).toBe(1);
    expect(inputElement.selectionEnd).toBe(1);
    inputElement.dispatchEvent(new Event('mousedown'));
    fixture.detectChanges();
    expect(inputElement.selectionStart).toBe(0);
    expect(inputElement.selectionEnd).toBe(1);
  }));

  it('should select second input on right arrow', fakeAsync(() => {
    createTestComponent(CodeInputTest1);
    inputElement.focus();
    tick();
    fixture.detectChanges();

    // in order to trigger the right arrow event on an input we need an event of type input.
    inputElement.value = '5';
    dispatchKeyboardEvent(inputElement, 'keydown', RIGHT_ARROW);
    inputElement.dispatchEvent(new Event('input'));
    tick();
    fixture.detectChanges();

    expect(_getFocusedElementPierceShadowDom()).toEqual(
      codeInputElement.querySelector('input:nth-child(2)') as HTMLElement,
    );
  }));

  it('should give code-input element has-error class on blur (with onPush)', fakeAsync(() => {
    createTestComponent(CodeInputTest3);

    const lastInput = fixture.nativeElement.querySelector('input:last-child');
    lastInput.focus();
    dispatchFakeEvent(lastInput, 'blur');
    tick();
    fixture.detectChanges();
    expect(codeInputElement).toHaveClass('has-error');
  }));

  it('should give code-input element has-error class on submit', fakeAsync(() => {
    createTestComponent(CodeInputTest3);

    expect(codeInputElement).not.toHaveClass('has-error');

    const submitButton = fixture.nativeElement.querySelector('#submit-button') as HTMLButtonElement;
    submitButton.click();
    tick();
    fixture.detectChanges();

    expect(codeInputElement).toHaveClass('has-error');
  }));

  it('should paste', () => {
    createTestComponent(CodeInputTest1);

    inputElement.focus();
    inputElement.dispatchEvent(new InputEvent('input', { data: 'abcd' }));
    fixture.detectChanges();
    ['A', 'B', 'C', 'D'].forEach((char, i) => {
      const input = codeInputElement.querySelector(`input:nth-child(${i + 1})`) as HTMLInputElement;
      expect(input.value).toBe(char);
    });
  });

  it('should work on browser autofill', () => {
    /**
     * important: this test will not fail if you add maxlength="1" in the template again.
     * on android chrome e.g. what will happen then that it will create two input events. first one with the whole pasted value
     * and a second one only with the first character. we can't really simulate this behaviour in a test.
     */
    createTestComponent(CodeInputTest1);
    inputElement.focus();
    fixture.detectChanges();

    inputElement.dispatchEvent(new InputEvent('input', { data: '1234' }));
    fixture.detectChanges();

    ['1', '2', '3', '4'].forEach((char, i) => {
      const input = codeInputElement.querySelector(`input:nth-child(${i + 1})`) as HTMLInputElement;
      expect(input.value).toBe(char);
    });
  });

  it('should ignore non-number characters on paste on number input', () => {
    createTestComponent(NumberCodeInput);
    inputElement.focus();
    inputElement.dispatchEvent(new InputEvent('input', { data: '1a23' }));
    fixture.detectChanges();

    ['1', '2', '3', ''].forEach((char, i) => {
      const input = codeInputElement.querySelector(`input:nth-child(${i + 1})`) as HTMLInputElement;
      expect(input.value).toBe(char);
    });

    expect(testInstance.codeInputInstance._keyCode).toEqual(['1', '2', '3', '']);
  });

  it('should prevent default on down arrow press in an empty input', fakeAsync(() => {
    createTestComponent(NumberCodeInput);

    inputElement.focus();
    fixture.detectChanges();
    tick();

    const keydownEvent = createKeyboardEvent('keydown', DOWN_ARROW);
    const spy = vi.spyOn(keydownEvent, 'preventDefault').mockReturnValue(undefined);
    inputElement.dispatchEvent(keydownEvent);
    fixture.detectChanges();

    expect(spy).toHaveBeenCalledTimes(1);
  }));

  it('should not prevent default on up arrow press in an empty input', fakeAsync(() => {
    createTestComponent(NumberCodeInput);

    inputElement.focus();
    fixture.detectChanges();
    tick();

    const keydownEvent = createKeyboardEvent('keydown', UP_ARROW);
    const spy = vi.spyOn(keydownEvent, 'preventDefault').mockReturnValue(undefined);
    inputElement.dispatchEvent(keydownEvent);
    fixture.detectChanges();

    expect(spy).toHaveBeenCalledTimes(0);
  }));

  it('should prevent default on up arrow press if value is 9', fakeAsync(() => {
    createTestComponent(NumberCodeInput);

    inputElement.focus();
    fixture.detectChanges();
    tick();

    inputElement.value = '9';
    inputElement.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    tick();

    const keydownEvent = createKeyboardEvent('keydown', UP_ARROW);
    const spy = vi.spyOn(keydownEvent, 'preventDefault').mockReturnValue(undefined);
    inputElement.dispatchEvent(keydownEvent);
    fixture.detectChanges();

    expect(spy).toHaveBeenCalledTimes(1);
  }));

  it('should not prevent default on up arrow press if value is 5', fakeAsync(() => {
    createTestComponent(NumberCodeInput);

    inputElement.value = '5';
    inputElement.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    tick();

    inputElement.focus();
    fixture.detectChanges();
    tick();

    const keydownEvent = createKeyboardEvent('keydown', UP_ARROW);
    const spy = vi.spyOn(keydownEvent, 'preventDefault').mockReturnValue(undefined);
    inputElement.dispatchEvent(keydownEvent);
    fixture.detectChanges();

    const keyupEvent = createKeyboardEvent('keydown', DOWN_ARROW);
    inputElement.dispatchEvent(keyupEvent);
    fixture.detectChanges();

    expect(spy).toHaveBeenCalledTimes(0);
  }));

  it('should set tabindex on default', () => {
    createTestComponent(CodeInputTest1);
    expect(testInstance.codeInputInstance.tabindex).toBe(0);
  });

  it('should set the passed tabindex', () => {
    createTestComponent(ConfigurableCodeInput);
    testInstance.tabindex = 1;
    fixture.detectChanges();
    expect(codeInputElement.getAttribute('tabindex')).toBe('-1');

    const inputElements = codeInputElement.querySelectorAll('.nx-code-input__field');
    Array.from(inputElements).forEach((inputEl) => {
      expect((inputEl as HTMLElement).getAttribute('tabindex')).toBe(`1`);
    });
  });

  it('should change the input type', fakeAsync(() => {
    createTestComponent(ConfigurableCodeInput);
    fixture.componentInstance.type = 'number';
    fixture.detectChanges();
    const inputEl = fixture.nativeElement.querySelector(
      '.nx-code-input__field',
    ) as HTMLInputElement;
    expect(inputEl.getAttribute('type')).toBe('number');
  }));

  describe('inputMode', () => {
    it('should not set the attribute by default', () => {
      createTestComponent(CodeInputTest1);
      expect(inputElement.getAttribute('inputmode')).toBeNull();
    });

    it('should set the passed inputMode', () => {
      createTestComponent(ConfigurableCodeInput);
      testInstance.inputMode = 'numeric';
      fixture.detectChanges();

      const inputElements = codeInputElement.querySelectorAll('.nx-code-input__field');
      Array.from(inputElements).forEach((inputEl) => {
        expect((inputEl as HTMLElement).getAttribute('inputmode')).toBe('numeric');
      });
    });
  });

  describe('digitsOnly', () => {
    it('should default to false', () => {
      createTestComponent(CodeInputTest1);
      expect(testInstance.codeInputInstance.digitsOnly()).toBe(false);
    });

    it('should ignore non-number characters on paste when enabled', () => {
      createTestComponent(ConfigurableCodeInput);
      testInstance.digitsOnly = true;
      fixture.detectChanges();

      inputElement.focus();
      inputElement.dispatchEvent(new InputEvent('input', { data: '1a23' }));
      fixture.detectChanges();

      ['1', '2', '3', ''].forEach((char, i) => {
        const input = codeInputElement.querySelector(
          `input:nth-child(${i + 1})`,
        ) as HTMLInputElement;
        expect(input.value).toBe(char);
      });
    });
  });

  describe('negative', () => {
    it('should create a basic code input with negative set to false', () => {
      createTestComponent(CodeInputTest1);
      expect(testInstance.codeInputInstance.negative).toBe(false);
    });

    it('should update on negative change', () => {
      createTestComponent(ConfigurableCodeInput);
      expect(testInstance.codeInputInstance.negative).toBe(false);
      expect(codeInputElement).not.toHaveClass('is-negative');

      testInstance.negative = true;
      fixture.detectChanges();
      expect(testInstance.codeInputInstance.negative).toBe(true);
      expect(codeInputElement).toHaveClass('is-negative');

      testInstance.negative = false;
      fixture.detectChanges();
      expect(testInstance.codeInputInstance.negative).toBe(false);
      expect(codeInputElement).not.toHaveClass('is-negative');
    });
  });

  describe('disabled', () => {
    it('should create a basic code input with disabled set to false', () => {
      createTestComponent(CodeInputTest1);
      expect(testInstance.codeInputInstance.disabled).toBe(false);
    });

    it('should update on disabled change', fakeAsync(() => {
      createTestComponent(ConfigurableCodeInput);
      const inputElements = codeInputElement.querySelectorAll('.nx-code-input__field');
      expect(testInstance.codeInputInstance.disabled).toBe(false);
      expect(codeInputElement).not.toHaveClass('is-disabled');

      testInstance.disabled = true;
      fixture.detectChanges();
      flush();

      expect(testInstance.codeInputInstance.disabled).toBe(true);
      expect(codeInputElement).toHaveClass('is-disabled');

      Array.from(inputElements).forEach((inputEl) => {
        expect((inputEl as HTMLElement).getAttribute('disabled')).toBe('');
      });

      testInstance.disabled = false;
      fixture.detectChanges();
      flush();

      expect(testInstance.codeInputInstance.disabled).toBe(false);
      expect(codeInputElement).not.toHaveClass('is-disabled');

      Array.from(inputElements).forEach((inputEl) => {
        expect((inputEl as HTMLElement).getAttribute('disabled')).toBeNull();
      });
    }));

    it('should hide the caret only while disabled', () => {
      createTestComponent(ConfigurableCodeInput);
      expect(getComputedStyle(inputElement).caretColor).not.toBe('rgba(0, 0, 0, 0)');

      testInstance.disabled = true;
      fixture.detectChanges();
      expect(getComputedStyle(inputElement).caretColor).toBe('rgba(0, 0, 0, 0)');

      testInstance.disabled = false;
      fixture.detectChanges();
      expect(getComputedStyle(inputElement).caretColor).not.toBe('rgba(0, 0, 0, 0)');
    });

    it('should update disabled on formGroup update', () => {
      createTestComponent(CodeInputTest1);
      expect(testInstance.codeInputInstance.disabled).toBe(false);

      const form = (testInstance as CodeInputTest1).codeForm;
      form.get('keyCode')!.disable();
      expect(testInstance.codeInputInstance.disabled).toBe(true);

      form.get('keyCode')!.enable();
      expect(testInstance.codeInputInstance.disabled).toBe(false);
    });
  });

  it('should overwrite the default aria labels', () => {
    createTestComponent(OverrideDefaultLabelsCodeInput);
    const inputElements = codeInputElement.querySelectorAll('.nx-code-input__field');

    Array.from(inputElements).forEach((inputEl, index) => {
      expect((inputEl as HTMLElement).getAttribute('aria-label')).toBe(
        `${index + 1} testOf ${inputElements.length}`,
      );
    });
  });

  it('should be possible to override Intl class from parent injector', () => {
    TestBed.resetTestingModule()
      .configureTestingModule({
        imports: [ConfigurableCodeInput],
        providers: [{ provide: NxCodeInputIntl, useClass: MyIntl }],
      })
      .compileComponents();
    createTestComponent(ConfigurableCodeInput);
    const inputElements = codeInputElement.querySelectorAll('.nx-code-input__field');

    Array.from(inputElements).forEach((inputEl, index) => {
      expect((inputEl as HTMLElement).getAttribute('aria-label')).toBe(
        `${index + 1} testOf ${inputElements.length}`,
      );
    });
  });

  describe('a11y', () => {
    it('has no accessibility violations', async () => {
      createTestComponent(CodeInputTest1);
      await expect(fixture.nativeElement).toBeAccessible();
    });

    it('should link error id with aria-descrideby', async () => {
      createTestComponent(CodeInputWithError);
      const errorId = (fixture.componentInstance as CodeInputWithError).error.id;
      const ariaDescrideby = fixture.nativeElement
        .querySelector('.nx-code-input')
        ?.getAttribute('aria-describedby');
      expect(ariaDescrideby).toBe(errorId);
    });

    it('should set the default group aria labels', () => {
      createTestComponent(CodeInputTest1);

      expect(codeInputElement.getAttribute('aria-label')).toBe('Enter Key');
    });

    it('should overwrite the default group aria labels', () => {
      createTestComponent(OverrideDefaultLabelsCodeInput);

      expect(codeInputElement.getAttribute('aria-label')).toBe('Test');
    });
  });
});

@Component({
  selector: 'test-code-input-test1',
  template: `
    <form class="nx-code-input-demo-form" [formGroup]="codeForm" (ngSubmit)="onSubmit()">
      <nx-code-input [length]="4" convertTo="upper" formControlName="keyCode"></nx-code-input>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxCodeInputModule, FormsModule, ReactiveFormsModule],
})
class CodeInputTest1 extends CodeInputTest {
  inputValue = '';
  codeForm: FormGroup = new FormGroup({
    keyCode: new FormControl(this.inputValue, {
      validators: [Validators.required, Validators.pattern('[A-Z]+'), Validators.minLength(4)],
      updateOn: 'submit',
    }),
  });
}

@Component({
  selector: 'test-code-input-test2',
  template: `
    <form
      class="nx-code-input-demo-form"
      #form2="ngForm"
      [formGroup]="codeForm2"
      (ngSubmit)="onSubmit()"
    >
      <nx-code-input formControlName="keyCode2"></nx-code-input>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxCodeInputModule, FormsModule, ReactiveFormsModule],
})
class CodeInputTest2 extends CodeInputTest {
  inputValue2 = '';
  codeForm2: FormGroup = new FormGroup({
    keyCode2: new FormControl(this.inputValue2, {
      validators: [Validators.required, Validators.minLength(6)],
      updateOn: 'blur',
    }),
  });
}

@Component({
  selector: 'test-code-input-test3',
  template: `
    <form
      class="nx-code-input-demo-form"
      #form3="ngForm"
      [formGroup]="codeForm3"
      (ngSubmit)="onSubmit()"
    >
      <nx-code-input formControlName="keyCode3"></nx-code-input>
      <button nxButton="primary small" id="submit-button">Submit</button>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NxCodeInputModule, FormsModule, ReactiveFormsModule],
})
class CodeInputTest3 extends CodeInputTest {
  inputValue3 = '';
  codeForm3: FormGroup = new FormGroup({
    keyCode3: new FormControl(this.inputValue3, {
      validators: [Validators.required, Validators.minLength(6)],
      updateOn: 'blur',
    }),
  });
}

@Component({
  selector: 'test-number-code-input',
  template: `<nx-code-input [length]="4" type="number"></nx-code-input>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NxCodeInputModule, FormsModule, ReactiveFormsModule],
})
class NumberCodeInput extends CodeInputTest {}

@Component({
  selector: 'test-configurable-code-input',
  template: `<nx-code-input
    [negative]="negative"
    [disabled]="disabled"
    [length]="4"
    [tabindex]="tabindex"
    [type]="type"
    [inputMode]="inputMode"
    [digitsOnly]="digitsOnly"
  >
  </nx-code-input>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxCodeInputModule, FormsModule, ReactiveFormsModule],
})
class ConfigurableCodeInput extends CodeInputTest {}

@Component({
  selector: 'test-override-default-labels-code-input',
  template: `<nx-code-input [length]="4"></nx-code-input>`,
  providers: [{ provide: NxCodeInputIntl, useClass: MyIntl }],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxCodeInputModule, FormsModule, ReactiveFormsModule],
})
class OverrideDefaultLabelsCodeInput extends CodeInputTest {}

@Component({
  selector: 'test-code-input-with-error',
  template: `<nx-code-input [length]="4" type="number"><nx-error>error</nx-error></nx-code-input>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NxCodeInputModule, FormsModule, ReactiveFormsModule, NxErrorComponent],
})
class CodeInputWithError extends CodeInputTest {
  @ViewChild(NxErrorComponent)
  error!: NxErrorComponent;
}
