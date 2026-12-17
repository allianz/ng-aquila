import { NxAutocompleteModule } from '@allianz/ng-aquila/autocomplete';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  provideNgReflectAttributes,
  Type,
  ViewChild,
} from '@angular/core';
import { ComponentFixture, fakeAsync, TestBed, waitForAsync } from '@angular/core/testing';

import { NxPageSearchComponent } from './page-search.component';
import { NxPageSearchModule } from './page-search.module';

describe('NxPageSearchComponent', () => {
  let fixture: ComponentFixture<PageSearchTestComponent>;
  let testInstance: PageSearchTestComponent;

  function createTestComponent(component: Type<PageSearchTestComponent>) {
    fixture = TestBed.createComponent(component);
    fixture.detectChanges();
    testInstance = fixture.componentInstance;
  }

  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  it('warns that it is deprecated', () => {
    createTestComponent(PageSearchSimpleComponent);
    expect(console.warn).toHaveBeenCalledWith(
      'The page search component is deprecated and will be deleted in v23. Please use nxInput or nxAutocomplete inside an nx-formfield instead.',
    );
  });

  it('should project the content', fakeAsync(() => {
    createTestComponent(PageSearchSimpleComponent);
    const input = fixture.nativeElement.querySelector('input');
    expect(input).toBeTruthy();
  }));

  it('should display the button in default', fakeAsync(() => {
    createTestComponent(PageSearchSimpleComponent);
    const button = fixture.nativeElement.querySelector('button');
    expect(button).toBeTruthy();
  }));

  it('should hide the button if requested', fakeAsync(() => {
    createTestComponent(PageSearchHideButtonComponent);
    const button = fixture.nativeElement.querySelector('button');
    expect(button).toBeFalsy();
  }));

  it('should dispatch the click event', fakeAsync(() => {
    createTestComponent(PageSearchSimpleComponent);
    const button = fixture.nativeElement.querySelector('button');
    vi.spyOn(testInstance.pageSearch.buttonClick, 'emit').mockReturnValue(undefined);
    button.click();
    expect(testInstance.pageSearch.buttonClick.emit).toHaveBeenCalled();
  }));

  describe('programmatic change', () => {
    it('should update on buttonLabel change', () => {
      createTestComponent(PageSearchSimpleComponent);
      testInstance.pageSearch.buttonLabel = 'Custom label';
      fixture.detectChanges();
      const button = fixture.nativeElement.querySelector('button');
      expect(button.textContent.trim()).toBe('Custom label');
    });

    it('should update on hideSearchButton change', () => {
      createTestComponent(PageSearchSimpleComponent);
      testInstance.pageSearch.hideSearchButton = true;
      fixture.detectChanges();
      const button = fixture.nativeElement.querySelector('button');
      expect(button).toBeFalsy();
    });

    it('should update on buttonLayout change', () => {
      createTestComponent(PageSearchSimpleComponent);
      testInstance.pageSearch.buttonLayout = '6,6,6,2';
      fixture.detectChanges();
      const wrapper = fixture.nativeElement.querySelector('.nx-pagesearch__actions');
      expect(wrapper.getAttribute('ng-reflect-col')).toBe('6,6,6,2');
    });

    it('should update on _contentLayout change', () => {
      createTestComponent(PageSearchSimpleComponent);
      testInstance.pageSearch.contentLayout = '6,6,6,2';
      fixture.detectChanges();
      const wrapper = fixture.nativeElement.querySelector('.nx-pagesearch--content');
      expect(wrapper.getAttribute('ng-reflect-col')).toBe('6,6,6,2');
    });
  });

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [
        NxPageSearchModule,
        NxAutocompleteModule,
        PageSearchSimpleComponent,
        PageSearchHideButtonComponent,
      ],
      providers: [provideNgReflectAttributes()],
    }).compileComponents();
  }));
});

@Directive({ standalone: true })
class PageSearchTestComponent {
  @ViewChild(NxPageSearchComponent)
  pageSearch!: NxPageSearchComponent;
}

@Component({
  selector: 'test-page-search-simple-component',
  template: `
    <nx-page-search buttonLabel="Search">
      <input />
    </nx-page-search>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxPageSearchModule, NxAutocompleteModule],
})
class PageSearchSimpleComponent extends PageSearchTestComponent {}

@Component({
  selector: 'test-page-search-hide-button-component',
  template: `
    <nx-page-search buttonLabel="Search" [hideSearchButton]="true">
      <input />
    </nx-page-search>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxPageSearchModule, NxAutocompleteModule],
})
class PageSearchHideButtonComponent extends PageSearchTestComponent {}
