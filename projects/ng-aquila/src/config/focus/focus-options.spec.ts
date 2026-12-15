import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { NX_FOCUS_OPTIONS, NxFocusAlwaysVisible, provideNxFocusOptions } from './focus-options';

@Component({
  selector: 'nx-focus-always-visible-host',
  template: '',
  hostDirectives: [NxFocusAlwaysVisible],
})
class FocusAlwaysVisibleHost {}

describe('provideNxFocusOptions', () => {
  it('provides a fixed value as a signal', () => {
    TestBed.configureTestingModule({ providers: [provideNxFocusOptions({ alwaysVisible: true })] });

    expect(TestBed.inject(NX_FOCUS_OPTIONS).alwaysVisible()).toBe(true);
  });

  it('passes a signal through', () => {
    const alwaysVisible = signal(false);
    TestBed.configureTestingModule({ providers: [provideNxFocusOptions({ alwaysVisible })] });

    alwaysVisible.set(true);

    expect(TestBed.inject(NX_FOCUS_OPTIONS).alwaysVisible()).toBe(true);
  });
});

describe('NxFocusAlwaysVisible', () => {
  function hostClassList() {
    const fixture = TestBed.createComponent(FocusAlwaysVisibleHost);
    fixture.detectChanges();
    return { fixture, classList: (fixture.nativeElement as HTMLElement).classList };
  }

  it('does not set the class without focus options', () => {
    expect(hostClassList().classList.contains('nx-focus-always-visible')).toBe(false);
  });

  it('follows the focus options', () => {
    const alwaysVisible = signal(true);
    TestBed.configureTestingModule({ providers: [provideNxFocusOptions({ alwaysVisible })] });
    const { fixture, classList } = hostClassList();
    expect(classList.contains('nx-focus-always-visible')).toBe(true);

    alwaysVisible.set(false);
    fixture.detectChanges();

    expect(classList.contains('nx-focus-always-visible')).toBe(false);
  });
});
