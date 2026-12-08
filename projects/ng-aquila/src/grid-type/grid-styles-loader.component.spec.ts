import { StyleLoaderService } from '@allianz/ng-aquila/utils/style-loader';
import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { GridStylesLoaderComponent } from './grid-styles-loader.component';
import { LAYOUT_DEFAULT_OPTIONS, NX_GRID_TYPE, NxGridType } from './grid-type.token';

describe(GridStylesLoaderComponent.name, () => {
  const loaderElement = () => {
    const elements = document.documentElement.querySelectorAll('nx-grid-styles-loader');
    expect(elements.length).toBe(1);
    return elements[0];
  };

  function load() {
    TestBed.inject(StyleLoaderService).loadStyles(GridStylesLoaderComponent);
    TestBed.inject(ApplicationRef).tick();
  }

  it('should not switch to the functional grid without a grid type', () => {
    load();
    expect(loaderElement()).not.toHaveClass('nx-grid--functional');
  });

  it('should follow the provided grid type', () => {
    const gridType = signal<NxGridType>('functional');
    TestBed.configureTestingModule({ providers: [{ provide: NX_GRID_TYPE, useValue: gridType }] });
    load();
    expect(loaderElement()).toHaveClass('nx-grid--functional');

    gridType.set('default');
    TestBed.inject(ApplicationRef).tick();
    expect(loaderElement()).not.toHaveClass('nx-grid--functional');
  });

  it('should follow the deprecated LAYOUT_DEFAULT_OPTIONS without a grid type', () => {
    const appearance = signal<NxGridType>('functional');
    TestBed.configureTestingModule({
      // eslint-disable-next-line @typescript-eslint/no-deprecated
      providers: [{ provide: LAYOUT_DEFAULT_OPTIONS, useValue: { appearance } }],
    });
    load();
    expect(loaderElement()).toHaveClass('nx-grid--functional');

    appearance.set('default');
    TestBed.inject(ApplicationRef).tick();
    expect(loaderElement()).not.toHaveClass('nx-grid--functional');
  });
});
