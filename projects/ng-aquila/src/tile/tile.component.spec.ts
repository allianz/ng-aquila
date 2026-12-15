import { NxErrorComponent, NxLabelComponent } from '@allianz/ng-aquila/base';
import { NxIconModule } from '@allianz/ng-aquila/icon';
import { NxAbstractControl } from '@allianz/ng-aquila/shared';
import { NxSurface, NxSurfaceType } from '@allianz/ng-aquila/surface';
import { NxTileGroupComponent } from '@allianz/ng-aquila/tile';
import { ChangeDetectionStrategy, Component, inputBinding, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { By } from '@angular/platform-browser';

import { NxTileComponent } from './tile.component';
import { NxTileHintDirective, NxTileLabelDirective } from './tile-content.directive';
import { NxTileSelectionMode } from './tile-group.component';

@Component({
  selector: 'test-tile-test-component',
  template: `<nx-tile-group
    [disabled]="groupDisabled()"
    [readonly]="groupReadonly()"
    [selectionMode]="groupSelectionMode()"
    [(value)]="groupValue"
  >
    @for (tile of tiles(); track tile.value) {
      <nx-tile
        [label]="tile.label"
        [hint]="tile.hint ?? null"
        [icon]="tile.icon"
        [disabled]="disabled()"
        [readonly]="readonly()"
        [value]="tile.value"
      />
    }
  </nx-tile-group>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxTileComponent, NxTileGroupComponent, NxIconModule],
})
class TileTestComponent {
  group = viewChild.required<NxTileGroupComponent>(NxTileGroupComponent);
  tiles = signal([
    { value: 'tile1', label: 'First Tile', hint: 'First hint', icon: 'product-auto' },
    { value: 'tile2', label: 'Second Tile', hint: 'Second hint', icon: '' },
    { value: 'tile3', label: 'Third Tile', icon: 'product-health' },
  ]);
  disabled = signal(false);
  readonly = signal(false);
  groupDisabled = signal(false);
  groupReadonly = signal(false);
  groupSelectionMode = signal<NxTileSelectionMode>('single');
  groupValue = signal<string[] | string | null>(null);
}

@Component({
  selector: 'test-tile-reactive-forms-test-component',
  template: `<nx-tile-group [formControl]="tileControl" [selectionMode]="selectionMode()">
    @for (tile of tiles(); track tile.value) {
      <nx-tile
        [label]="tile.label"
        [hint]="tile.hint ?? null"
        [icon]="tile.icon"
        [value]="tile.value"
      />
    }
    <nx-error>This is an error</nx-error>
  </nx-tile-group>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    NxTileComponent,
    NxTileGroupComponent,
    NxIconModule,
    ReactiveFormsModule,
    NxErrorComponent,
  ],
})
class TileReactiveFormsTestComponent {
  group = viewChild.required<NxTileGroupComponent>(NxTileGroupComponent);
  tileControl = new FormControl();
  selectionMode = signal<NxTileSelectionMode>('single');
  tiles = signal([
    { value: 'tile1', label: 'First Tile', hint: 'First hint', icon: 'product-auto' },
    { value: 'tile2', label: 'Second Tile', hint: 'Second hint', icon: '' },
    { value: 'tile3', label: 'Third Tile', icon: 'product-health' },
  ]);
}

@Component({
  selector: 'test-tile-content-projection-test-component',
  template: `
    <nx-tile-group>
      <nx-tile icon="product-car" value="tile1">
        <nxTileLabel>Tile<br />label</nxTileLabel>
        <nxTileHint>Tile <b>hint</b></nxTileHint>
      </nx-tile>
    </nx-tile-group>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxTileGroupComponent, NxTileComponent, NxTileLabelDirective, NxTileHintDirective],
})
class TileContentProjectionTestComponent {}

@Component({
  selector: 'test-tile-group-aria-labelled-by-test-component',
  template: `
    <nx-tile-group [ariaLabelledBy]="ariaLabelledBy()">
      <nx-label>Choose an option</nx-label>
      <nx-tile value="tile1" label="First Tile" />
      <nx-tile value="tile2" label="Second Tile" />
    </nx-tile-group>
  `,
  imports: [NxTileGroupComponent, NxTileComponent, NxLabelComponent],
})
class TileGroupAriaLabelledByTestComponent {
  ariaLabelledBy = signal<string | null>(null);
  group = viewChild.required(NxTileGroupComponent);
}

@Component({
  selector: 'test-tile-group-with-label-hint',
  template: `
    <nx-tile-group>
      <nx-label [hint]="hint()">Pick a product</nx-label>
      <nx-tile label="First Tile" value="tile1" />
    </nx-tile-group>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxTileGroupComponent, NxTileComponent, NxLabelComponent],
})
class TileGroupWithLabelHintTestComponent {
  hint = signal<string | undefined>(undefined);
}

@Component({
  selector: 'test-tile-inverse-test-component',
  template: `<div [nxSurface]="surface()">
    <nx-tile-group [inverse]="inverse()" [selectionMode]="selectionMode()">
      <nx-tile label="First Tile" value="tile1" />
    </nx-tile-group>
  </div>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxTileComponent, NxTileGroupComponent, NxSurface],
})
class TileInverseTestComponent {
  surface = signal<NxSurfaceType>('default');
  inverse = signal<boolean | undefined>(undefined);
  selectionMode = signal<NxTileSelectionMode>('single');
}

describe('NxTileComponent', () => {
  let fixture: ComponentFixture<any>;
  let testInstance: any;
  let tileInstances: NxTileComponent[];

  function createComponent<T>(component: new () => T): {
    fixture: ComponentFixture<T>;
    testInstance: T;
    tileInstances: NxTileComponent[];
  } {
    const testFixture = TestBed.createComponent(component);
    testFixture.detectChanges();
    const instance = testFixture.componentInstance;
    const tiles = testFixture.debugElement
      .queryAll(By.directive(NxTileComponent))
      .map((debugElement) => debugElement.componentInstance);

    return {
      fixture: testFixture,
      testInstance: instance,
      tileInstances: tiles,
    };
  }

  function getInputElements(): HTMLInputElement[] {
    return fixture.nativeElement.querySelectorAll('input.nx-tile__input');
  }

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [
        TileTestComponent,
        TileReactiveFormsTestComponent,
        TileGroupAriaLabelledByTestComponent,
        TileInverseTestComponent,
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    ({ fixture, testInstance, tileInstances } = createComponent(TileTestComponent));
  });

  it('should select tile and update group value for single select', () => {
    testInstance.groupSelectionMode.set('single');
    testInstance.groupValue.set('');
    fixture.detectChanges();
    const inputElements = getInputElements();
    expect(inputElements.length).toBeGreaterThan(0);
    inputElements[1].click();
    fixture.detectChanges();
    expect(testInstance.groupValue()).toBe('tile2');
    expect(tileInstances[1].selected()).toBe(true);
    expect(tileInstances[0].selected()).toBe(false);
  });

  it('should select tile and update group value for multi select', () => {
    testInstance.groupSelectionMode.set('multi');
    testInstance.groupValue.set([]);
    fixture.detectChanges();
    const inputElements = getInputElements();
    inputElements[0].click();
    fixture.detectChanges();
    inputElements[2].click();
    fixture.detectChanges();
    expect(Array.isArray(testInstance.groupValue())).toBe(true);
    expect(testInstance.groupValue()).toContain('tile1');
    expect(testInstance.groupValue()).toContain('tile3');
    inputElements[2].click();
    fixture.detectChanges();
    expect(testInstance.groupValue()).not.toContain('tile3');
  });

  it('should not select tile or update value when readonly', () => {
    testInstance.readonly.set(true);
    testInstance.groupValue.set(null);
    fixture.detectChanges();
    const inputElements = getInputElements();
    inputElements[0].click();
    fixture.detectChanges();
    expect(testInstance.groupValue()).toBeNull();
    expect(tileInstances[0].selected()).toBe(false);
    expect(inputElements[0].checked).toBe(false);
  });

  it('should make all tiles readonly when the group is readonly', () => {
    testInstance.groupReadonly.set(true);
    testInstance.groupValue.set(null);
    fixture.detectChanges();
    const inputElements = getInputElements();
    inputElements[0].click();
    fixture.detectChanges();
    expect(testInstance.group().readonly()).toBe(true);
    expect(testInstance.groupValue()).toBeNull();
    expect(inputElements[0].checked).toBe(false);
    tileInstances.forEach((tile) => expect(tile.readonly()).toBe(true));
    fixture.nativeElement
      .querySelectorAll('nx-tile')
      .forEach((tile: HTMLElement) => expect(tile).toHaveClass('is-readonly'));
  });

  it('should set readonly programmatically with NxAbstractControl', () => {
    testInstance.groupValue.set(null);
    fixture.detectChanges();
    fixture.debugElement
      .query(By.directive(NxTileGroupComponent))
      .injector.get(NxAbstractControl)
      .setReadonly(true);
    fixture.detectChanges();
    const inputElements = getInputElements();
    inputElements[0].click();
    fixture.detectChanges();
    expect(testInstance.groupValue()).toBeNull();
    expect(inputElements[0].checked).toBe(false);
    expect(tileInstances[0].readonly()).toBe(true);
    expect(fixture.nativeElement.querySelector('nx-tile')).toHaveClass('is-readonly');
  });

  it('should not select tile or update value when disabled', () => {
    testInstance.disabled.set(true);
    testInstance.groupValue.set(null);
    fixture.detectChanges();
    const inputElements = getInputElements();
    inputElements[0].click();
    fixture.detectChanges();
    expect(testInstance.groupValue()).toBeNull();
    expect(tileInstances[0].selected()).toBe(false);
  });

  it('should update selected state when group value changes', () => {
    testInstance.groupSelectionMode.set('single');
    testInstance.groupValue.set('tile3');
    fixture.detectChanges();
    const inputElements = getInputElements();
    expect(inputElements[2].checked).toBe(true);
    expect(tileInstances[2].selected()).toBe(true);
    testInstance.groupValue.set('tile1');
    fixture.detectChanges();
    expect(inputElements[0].checked).toBe(true);
    expect(tileInstances[0].selected()).toBe(true);
  });

  describe('Angular forms integration', () => {
    beforeEach(() => {
      ({ fixture, testInstance, tileInstances } = createComponent(TileReactiveFormsTestComponent));
    });

    it('should sync form control value with tile selection in single mode', () => {
      testInstance.selectionMode.set('single');
      testInstance.tileControl.setValue('tile2');
      fixture.detectChanges();

      expect(tileInstances[1].selected()).toBe(true);
      expect(tileInstances[0].selected()).toBe(false);
      expect(tileInstances[2].selected()).toBe(false);
    });

    it('should sync form control value with tile selection in multi mode', () => {
      testInstance.selectionMode.set('multi');
      testInstance.tileControl.setValue(['tile1', 'tile3']);
      fixture.detectChanges();

      expect(tileInstances[0].selected()).toBe(true);
      expect(tileInstances[1].selected()).toBe(false);
      expect(tileInstances[2].selected()).toBe(true);
    });

    it('should update form control when tiles are clicked in single mode', () => {
      testInstance.selectionMode.set('single');
      fixture.detectChanges();

      const inputElements = getInputElements();
      inputElements[1].click();
      fixture.detectChanges();

      expect(testInstance.tileControl.value).toBe('tile2');
    });

    it('should update form control when tiles are clicked in multi mode', () => {
      testInstance.selectionMode.set('multi');
      testInstance.tileControl.setValue([]);
      fixture.detectChanges();

      const inputElements = getInputElements();
      inputElements[0].click();
      fixture.detectChanges();
      inputElements[2].click();
      fixture.detectChanges();

      expect(testInstance.tileControl.value).toEqual(['tile1', 'tile3']);
    });

    it('should disable tiles when form control is disabled', () => {
      testInstance.tileControl.disable();
      fixture.detectChanges();

      tileInstances.forEach((tile) => {
        expect(tile.disabled()).toBe(true);
      });

      const inputElements = getInputElements();
      inputElements.forEach((input) => {
        expect(input.disabled).toBe(true);
      });
    });

    it('should enable tiles when form control is enabled', () => {
      testInstance.tileControl.disable();
      fixture.detectChanges();
      testInstance.tileControl.enable();
      fixture.detectChanges();

      tileInstances.forEach((tile) => {
        expect(tile.disabled()).toBe(false);
      });

      const inputElements = getInputElements();
      inputElements.forEach((input) => {
        expect(input.disabled).toBe(false);
      });
    });

    it('should not update form control when disabled tiles are clicked', () => {
      testInstance.tileControl.disable();
      fixture.detectChanges();

      const inputElements = getInputElements();
      inputElements[0].click();
      fixture.detectChanges();

      expect(testInstance.tileControl.value).toBeNull();
    });

    it('should mark form control as touched when tile is clicked', () => {
      const inputElements = getInputElements();
      expect(testInstance.tileControl.touched).toBe(false);

      inputElements[0].click();
      inputElements[0].focus();
      inputElements[0].blur();
      fixture.detectChanges();

      expect(testInstance.tileControl.touched).toBe(true);
    });

    it('should work with form validation', () => {
      testInstance.tileControl.setValidators([Validators.required]);
      testInstance.tileControl.updateValueAndValidity();

      expect(testInstance.tileControl.invalid).toBe(true);
      expect(testInstance.tileControl.errors?.['required']).toBe(true);

      const inputElements = getInputElements();
      inputElements[0].click();
      fixture.detectChanges();

      expect(testInstance.tileControl.valid).toBe(true);
      expect(testInstance.tileControl.errors).toBeNull();
    });

    it('should reset selection when form control value is set to null', () => {
      testInstance.tileControl.setValue('tile2');
      fixture.detectChanges();
      expect(tileInstances[1].selected()).toBe(true);

      testInstance.tileControl.setValue(null);
      fixture.detectChanges();

      tileInstances.forEach((tile) => {
        expect(tile.selected()).toBe(false);
      });
    });

    it('should handle form control value changes programmatically in multi mode', () => {
      testInstance.selectionMode.set('multi');
      testInstance.tileControl.setValue(['tile1']);
      fixture.detectChanges();

      expect(tileInstances[0].selected()).toBe(true);
      expect(tileInstances[1].selected()).toBe(false);

      testInstance.tileControl.setValue(['tile1', 'tile2']);
      fixture.detectChanges();

      expect(tileInstances[0].selected()).toBe(true);
      expect(tileInstances[1].selected()).toBe(true);
      expect(tileInstances[2].selected()).toBe(false);
    });
  });

  describe('a11y', () => {
    describe('it should have no violations', () => {
      it('with single select', async () => {
        await expect(fixture.nativeElement).toBeAccessible();
      });

      it('with multi select', async () => {
        testInstance.groupSelectionMode.set('multi');
        fixture.detectChanges();
        await expect(fixture.nativeElement).toBeAccessible();
      });

      it('preselected tile', async () => {
        testInstance.groupSelectionMode.set('single');
        testInstance.groupValue.set('tile2');
        fixture.detectChanges();
        await expect(fixture.nativeElement).toBeAccessible();
      });

      it('disabled', async () => {
        testInstance.disabled.set(true);
        fixture.detectChanges();
        await expect(fixture.nativeElement).toBeAccessible();
      });

      it('readonly', async () => {
        testInstance.readonly.set(true);
        fixture.detectChanges();
        await expect(fixture.nativeElement).toBeAccessible();
      });
    });

    it('should have aria-describedby with hint', () => {
      const tile = tileInstances[0];
      fixture.detectChanges();
      expect(tile.ariaDescribedBy()).toContain(`${tile.id}-hint`);
      expect(tile.ariaDescribedBy()).toBeTruthy();
    });

    it('should not have aria-describedby', () => {
      const tile = tileInstances[0];
      (testInstance as TileTestComponent).tiles.update((tiles) => {
        tiles[0].hint = '';
        return tiles;
      });
      fixture.detectChanges();
      expect(tile.ariaDescribedBy()).toBeFalsy();
    });

    it('should describe the group with the projected label hint', () => {
      ({ fixture, testInstance } = createComponent(TileGroupWithLabelHintTestComponent));
      const groupElement = fixture.debugElement.query(By.directive(NxTileGroupComponent));

      expect(groupElement.nativeElement.getAttribute('aria-describedby')).toBeNull();

      (testInstance as TileGroupWithLabelHintTestComponent).hint.set('Only one choice');
      fixture.detectChanges();

      const hintId = fixture.nativeElement.querySelector('.nx-label__hint').id;

      expect(groupElement.nativeElement.getAttribute('aria-describedby')).toBe(hintId);
    });

    it('should have aria-describedby with error message', () => {
      ({ fixture, testInstance, tileInstances } = createComponent(TileReactiveFormsTestComponent));
      testInstance.tileControl.markAsTouched();
      testInstance.tileControl.updateValueAndValidity();
      testInstance.tileControl.setErrors({ required: true });
      fixture.detectChanges();
      const error = fixture.debugElement.query(By.directive(NxErrorComponent));
      // the group should have the error id
      const groupElement = fixture.debugElement.query(By.directive(NxTileGroupComponent));
      expect(groupElement.nativeElement.getAttribute('aria-describedby')).toContain(
        error.componentInstance.id,
      );
      const tile = tileInstances[0];
      // the individual tiles should have the error id AND still the hint id
      expect(tile.ariaDescribedBy()).toContain(error.componentInstance.id);
      expect(tile.ariaDescribedBy()).toContain(`${tile.id}-hint`);
    });

    it('should have aria-labelledby with the projected nx-label id', () => {
      ({ fixture, testInstance } = createComponent(TileGroupAriaLabelledByTestComponent));

      const groupElement = fixture.debugElement.query(By.directive(NxTileGroupComponent));
      const labelId = fixture.nativeElement.querySelector('.nx-label__content')?.id;

      expect(groupElement.nativeElement.getAttribute('aria-labelledby')).toBe(labelId);
    });

    it('should merge ariaLabelledBy with the projected nx-label id', () => {
      ({ fixture, testInstance } = createComponent(TileGroupAriaLabelledByTestComponent));
      (testInstance as TileGroupAriaLabelledByTestComponent).ariaLabelledBy.set('external-label');
      fixture.detectChanges();

      const groupElement = fixture.debugElement.query(By.directive(NxTileGroupComponent));
      const labelId = fixture.nativeElement.querySelector('.nx-label__content')?.id;

      expect(groupElement.nativeElement.getAttribute('aria-labelledby')).toBe(
        `external-label ${labelId}`,
      );
    });

    it('should not have aria-labelledby when neither is set', () => {
      ({ fixture, testInstance } = createComponent(TileTestComponent));

      const groupElement = fixture.debugElement.query(By.directive(NxTileGroupComponent));

      expect(groupElement.nativeElement.getAttribute('aria-labelledby')).toBeNull();
    });

    it('should have aria-labelledby with only the ariaLabelledBy value when no nx-label is projected', () => {
      fixture = TestBed.createComponent(NxTileGroupComponent, {
        bindings: [inputBinding('ariaLabelledBy', () => 'external-label')],
      });
      fixture.detectChanges();

      expect(fixture.nativeElement.getAttribute('aria-labelledby')).toBe('external-label');
    });
  });

  describe('focus', () => {
    it('keeps the tile focused while its label holds focus', () => {
      ({ fixture } = createComponent(TileTestComponent));
      const tile: HTMLElement = fixture.nativeElement.querySelector('nx-tile');
      tile.querySelector('label')!.focus();
      expect(tile.classList).toContain('cdk-focused');
    });

    it('does not make the label of a disabled tile focusable', () => {
      ({ fixture, testInstance } = createComponent(TileTestComponent));
      testInstance.disabled.set(true);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('label').hasAttribute('tabindex')).toBe(false);
    });
  });

  describe('content projection', () => {
    it('should project content for tile label and hint', () => {
      ({ fixture, testInstance, tileInstances } = createComponent(
        TileContentProjectionTestComponent,
      ));

      expect(
        fixture.debugElement.query(By.css('.nx-tile__label')).nativeElement.innerHTML.trim(),
      ).toContain('Tile<br>label');
      expect(
        fixture.debugElement.query(By.css('.nx-tile__hint')).nativeElement.innerHTML.trim(),
      ).toContain('Tile <b>hint</b>');
    });

    it('should have aria-describedby with projected hint', () => {
      ({ fixture, testInstance, tileInstances } = createComponent(
        TileContentProjectionTestComponent,
      ));

      const tile = tileInstances[0];
      expect(tile.ariaDescribedBy()).toContain(`${tile.id}-hint`);
    });
  });

  describe('inverse', () => {
    let inverseFixture: ComponentFixture<TileInverseTestComponent>;

    function groupClasses(): DOMTokenList {
      return inverseFixture.debugElement.query(By.directive(NxTileGroupComponent)).nativeElement
        .classList;
    }

    function tileClasses(): DOMTokenList {
      return inverseFixture.debugElement.query(By.directive(NxTileComponent)).nativeElement
        .classList;
    }

    function setSurface(surface: NxSurfaceType): void {
      inverseFixture.componentInstance.surface.set(surface);
      inverseFixture.detectChanges();
    }

    beforeEach(() => {
      inverseFixture = TestBed.createComponent(TileInverseTestComponent);
      inverseFixture.detectChanges();
    });

    it('is not inverse on the default surface', () => {
      expect(groupClasses().contains('is-inverse')).toBe(false);
      expect(tileClasses().contains('is-inverse')).toBe(false);
    });

    it('goes inverse on the attention and accent-attention surfaces', () => {
      for (const surface of ['attention', 'accent-attention'] as NxSurfaceType[]) {
        setSurface(surface);

        expect(groupClasses().contains('is-inverse')).toBe(true);
        expect(tileClasses().contains('is-inverse')).toBe(true);
      }
    });

    it('does not go inverse on the emphasis surface', () => {
      setSurface('emphasis');

      expect(groupClasses().contains('is-inverse')).toBe(false);
      expect(tileClasses().contains('is-inverse')).toBe(false);
    });

    it('goes inverse from the input without any surface', () => {
      inverseFixture.componentInstance.inverse.set(true);
      inverseFixture.detectChanges();

      expect(groupClasses().contains('is-inverse')).toBe(true);
      expect(tileClasses().contains('is-inverse')).toBe(true);
    });

    it('lets an explicit inverse="false" win over the surface', () => {
      inverseFixture.componentInstance.inverse.set(false);
      setSurface('attention');

      expect(groupClasses().contains('is-inverse')).toBe(false);
      expect(tileClasses().contains('is-inverse')).toBe(false);
    });

    // Both indicators pick their inverse colors up from a host class, so forwarding is what makes
    // the inverse SCSS apply at all — in either selection mode.
    for (const [mode, selector] of [
      ['single', 'nx-radio-indicator'],
      ['multi', 'nx-checkbox-indicator'],
    ] as const) {
      it(`forwards inverse to the ${mode}-select indicator`, () => {
        inverseFixture.componentInstance.selectionMode.set(mode);
        inverseFixture.detectChanges();

        const indicator = () =>
          inverseFixture.debugElement.query(By.css(selector)).nativeElement as HTMLElement;

        expect(indicator().classList.contains('inverse')).toBe(false);

        setSurface('attention');

        expect(indicator().classList.contains('inverse')).toBe(true);
      });
    }
  });
});
