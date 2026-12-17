import { NxGridModule } from '@allianz/ng-aquila/grid';
import {
  ChangeDetectionStrategy,
  Component,
  DebugElement,
  Directive,
  Type,
  ViewChild,
} from '@angular/core';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { NxColComponent } from './col.component';

@Directive({ standalone: true })
abstract class DirectiveTest {
  @ViewChild(NxColComponent)
  column!: NxColComponent;
}

describe('NxColDirective', () => {
  let fixture: ComponentFixture<DirectiveTest>;
  let testInstance: DirectiveTest;

  function createTestComponent(component: Type<DirectiveTest>) {
    fixture = TestBed.createComponent(component);
    fixture.detectChanges();
    testInstance = fixture.componentInstance;
  }

  function getClassesCreated(component: Type<DirectiveTest>, input: string): DebugElement {
    createTestComponent(component);
    return fixture.debugElement.query(By.css(input));
  }

  function getColumn(index = 0): HTMLElement {
    const column = fixture.debugElement.queryAll(By.directive(NxColComponent))[index];
    return column?.nativeElement;
  }

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [
        NxGridModule,
        BasicTestNxColFourInputs,
        BasicTestNxColTwoInputs,
        BasicTestNxColTrheeInputs,
        BasicTestNxColOneInputs,
        BasicTestNxColEmptyInputs,
        BasicTestNxColClassTest,
        BasicTestNxOrderInputs,
        BasicTestColAlignSelf,
        BasicTestColOrder,
        OffsetTest,
        OffsetTestTwoInputs,
        OffsetTestThreeInputs,
        OffsetTestFourInputs,
        OffsetTestFourInputsWithZero,
        DynamicTest,
        ColWithoutLayout,
        ColWithoutRow,
        ConditionalCol,
      ],
    }).compileComponents();
  }));

  it('should test with input cols 8,3,5,7', () => {
    expect(
      getClassesCreated(
        BasicTestNxColFourInputs,
        '.nx-grid__column-8.nx-grid__column-small-3.' +
          'nx-grid__column-medium-5.nx-grid__column-large-7.nx-grid__column-xlarge-7.nx-grid__column-2xlarge-7.nx-grid__column-3xlarge-7',
      ),
    ).not.toBeNull();
  });

  it('should test with input cols 7,2', () => {
    expect(
      getClassesCreated(
        BasicTestNxColTwoInputs,
        '.nx-grid__column-7.nx-grid__column-small-2' +
          '.nx-grid__column-medium-2.nx-grid__column-large-2.nx-grid__column-xlarge-2.nx-grid__column-2xlarge-2.nx-grid__column-3xlarge-2',
      ),
    ).not.toBeNull();
  });

  it('should test with input cols 7,3,4', () => {
    expect(
      getClassesCreated(
        BasicTestNxColTrheeInputs,
        '.nx-grid__column-7.nx-grid__column-small-3.' +
          'nx-grid__column-medium-4.nx-grid__column-large-4.nx-grid__column-xlarge-4.nx-grid__column-2xlarge-4.nx-grid__column-3xlarge-4',
      ),
    ).not.toBeNull();
  });

  it('should test with input cols 10', () => {
    expect(getClassesCreated(BasicTestNxColOneInputs, '.nx-grid__column-10')).not.toBeNull();
  });

  it('should grow if nxCol value is empty', () => {
    createTestComponent(BasicTestNxColEmptyInputs);
    const col = getColumn();
    const style = getComputedStyle(col);

    expect(style.flexGrow).toBe('1');
  });

  it('should test with class="test"', () => {
    expect(getClassesCreated(BasicTestNxColClassTest, '.nx-grid__column-10.test')).not.toBeNull();
  });

  it('should test order directive', () => {
    expect(
      getClassesCreated(
        BasicTestNxOrderInputs,
        '.nx-grid__column-10.nx-flex-first.nx-flex-small-first.nx-flex-medium-last.nx-flex-large-first',
      ),
    ).not.toBeNull();
  });

  it('should test with input row and rowAlignItems (alignSelf="start")', () => {
    expect(
      getClassesCreated(
        BasicTestColAlignSelf,
        '.nx-align-self-small-start.nx-align-self-medium-start.nx-align-self-large-start',
      ),
    ).not.toBeNull();
  });

  it('should test with input row and rowAlignItems (colOrder="first")', () => {
    expect(
      getClassesCreated(
        BasicTestColOrder,
        '.nx-flex-first.nx-flex-small-first.' +
          'nx-flex-medium-first.nx-flex-large-first.nx-flex-xlarge-first.nx-flex-2xlarge-first.nx-flex-3xlarge-first',
      ),
    ).not.toBeNull();
  });

  it('should print console warning in dev mode when row is missing', () => {
    vi.spyOn(console, 'warn').mockReturnValue(undefined);
    createTestComponent(ColWithoutRow);
    expect(console.warn).toHaveBeenCalledWith(
      'NxColComponent: no nxRow found. Please make sure to use the nxCol directive within an element with the nxRow component.',
    );
  });

  it('should not print console warning when ngIf is used on col', () => {
    vi.spyOn(console, 'warn').mockReturnValue(undefined);
    createTestComponent(ConditionalCol);
    expect(console.warn).not.toHaveBeenCalled();
  });

  describe('colOffset', () => {
    it('should test with 9', () => {
      createTestComponent(OffsetTest);
      const col = getColumn();
      const expected = ['nx-grid--offset-9', 'nx-grid__column-10'];
      expected.forEach((className) => {
        expect(col).toHaveClass(className);
      });
    });

    it('should test with 9,6', () => {
      createTestComponent(OffsetTestTwoInputs);
      const col = getColumn();
      const expected = [
        'nx-grid--offset-2xlarge-6',
        'nx-grid--offset-3xlarge-6',
        'nx-grid--offset-9',
        'nx-grid--offset-large-6',
        'nx-grid--offset-medium-6',
        'nx-grid--offset-small-6',
        'nx-grid--offset-xlarge-6',
        'nx-grid__column-10',
      ];
      expected.forEach((className) => {
        expect(col).toHaveClass(className);
      });
    });

    it('should test with 9,6,5', () => {
      createTestComponent(OffsetTestThreeInputs);
      const col = getColumn();
      const expected = [
        'nx-grid--offset-2xlarge-5',
        'nx-grid--offset-3xlarge-5',
        'nx-grid--offset-9',
        'nx-grid--offset-large-5',
        'nx-grid--offset-medium-5',
        'nx-grid--offset-small-6',
        'nx-grid--offset-xlarge-5',
        'nx-grid__column-10',
      ];
      expected.forEach((className) => {
        expect(col).toHaveClass(className);
      });
    });

    it('should test with 9,6,5,3', () => {
      createTestComponent(OffsetTestFourInputs);
      const col = getColumn();
      const expected = [
        'nx-grid--offset-2xlarge-3',
        'nx-grid--offset-3xlarge-3',
        'nx-grid--offset-9',
        'nx-grid--offset-large-3',
        'nx-grid--offset-medium-5',
        'nx-grid--offset-small-6',
        'nx-grid--offset-xlarge-3',
        'nx-grid__column-10',
      ];
      expected.forEach((className) => {
        expect(col).toHaveClass(className);
      });
    });

    it('should test with 9,6,5,0', () => {
      createTestComponent(OffsetTestFourInputsWithZero);
      const col = getColumn();
      const expected = [
        'nx-grid--offset-2xlarge-0',
        'nx-grid--offset-3xlarge-0',
        'nx-grid--offset-9',
        'nx-grid--offset-large-0',
        'nx-grid--offset-medium-5',
        'nx-grid--offset-small-6',
        'nx-grid--offset-xlarge-0',
        'nx-grid__column-10',
      ];
      expected.forEach((className) => {
        expect(col).toHaveClass(className);
      });
    });
  });

  it('should not fail when no nxLayout is present', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(() => {
      createTestComponent(ColWithoutLayout);
    }).not.toThrow();
    expect(warn).toHaveBeenCalledWith(
      'NxRowComponent: missing NxLayoutComponent in the parent component hierarchy. Please add a <div nxLayout> element around the rows. This might become an error in the future.',
    );
  });

  describe('dynamic inputs', () => {
    it('should update all inputs', () => {
      createTestComponent(DynamicTest);
      const test = testInstance as DynamicTest;
      const col = getColumn();
      const expected = [
        'nx-align-self-2xlarge-start',
        'nx-align-self-3xlarge-start',
        'nx-align-self-large-start',
        'nx-align-self-medium-start',
        'nx-align-self-small-start',
        'nx-align-self-start',
        'nx-align-self-xlarge-start',
        'nx-flex-2xlarge-first',
        'nx-flex-3xlarge-first',
        'nx-flex-first',
        'nx-flex-large-first',
        'nx-flex-medium-first',
        'nx-flex-small-first',
        'nx-flex-xlarge-first',
        'nx-grid--offset-2',
        'nx-grid__column-10',
      ];
      expected.forEach((className) => {
        expect(col).toHaveClass(className);
      });

      test.cols = '3';
      test.offset = '4';
      test.order = 'last';
      test.alignSelf = 'stretch';
      fixture.detectChanges();

      const expectedUpdate = [
        'nx-align-self-2xlarge-stretch',
        'nx-align-self-3xlarge-stretch',
        'nx-align-self-large-stretch',
        'nx-align-self-medium-stretch',
        'nx-align-self-small-stretch',
        'nx-align-self-stretch',
        'nx-align-self-xlarge-stretch',
        'nx-flex-2xlarge-last',
        'nx-flex-3xlarge-last',
        'nx-flex-large-last',
        'nx-flex-last',
        'nx-flex-medium-last',
        'nx-flex-small-last',
        'nx-flex-xlarge-last',
        'nx-grid--offset-4',
        'nx-grid__column-3',
      ];
      expectedUpdate.forEach((className) => {
        expect(col).toHaveClass(className);
      });
    });
  });
});

@Component({
  selector: 'test-basic-test-nx-col-four-inputs',
  template: `<div nxLayout="grid">
    <div nxRow="row"><div nxCol="8,3,5,7"></div></div>
  </div>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxGridModule],
})
class BasicTestNxColFourInputs extends DirectiveTest {}

@Component({
  selector: 'test-basic-test-nx-col-two-inputs',
  template: `<div nxLayout="grid">
    <div nxRow="row"><div nxCol="7,2"></div></div>
  </div>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxGridModule],
})
class BasicTestNxColTwoInputs extends DirectiveTest {}

@Component({
  selector: 'test-basic-test-nx-col-trhee-inputs',
  template: `<div nxLayout="grid">
    <div nxRow="row"><div nxCol="7,3,4"></div></div>
  </div>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxGridModule],
})
class BasicTestNxColTrheeInputs extends DirectiveTest {}

@Component({
  selector: 'test-basic-test-nx-col-one-inputs',
  template: `<div nxLayout="grid">
    <div nxRow="row"><div nxCol="10"></div></div>
  </div>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxGridModule],
})
class BasicTestNxColOneInputs extends DirectiveTest {}

@Component({
  selector: 'test-basic-test-nx-col-empty-inputs',
  template: `<div nxLayout="grid">
    <div nxRow="row"><div nxCol=""></div></div>
  </div>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxGridModule],
})
class BasicTestNxColEmptyInputs extends DirectiveTest {}

@Component({
  selector: 'test-basic-test-nx-col-class-test',
  template: `<div nxLayout="grid">
    <div nxRow="row"><div nxCol="10" class="test"></div></div>
  </div>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxGridModule],
})
class BasicTestNxColClassTest extends DirectiveTest {}

@Component({
  selector: 'test-basic-test-nx-order-inputs',
  template: `<div nxLayout="grid">
    <div nxRow="row">
      <div nxCol="10" colOrder="first,first,last,first">Hello World 1</div>
    </div>
  </div>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxGridModule],
})
class BasicTestNxOrderInputs extends DirectiveTest {}

@Component({
  selector: 'test-basic-test-col-align-self',
  template: `<div nxLayout="grid">
    <div nxRow="row">
      <div nxCol="10" alignSelf="start">Hello World 1</div>
    </div>
  </div>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxGridModule],
})
class BasicTestColAlignSelf extends DirectiveTest {}

@Component({
  selector: 'test-basic-test-col-order',
  template: `<div nxLayout="grid">
    <div nxRow="row">
      <div nxCol="10" colOrder="first">Hello World 1</div>
    </div>
  </div>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxGridModule],
})
class BasicTestColOrder extends DirectiveTest {}

@Component({
  selector: 'test-offset-test',
  template: `<div nxLayout="grid">
    <div nxRow="row"><div nxCol="10" colOffset="9">Hello World 1</div></div>
  </div>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxGridModule],
})
class OffsetTest extends DirectiveTest {}

@Component({
  selector: 'test-offset-test-two-inputs',
  template: `<div nxLayout="grid">
    <div nxRow="row"><div nxCol="10" colOffset="9,6">Hello World 1</div></div>
  </div>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxGridModule],
})
class OffsetTestTwoInputs extends DirectiveTest {}

@Component({
  selector: 'test-offset-test-three-inputs',
  template: `<div nxLayout="grid">
    <div nxRow="row">
      <div nxCol="10" colOffset="9,6,5">Hello World 1</div>
    </div>
  </div>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxGridModule],
})
class OffsetTestThreeInputs extends DirectiveTest {}

@Component({
  selector: 'test-offset-test-four-inputs',
  template: `<div nxLayout="grid">
    <div nxRow="row">
      <div nxCol="10" colOffset="9,6,5,3">Hello World 1</div>
    </div>
  </div>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxGridModule],
})
class OffsetTestFourInputs extends DirectiveTest {}

@Component({
  selector: 'test-offset-test-four-inputs-with-zero',
  template: `<div nxLayout="grid">
    <div nxRow="row">
      <div nxCol="10" colOffset="9,6,5,0">Hello World 1</div>
    </div>
  </div>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxGridModule],
})
class OffsetTestFourInputsWithZero extends DirectiveTest {}

@Component({
  selector: 'test-dynamic-test',
  template: `<div nxLayout="grid">
    <div nxRow="row">
      <div [nxCol]="cols" [colOrder]="order" [colOffset]="offset" [alignSelf]="alignSelf">
        Hello World
      </div>
    </div>
  </div>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxGridModule],
})
class DynamicTest extends DirectiveTest {
  cols = '10';
  order = 'first';
  offset = '2';
  alignSelf = 'start';
}

@Component({
  selector: 'test-col-without-layout',
  template: `
    <div nxRow="row">
      <div nxCol="12">Hello World</div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxGridModule],
})
class ColWithoutLayout extends DirectiveTest {}

@Component({
  selector: 'test-col-without-row',
  template: `
    <div nxLayout="grid">
      <div nxCol="12">Hello World</div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxGridModule],
})
class ColWithoutRow extends DirectiveTest {}

@Component({
  selector: 'test-conditional-col',
  template: `
    <div nxLayout="grid">
      <div nxRow>
        @if (true) {
          <div nxCol="12">Hello World</div>
        }
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxGridModule],
})
class ConditionalCol extends DirectiveTest {}
