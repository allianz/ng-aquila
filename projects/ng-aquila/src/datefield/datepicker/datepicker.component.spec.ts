import { NxDatefieldDirective } from '@allianz/ng-aquila/datefield';
import { NxFormfieldModule } from '@allianz/ng-aquila/formfield';
import { NxInputModule } from '@allianz/ng-aquila/input';
import { NxMomentDateModule } from '@allianz/ng-aquila/moment-date-adapter';
import { NX_SURFACE, NxSurface } from '@allianz/ng-aquila/surface';
import { Direction, Directionality } from '@angular/cdk/bidi';
import { OverlayContainer } from '@angular/cdk/overlay';
import { _getFocusedElementPierceShadowDom } from '@angular/cdk/platform';
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  ViewChild,
  ViewEncapsulation,
} from '@angular/core';
import { ComponentFixture, fakeAsync, flush, inject, TestBed } from '@angular/core/testing';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { JAN } from '../../cdk-test-utils';
import { NxNativeDateModule } from '../adapter/index';
import { NxDatefieldModule } from '../datefield.module';
import { NX_DATEPICKER_SCROLL_STRATEGY, NxDatepickerComponent } from './datepicker.component';

describe('NxDatepicker', () => {
  const SUPPORTS_INTL = typeof Intl !== 'undefined';

  // Creates a test component fixture.
  function createComponent(
    component: any,
    imports: any[] = [],
    providers: any[] = [],
  ): ComponentFixture<any> {
    TestBed.configureTestingModule({
      imports: [
        FormsModule,
        NxDatefieldModule,
        NxFormfieldModule,
        NxInputModule,
        ReactiveFormsModule,
        ...imports,
        component,
      ],
      providers,
    }).compileComponents();

    return TestBed.createComponent(component);
  }

  function fakeDirectionalityFactory(
    dir: Direction,
    activeEmitter = false,
  ): [Partial<Directionality>, EventEmitter<Direction>] {
    const changeEmitter = new EventEmitter<Direction>();
    const fakeDirectionality = {
      value: dir,
      change: changeEmitter,
    };
    if (!activeEmitter) {
      changeEmitter.complete();
    }
    return [fakeDirectionality, changeEmitter];
  }

  afterEach(inject([OverlayContainer], (container: OverlayContainer) => {
    container.ngOnDestroy();
  }));

  describe('with NxNativeDateModule', () => {
    describe('standard datepicker', () => {
      let fixture: ComponentFixture<StandardDatepicker>;
      let testComponent: StandardDatepicker;

      function compileTestComponent(providers: any[] = []) {
        fixture = createComponent(StandardDatepicker, [NxNativeDateModule], providers);
        fixture.detectChanges();

        testComponent = fixture.componentInstance;
      }

      afterEach(fakeAsync(() => {
        testComponent?.datepicker.close();
        fixture?.detectChanges();
        flush();
      }));

      it('should initialize with correct value shown in input', () => {
        compileTestComponent();
        if (SUPPORTS_INTL) {
          expect(fixture.nativeElement.querySelector('input').value).toBe('1/1/2020');
        }
      });

      it('enables the scroll strategy after the calendar has rendered', fakeAsync(() => {
        const calendarRenderedOnEnable: boolean[] = [];
        const scrollStrategy = () => ({
          attach: () => {},
          enable: () =>
            calendarRenderedOnEnable.push(!!document.querySelector('.nx-calendar-body-cell')),
          disable: () => {},
        });
        compileTestComponent([
          { provide: NX_DATEPICKER_SCROLL_STRATEGY, useValue: scrollStrategy },
        ]);

        for (let i = 0; i < 2; i++) {
          testComponent.datepicker.open();
          fixture.detectChanges();
          flush();
          testComponent.datepicker.close();
          fixture.detectChanges();
          flush();
        }

        expect(calendarRenderedOnEnable).toEqual([true, true]);
      }));

      it('can be closed when the calendar throws while rendering', fakeAsync(() => {
        compileTestComponent();
        testComponent.datepicker.dateFilter = () => {
          throw new Error('dateFilter error');
        };

        expect(() => testComponent.datepicker.open()).toThrowError('dateFilter error');
        expect(testComponent.datepicker.opened).toBe(true);

        (document.querySelector('.cdk-overlay-backdrop') as HTMLElement).click();
        flush();

        expect(testComponent.datepicker.opened).toBe(false);
        expect(document.querySelector('.cdk-overlay-backdrop')).toBeNull();
      }));

      describe('popup direction', () => {
        it('is initialized with ltr by default', fakeAsync(() => {
          compileTestComponent();
          testComponent.datepicker.open();
          fixture.detectChanges();
          flush();

          const direction = (testComponent.datepicker as any)._popupRef.getDirection();
          expect(direction).toBe('ltr');
        }));

        it('is initialized with rtl if provided', fakeAsync(() => {
          const [fakeDirectionality] = fakeDirectionalityFactory('rtl');
          compileTestComponent([{ provide: Directionality, useValue: fakeDirectionality }]);
          testComponent.datepicker.open();
          fixture.detectChanges();
          flush();

          const direction = (testComponent.datepicker as any)._popupRef.getDirection();
          expect(direction).toBe('rtl');
        }));
      });

      it('does not leak an ancestor surface into the popup content', fakeAsync(() => {
        const surfaceFixture = createComponent(SurfaceStandardDatepicker, [NxNativeDateModule]);
        surfaceFixture.detectChanges();
        const surfaceTestComponent: SurfaceStandardDatepicker = surfaceFixture.componentInstance;

        surfaceTestComponent.datepicker.open();
        surfaceFixture.detectChanges();
        flush();

        const popupComponentRef = (surfaceTestComponent.datepicker as any)._popupComponentRef;
        expect(popupComponentRef.injector.get(NX_SURFACE)).toBeUndefined();

        surfaceTestComponent.datepicker.close();
        surfaceFixture.detectChanges();
        flush();
      }));

      describe('when ancestor directionality changes', () => {
        it('closes datepicker popup and removes ref', fakeAsync(() => {
          const [fakeDirectionality, changeEmitter] = fakeDirectionalityFactory('ltr', true);
          compileTestComponent([{ provide: Directionality, useValue: fakeDirectionality }]);
          testComponent.datepicker.open();
          vi.spyOn(testComponent.datepicker, 'close').mockReturnValue(undefined);
          fixture.detectChanges();
          flush();
          changeEmitter.emit('rtl');

          expect(testComponent.datepicker.close).toHaveBeenCalledTimes(1);
          expect((testComponent.datepicker as any)._popupRef).toBeNull();
          changeEmitter.complete();
        }));
      });
    });
  });
});

describe('NxDatepicker with ShadowDom encapsulation', () => {
  let fixture: ComponentFixture<ShadowDomDatefield>;

  it('should restore focus to the toggle button after closing the datepicker with keyboard', fakeAsync(() => {
    fixture = TestBed.createComponent(ShadowDomDatefield);
    fixture.detectChanges();
    const shadowRoot = fixture.nativeElement.shadowRoot;
    const toggleButton = shadowRoot.querySelector(
      'nx-datepicker-toggle button',
    ) as HTMLButtonElement;

    toggleButton.focus();
    toggleButton.click();
    fixture.detectChanges();

    const datepicker = document.body.querySelector('nx-datepicker-content') as HTMLElement;
    datepicker.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();

    expect(_getFocusedElementPierceShadowDom()).toBe(toggleButton);
  }));
});

@Component({
  selector: 'test-standard-datepicker',
  template: `
    <input nxDatefield [datepicker]="d" [value]="date" />
    <nx-datepicker #d [disabled]="disabled" [opened]="opened"></nx-datepicker>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxDatefieldModule, NxFormfieldModule, NxInputModule, FormsModule, ReactiveFormsModule],
})
class StandardDatepicker {
  opened = false;
  touch = false;
  disabled = false;
  date: Date | null = new Date(2020, JAN, 1);
  @ViewChild('d')
  datepicker!: NxDatepickerComponent<Date>;
  @ViewChild(NxDatefieldDirective)
  datepickerInput!: NxDatefieldDirective<Date>;
}

@Component({
  selector: 'test-surface-standard-datepicker',
  template: `
    <div nxSurface="attention">
      <input nxDatefield [datepicker]="d" [value]="date" />
      <nx-datepicker #d></nx-datepicker>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    NxDatefieldModule,
    NxFormfieldModule,
    NxInputModule,
    FormsModule,
    ReactiveFormsModule,
    NxSurface,
  ],
})
class SurfaceStandardDatepicker {
  date: Date | null = new Date(2020, JAN, 1);
  @ViewChild('d')
  datepicker!: NxDatepickerComponent<Date>;
}

@Component({
  selector: 'test-shadow-dom-datefield',
  imports: [
    NxDatefieldModule,
    NxMomentDateModule,
    NxInputModule,
    FormsModule,
    ReactiveFormsModule,
    NxFormfieldModule,
  ],
  template: `
    <nx-formfield label="Birthday">
      <input nxDatefield nxInput [datepicker]="myDatepicker" />
      <span nxFormfieldHint>MM/DD/YYYY</span>

      <nx-datepicker-toggle [for]="myDatepicker" nxFormfieldSuffix></nx-datepicker-toggle>
      <nx-datepicker #myDatepicker></nx-datepicker>
    </nx-formfield>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  encapsulation: ViewEncapsulation.ShadowDom,
})
class ShadowDomDatefield {}
