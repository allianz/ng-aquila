import { StyleLoaderService } from '@allianz/ng-aquila/utils/style-loader';
import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { GridStylesLoaderComponent } from './grid-styles-loader.component';
import { LAYOUT_DEFAULT_OPTIONS, NX_GRID_TYPE, NxGridType } from './grid-type.token';

const hasFunctionalRule = () =>
  Array.from(document.querySelectorAll('style')).some((s) =>
    s.textContent?.includes('nx-grid-styles-loader.nx-grid--functional'),
  );

describe(GridStylesLoaderComponent.name, () => {
  const loaderElement = () => {
    const elements = document.documentElement.querySelectorAll('nx-grid-styles-loader');
    expect(elements.length).toBe(1);
    return elements[0];
  };

  const whenStable = () => TestBed.inject(ApplicationRef).whenStable();

  async function load() {
    TestBed.inject(StyleLoaderService).loadStyles(GridStylesLoaderComponent);
    await whenStable();
  }

  it('should not switch to the functional grid without a grid type', async () => {
    await load();
    expect(loaderElement()).not.toHaveClass('nx-grid--functional');
    expect(hasFunctionalRule()).toBe(false);
  });

  it('should follow the provided grid type', async () => {
    const gridType = signal<NxGridType>('functional');
    TestBed.configureTestingModule({ providers: [{ provide: NX_GRID_TYPE, useValue: gridType }] });
    await load();
    expect(loaderElement()).toHaveClass('nx-grid--functional');
    expect(hasFunctionalRule()).toBe(true);

    gridType.set('default');
    await whenStable();
    expect(loaderElement()).not.toHaveClass('nx-grid--functional');
    expect(hasFunctionalRule()).toBe(false);
  });

  it('should follow the deprecated LAYOUT_DEFAULT_OPTIONS without a grid type', async () => {
    const appearance = signal<NxGridType>('functional');
    TestBed.configureTestingModule({
      // eslint-disable-next-line @typescript-eslint/no-deprecated
      providers: [{ provide: LAYOUT_DEFAULT_OPTIONS, useValue: { appearance } }],
    });
    await load();
    expect(loaderElement()).toHaveClass('nx-grid--functional');

    appearance.set('default');
    await whenStable();
    expect(loaderElement()).not.toHaveClass('nx-grid--functional');
  });
});
