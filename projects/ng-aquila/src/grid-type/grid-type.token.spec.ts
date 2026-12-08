import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import {
  LAYOUT_DEFAULT_OPTIONS,
  NX_GRID_TYPE,
  NxGridType,
  provideGridType,
} from './grid-type.token';

describe(provideGridType.name, () => {
  it('should provide a fixed grid type', () => {
    TestBed.configureTestingModule({ providers: [provideGridType('functional')] });
    expect(TestBed.inject(NX_GRID_TYPE)()).toBe('functional');
  });

  it('should follow a provided signal', () => {
    const gridType = signal<NxGridType>('default');
    TestBed.configureTestingModule({ providers: [provideGridType(gridType)] });
    const provided = TestBed.inject(NX_GRID_TYPE);
    expect(provided()).toBe('default');

    gridType.set('functional');
    expect(provided()).toBe('functional');
  });
});

describe('NX_GRID_TYPE', () => {
  it("should default to 'default'", () => {
    expect(TestBed.inject(NX_GRID_TYPE)()).toBe('default');
  });

  it('should fall back to the deprecated LAYOUT_DEFAULT_OPTIONS', () => {
    const appearance = signal<NxGridType>('functional');
    TestBed.configureTestingModule({
      // eslint-disable-next-line @typescript-eslint/no-deprecated
      providers: [{ provide: LAYOUT_DEFAULT_OPTIONS, useValue: { appearance } }],
    });
    expect(TestBed.inject(NX_GRID_TYPE)()).toBe('functional');
  });

  it('should prefer a provided grid type over LAYOUT_DEFAULT_OPTIONS', () => {
    TestBed.configureTestingModule({
      providers: [
        provideGridType('default'),
        // eslint-disable-next-line @typescript-eslint/no-deprecated
        { provide: LAYOUT_DEFAULT_OPTIONS, useValue: { appearance: signal('functional') } },
      ],
    });
    expect(TestBed.inject(NX_GRID_TYPE)()).toBe('default');
  });
});
