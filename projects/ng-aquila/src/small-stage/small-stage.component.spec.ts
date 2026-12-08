import { ALLIANZ_ONE } from '@allianz/ng-aquila/config/allianz-one/token';
import { NX_GRID_TYPE } from '@allianz/ng-aquila/grid-type';
import {
  ChangeDetectionStrategy,
  Component,
  DebugElement,
  Directive,
  signal,
  Type,
  ViewChild,
} from '@angular/core';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import {
  NxSmallStageAppearance,
  NxSmallStageComponent,
  SMALL_STAGE_DEFAULT_OPTIONS,
} from './small-stage.component';
import { NxSmallStageModule } from './small-stage.module';

@Directive({ standalone: true })
abstract class SmallStageTest {
  @ViewChild(NxSmallStageComponent)
  smallStageInstance!: NxSmallStageComponent;
}

describe('NxSmallStageComponent', () => {
  let fixture: ComponentFixture<SmallStageTest>;
  let testInstance: SmallStageTest;
  let smallStageInstance: NxSmallStageComponent;
  let smallStageDebugElement: DebugElement;

  const createTestComponent = (component: Type<SmallStageTest>) => {
    fixture = TestBed.createComponent(component);
    fixture.detectChanges();
    testInstance = fixture.componentInstance;
    smallStageInstance = testInstance.smallStageInstance;
    smallStageDebugElement = fixture.debugElement.query(By.directive(NxSmallStageComponent));
  };

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [
        NxSmallStageModule,
        BasicSmallStage,
        SmallTextSmallStage,
        ExpertSmallStage,
        ColorSchemeSmallStage,
        ConfigurableSmallStage,
      ],
    }).compileComponents();
  }));

  it('creates the small stage', waitForAsync(() => {
    createTestComponent(BasicSmallStage);
    expect(smallStageInstance).toBeTruthy();
  }));

  describe('basic', () => {
    it('renders the start image', () => {
      createTestComponent(BasicSmallStage);
      const image = smallStageDebugElement.nativeElement.querySelector(
        '.image-start nx-small-stage-image',
      );
      expect(image).not.toBeNull();
    });

    it('renders the end image', () => {
      createTestComponent(BasicSmallStage);
      const image = smallStageDebugElement.nativeElement.querySelector(
        '.image-end nx-small-stage-image',
      );
      expect(image).not.toBeNull();
    });

    it('renders the bottom image', () => {
      createTestComponent(BasicSmallStage);
      const image = smallStageDebugElement.nativeElement.querySelector(
        '.image-bottom nx-small-stage-image',
      );
      expect(image).not.toBeNull();
    });

    it('renders the header', () => {
      createTestComponent(BasicSmallStage);
      const header = smallStageDebugElement.nativeElement.querySelector('.header span');
      expect(header.textContent).toBe('Header');
    });
  });

  describe('appearance', () => {
    it('has default appearance', () => {
      createTestComponent(BasicSmallStage);
      expect(smallStageInstance.appearance).toBe('default');
    });

    it('has expert appearance', () => {
      createTestComponent(ExpertSmallStage);
      expect(smallStageInstance.appearance).toBe('expert');
      expect(smallStageDebugElement.nativeElement).toHaveClass('is-expert');
    });

    it('has expert appearance by default with A1', () => {
      TestBed.configureTestingModule({
        providers: [{ provide: ALLIANZ_ONE, useValue: { enabled: signal(true) } }],
      });
      createTestComponent(BasicSmallStage);
      expect(smallStageInstance.appearance).toBe('expert');
      expect(smallStageDebugElement.nativeElement).toHaveClass('is-expert');
    });

    it('prefers the default options over the A1 default', () => {
      TestBed.configureTestingModule({
        providers: [
          { provide: ALLIANZ_ONE, useValue: { enabled: signal(true) } },
          { provide: SMALL_STAGE_DEFAULT_OPTIONS, useValue: { appearance: 'default' } },
        ],
      });
      createTestComponent(BasicSmallStage);
      expect(smallStageDebugElement.nativeElement).not.toHaveClass('is-expert');
    });

    it('follows A1 when it is toggled at runtime', () => {
      const enabled = signal(false);
      TestBed.configureTestingModule({
        providers: [{ provide: ALLIANZ_ONE, useValue: { enabled } }],
      });
      createTestComponent(BasicSmallStage);
      expect(smallStageDebugElement.nativeElement).not.toHaveClass('is-expert');

      enabled.set(true);
      fixture.detectChanges();
      expect(smallStageDebugElement.nativeElement).toHaveClass('is-expert');
    });

    it('follows the appearance input when it changes at runtime', () => {
      createTestComponent(ConfigurableSmallStage);
      expect(smallStageDebugElement.nativeElement).toHaveClass('is-expert');

      (testInstance as ConfigurableSmallStage).appearance = 'default';
      fixture.detectChanges();
      expect(smallStageDebugElement.nativeElement).not.toHaveClass('is-expert');
    });
  });

  describe('maxWidthContent', () => {
    it('limits the width by default', () => {
      createTestComponent(BasicSmallStage);
      expect(smallStageDebugElement.nativeElement).toHaveClass('max-width');
    });

    it('does not limit the width with the functional grid', () => {
      TestBed.configureTestingModule({
        providers: [{ provide: NX_GRID_TYPE, useValue: signal('functional') }],
      });
      createTestComponent(BasicSmallStage);
      expect(smallStageDebugElement.nativeElement).not.toHaveClass('max-width');
    });

    it('prefers the default options over the functional grid', () => {
      TestBed.configureTestingModule({
        providers: [
          { provide: NX_GRID_TYPE, useValue: signal('functional') },
          { provide: SMALL_STAGE_DEFAULT_OPTIONS, useValue: { maxWidthContent: true } },
        ],
      });
      createTestComponent(BasicSmallStage);
      expect(smallStageDebugElement.nativeElement).toHaveClass('max-width');
    });
  });

  describe('narrow', () => {
    it('has no small text by default', () => {
      createTestComponent(BasicSmallStage);
      expect(smallStageInstance.narrow).toBe(false);
    });

    it('has narrow content', () => {
      createTestComponent(SmallTextSmallStage);
      expect(smallStageInstance.narrow).toBe(true);
      expect(smallStageDebugElement.nativeElement).toHaveClass('is-narrow');
    });
  });

  describe('colorScheme', () => {
    it('has default colorScheme', () => {
      createTestComponent(BasicSmallStage);
      expect(smallStageDebugElement.nativeElement).not.toHaveClass('is-emphasis');
    });

    it('has emphasis class when colorScheme is emphasis', () => {
      createTestComponent(ColorSchemeSmallStage);
      expect(smallStageDebugElement.nativeElement).toHaveClass('is-emphasis');
    });
  });

  describe('a11y', () => {
    it('has no accessibility violations', async () => {
      createTestComponent(BasicSmallStage);
      await expect(fixture.nativeElement).toBeAccessible();
    });
  });
});

@Component({
  selector: 'test-basic-small-stage',
  template: `
    <nx-small-stage>
      <span nxSmallStageHeader>Header</span>
      <nx-small-stage-image nxSmallStageImageStart src="foo"></nx-small-stage-image>
      text
      <nx-small-stage-image nxSmallStageImageEnd src="bar"></nx-small-stage-image>
      <nx-small-stage-image nxSmallStageImageBottom src="baz"></nx-small-stage-image>
    </nx-small-stage>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxSmallStageModule],
})
class BasicSmallStage extends SmallStageTest {}

@Component({
  selector: 'test-expert-small-stage',
  template: `
    <nx-small-stage appearance="expert">
      <span nxSmallStageHeader>Header</span>
      <nx-small-stage-image nxSmallStageImageStart src="foo"></nx-small-stage-image>
      text
      <nx-small-stage-image nxSmallStageImageEnd src="bar"></nx-small-stage-image>
    </nx-small-stage>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxSmallStageModule],
})
class ExpertSmallStage extends SmallStageTest {}

@Component({
  selector: 'test-small-text-small-stage',
  template: `
    <nx-small-stage narrow>
      <span nxSmallStageHeader>Header</span>
      <nx-small-stage-image nxSmallStageImageStart src="foo"></nx-small-stage-image>
      text
      <nx-small-stage-image nxSmallStageImageEnd src="bar"></nx-small-stage-image>
    </nx-small-stage>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxSmallStageModule],
})
class SmallTextSmallStage extends SmallStageTest {}

@Component({
  selector: 'test-color-scheme-small-stage',
  template: ` <nx-small-stage colorScheme="emphasis"> text </nx-small-stage> `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxSmallStageModule],
})
class ColorSchemeSmallStage extends SmallStageTest {}

@Component({
  selector: 'test-configurable-small-stage',
  template: ` <nx-small-stage [appearance]="appearance"> text </nx-small-stage> `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxSmallStageModule],
})
class ConfigurableSmallStage extends SmallStageTest {
  appearance: NxSmallStageAppearance = 'expert';
}
