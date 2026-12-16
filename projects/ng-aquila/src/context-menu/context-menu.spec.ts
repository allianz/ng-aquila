import { NxButtonComponent, NxButtonModule } from '@allianz/ng-aquila/button';
import { NxCheckboxModule } from '@allianz/ng-aquila/checkbox';
import { NxIconComponent, NxIconModule } from '@allianz/ng-aquila/icon';
import { fakeScrollStrategyFunction } from '@allianz/ng-aquila/utils';
import { FocusMonitor } from '@angular/cdk/a11y';
import { Direction, Directionality } from '@angular/cdk/bidi';
import {
  DOWN_ARROW,
  END,
  ENTER,
  ESCAPE,
  HOME,
  LEFT_ARROW,
  RIGHT_ARROW,
  SPACE,
  TAB,
} from '@angular/cdk/keycodes';
import { OverlayContainer, ScrollStrategy } from '@angular/cdk/overlay';
import { _getFocusedElementPierceShadowDom } from '@angular/cdk/platform';
import { ScrollDispatcher } from '@angular/cdk/scrolling';
import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  ElementRef,
  EventEmitter,
  Inject,
  NgZone,
  QueryList,
  Type,
  ViewChild,
  ViewChildren,
  ViewEncapsulation,
} from '@angular/core';
import { ComponentFixture, fakeAsync, flush, inject, TestBed, tick } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { Subject } from 'rxjs';

import {
  createKeyboardEvent,
  createMouseEvent,
  dispatchFakeEvent,
  dispatchKeyboardEvent,
  dispatchMouseEvent,
} from '../cdk-test-utils';
import {
  MENU_PANEL_OFFSET_X,
  MENU_PANEL_OFFSET_Y,
  MENU_PANEL_TOP_PADDING,
  NX_CONTEXT_MENU_SCROLL_STRATEGY,
  NxContextMenuComponent,
  NxContextMenuItemComponent,
  NxContextMenuModule,
  NxContextMenuTriggerDirective,
} from './public-api';

@Component({
  selector: 'test-shadow-dom-test-component',
  template: `
    <nx-context-menu #menu="nxContextMenu">
      <button nxContextMenuItem>Settings</button>
      <button nxContextMenuItem>Preferences</button>
    </nx-context-menu>
    <button nxButton="tertiary small" [nxContextMenuTriggerFor]="menu" #trigger>Open</button>
  `,
  encapsulation: ViewEncapsulation.ShadowDom,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxContextMenuModule, NxButtonComponent],
})
class ShadowDomTestComponent {
  @ViewChild('trigger', { static: true, read: ElementRef })
  trigger?: ElementRef<HTMLButtonElement>;
  @ViewChild('menu', { static: true, read: NxContextMenuComponent })
  menu?: NxContextMenuComponent;
}

@Component({
  selector: 'test-unscoped-style',
  template: '',
  styles: '.test-unscoped-style-rule { color: red; }',
  encapsulation: ViewEncapsulation.None,
})
class UnscopedStyleComponent {}

let overlayContainer: OverlayContainer;
let overlayContainerElement: HTMLElement;

function createComponent<T>(component: Type<T>, providers: any[] = []): ComponentFixture<T> {
  TestBed.configureTestingModule({
    imports: [
      NxContextMenuModule,
      NxIconModule,
      NxButtonModule,
      NxCheckboxModule,
      FormsModule,
      CommonModule,
      component,
    ],
    providers,
  }).compileComponents();

  inject([OverlayContainer], (oc: OverlayContainer) => {
    overlayContainer = oc;
    overlayContainerElement = oc.getContainerElement();
  })();

  const fixture = TestBed.createComponent<T>(component);
  fixture.detectChanges();
  return fixture;
}

describe('nxContextMenu destruction tests', () => {
  it('should complete the callback when the menu is destroyed', fakeAsync(() => {
    const fixture = createComponent(SimpleMenu);
    fixture.componentInstance.trigger.openContextMenu();
    const emitCallback = vi.fn().mockName('emit callback');
    const completeCallback = vi.fn().mockName('complete callback');

    fixture.componentInstance.menu.closed.subscribe(emitCallback, null, completeCallback);
    flush();
    fixture.destroy();
    expect(emitCallback).toHaveBeenCalledWith(undefined);
    expect(emitCallback).toHaveBeenCalledTimes(1);
    expect(completeCallback).toHaveBeenCalled();
    flush();
  }));
});

describe('nxContextMenu', () => {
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

  function getContextMenuElement(): HTMLDivElement | null {
    return overlayContainer.getContainerElement().querySelector('.nx-context-menu');
  }

  afterEach(inject([OverlayContainer], (currentOverlayContainer: OverlayContainer) => {
    // Since we're resetting the testing module in some of the tests,
    // we can potentially have multiple overlay containers.
    currentOverlayContainer.ngOnDestroy();
    overlayContainer.ngOnDestroy();
  }));

  it('should open the menu in ShadowDom mode', fakeAsync(() => {
    const fixture = createComponent(ShadowDomTestComponent);
    expect(getContextMenuElement()).toBeNull();
    fixture.componentInstance.trigger!.nativeElement.click();
    fixture.detectChanges();
    flush();
    expect(getContextMenuElement()).toBeTruthy();
    fixture.componentInstance.trigger!.nativeElement.click();
    fixture.detectChanges();
    flush();
    expect(getContextMenuElement()).toBeNull();
  }));

  it('should open the menu as an idempotent operation', fakeAsync(() => {
    const fixture = createComponent(SimpleMenu);
    expect(overlayContainerElement.textContent).toBe('');
    expect(() => {
      fixture.componentInstance.trigger.openContextMenu();
      fixture.componentInstance.trigger.openContextMenu();
      fixture.detectChanges();

      expect(overlayContainerElement.textContent).toContain('Item');
      expect(overlayContainerElement.textContent).toContain('Disabled');
      flush();
    }).not.toThrowError();
  }));

  it('should close the menu when a click occurs outside the menu', fakeAsync(() => {
    const fixture = createComponent(SimpleMenu);
    fixture.componentInstance.trigger.openContextMenu();

    document.body.click();
    fixture.detectChanges();
    tick(500);

    expect(overlayContainerElement.textContent).toBe('');
    flush();
  }));

  it('should restore focus to the root trigger when the menu was opened', fakeAsync(() => {
    const fixture = createComponent(SimpleMenu);
    const triggerEl = fixture.componentInstance.triggerEl.nativeElement;
    dispatchMouseEvent(triggerEl, 'mousedown');
    triggerEl.click();
    fixture.detectChanges();

    expect(overlayContainerElement.querySelector('.nx-context-menu')).toBeTruthy();

    fixture.componentInstance.trigger.closeContextMenu();
    fixture.detectChanges();
    tick(500);

    expect(_getFocusedElementPierceShadowDom()).toBe(triggerEl);
    flush();
  }));

  it('should not apply keyboard focus origin to the first item when opened via mouse click', fakeAsync(() => {
    const fixture = createComponent(SimpleMenu);
    const triggerEl = fixture.componentInstance.triggerEl.nativeElement;

    // Open and close once so items are available for spying.
    dispatchMouseEvent(triggerEl, 'mousedown');
    triggerEl.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    fixture.detectChanges();
    flush();
    fixture.componentInstance.trigger.closeContextMenu();
    fixture.detectChanges();
    tick(500);
    flush();

    // Spy on the first item's focus to track which origins are applied.
    // In a real browser, calling focus() on an already-focused element is a no-op,
    // so a prior focus('keyboard') from FocusKeyManager.setActiveItem() would stick
    // and the subsequent focus('program') would be ignored.
    const focusSpy = vi.spyOn(fixture.componentInstance.items.first, 'focus');

    dispatchMouseEvent(triggerEl, 'mousedown');
    triggerEl.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    fixture.detectChanges();
    flush();

    const origins = vi.mocked(focusSpy).mock.calls.map((args) => args[0]);
    expect(origins).not.toContain('keyboard');
  }));

  it('should apply keyboard focus origin to item when pressing arrow down after opening via mouse', fakeAsync(() => {
    const fixture = createComponent(SimpleMenu);
    const triggerEl = fixture.componentInstance.triggerEl.nativeElement;

    // Open and close once so items are available for spying.
    dispatchMouseEvent(triggerEl, 'mousedown');
    triggerEl.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    fixture.detectChanges();
    flush();
    fixture.componentInstance.trigger.closeContextMenu();
    fixture.detectChanges();
    tick(500);
    flush();

    // Open via mouse again.
    dispatchMouseEvent(triggerEl, 'mousedown');
    triggerEl.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    fixture.detectChanges();
    flush();

    // Spy on the SECOND item's focus after the menu is open.
    const focusSpy = vi.spyOn(fixture.componentInstance.items.get(1)!, 'focus');

    // Press arrow down — this goes through _handleKeydown which now sets origin to 'keyboard'.
    const panel = overlayContainerElement.querySelector('.nx-context-menu');
    dispatchKeyboardEvent(panel!, 'keydown', DOWN_ARROW);
    fixture.detectChanges();
    flush();

    const origins = vi.mocked(focusSpy).mock.calls.map((args) => args[0]);
    expect(origins).toContain('keyboard');
  }));

  it('should scroll the panel to the top on open, when it is scrollable', fakeAsync(() => {
    const fixture = createComponent(SimpleMenu);

    // Add 50 items to make the menu scrollable
    fixture.componentInstance.extraItems = new Array(50).fill('Hello there');
    fixture.detectChanges();

    const triggerEl = fixture.componentInstance.triggerEl.nativeElement;
    dispatchMouseEvent(triggerEl, 'mousedown');
    triggerEl.click();
    fixture.detectChanges();

    // Flush due to the additional tick that is necessary for the FocusMonitor.
    flush();

    expect(overlayContainerElement.querySelector('.nx-context-menu')!.scrollTop).toBe(0);
  }));

  it('should close the menu when pressing ESCAPE', fakeAsync(() => {
    const fixture = createComponent(SimpleMenu);
    fixture.componentInstance.trigger.openContextMenu();

    const panel = overlayContainerElement.querySelector('.nx-context-menu');
    dispatchKeyboardEvent(panel!, 'keydown', ESCAPE);
    fixture.detectChanges();
    tick(500);

    expect(overlayContainerElement.textContent).toBe('');
    flush();
  }));

  it('should not keep the styles of other components after a teardown while open', fakeAsync(() => {
    const fixture = createComponent(SimpleMenu);
    fixture.componentInstance.trigger.openContextMenu();
    fixture.detectChanges();
    flush();
    TestBed.resetTestingModule();

    TestBed.createComponent(UnscopedStyleComponent).destroy();

    const styles = Array.from(document.querySelectorAll('style'));
    expect(styles.some((s) => s.textContent?.includes('.test-unscoped-style-rule'))).toBe(false);
  }));

  it('should not close the menu when pressing ESCAPE with a modifier', fakeAsync(() => {
    const fixture = createComponent(SimpleMenu);
    fixture.componentInstance.trigger.openContextMenu();

    const panel = overlayContainerElement.querySelector('.nx-context-menu');

    const event = createKeyboardEvent('keydown', ESCAPE);
    Object.defineProperty(event, 'altKey', { get: () => true });

    panel!.dispatchEvent(event);
    fixture.detectChanges();
    tick(500);

    expect(overlayContainerElement.textContent).toBeTruthy();
    expect(event.defaultPrevented).toBe(false);
    flush();
  }));

  it('should set the "menu" role on the overlay panel', fakeAsync(() => {
    const fixture = createComponent(SimpleMenu);
    fixture.componentInstance.trigger.openContextMenu();
    fixture.detectChanges();

    const menuPanel = overlayContainerElement.querySelector('.nx-context-menu');

    expect(menuPanel, 'Expected to find a menu panel.').toBeTruthy();

    const role = menuPanel ? menuPanel.getAttribute('role') : '';
    expect(role, 'Expected panel to have the "menu" role.').toBe('menu');
    flush();
  }));

  it('should set the "menuitem" role on the items by default', fakeAsync(() => {
    const fixture = createComponent(SimpleMenu);
    fixture.componentInstance.trigger.openContextMenu();
    fixture.detectChanges();
    tick(500);

    const items = Array.from(overlayContainerElement.querySelectorAll('.nx-context-menu-item'));

    expect(items).not.toHaveLength(0);
    expect(items.every((item) => item.getAttribute('role') === 'menuitem')).toBe(true);
    flush();
  }));

  it('should not throw an error on destroy', fakeAsync(() => {
    const fixture = createComponent(SimpleMenu);
    expect(fixture.destroy.bind(fixture)).not.toThrow();
    flush();
  }));

  it('should be able to extract the menu item text', fakeAsync(() => {
    const fixture = createComponent(SimpleMenu);
    expect(fixture.componentInstance.items.first.getLabel()).toBe('Item');
    flush();
  }));

  it('should filter out non-text nodes when figuring out the label', fakeAsync(() => {
    const fixture = createComponent(SimpleMenu);
    expect(fixture.componentInstance.items.last.getLabel()).toBe('Item with an icon');
    flush();
  }));

  it('should close the menu when using the close scroll strategy', fakeAsync(() => {
    const scrolledSubject = new Subject<void>();
    const fixture = createComponent(SimpleMenu, [
      {
        provide: ScrollDispatcher,
        useFactory: () => ({ scrolled: () => scrolledSubject }),
      },
    ]);

    const trigger = fixture.componentInstance.trigger;
    trigger.scrollStrategy = 'close';

    trigger.openContextMenu();
    fixture.detectChanges();

    expect(trigger.contextMenuOpen).toBe(true);

    scrolledSubject.next();
    tick(500);

    expect(trigger.contextMenuOpen).toBe(false);
    flush();
  }));

  it('should not close the menu when using the reposition scroll strategy', fakeAsync(() => {
    const scrolledSubject = new Subject<void>();
    const fixture = createComponent(SimpleMenu, [
      {
        provide: ScrollDispatcher,
        useFactory: () => ({ scrolled: () => scrolledSubject }),
      },
    ]);

    const trigger = fixture.componentInstance.trigger;
    trigger.scrollStrategy = 'reposition';

    trigger.openContextMenu();
    fixture.detectChanges();

    expect(trigger.contextMenuOpen).toBe(true);

    scrolledSubject.next();
    tick(500);

    expect(trigger.contextMenuOpen).toBe(true);
    flush();
  }));

  it('should toggle the aria-expanded attribute on the trigger', fakeAsync(() => {
    const fixture = createComponent(SimpleMenu);
    const triggerEl = fixture.componentInstance.triggerEl.nativeElement;

    expect(triggerEl.hasAttribute('aria-expanded')).toBe(false);

    fixture.componentInstance.trigger.openContextMenu();
    fixture.detectChanges();

    expect(triggerEl.getAttribute('aria-expanded')).toBe('true');

    fixture.componentInstance.trigger.closeContextMenu();
    fixture.detectChanges();

    expect(triggerEl.hasAttribute('aria-expanded')).toBe(false);
    flush();
  }));

  it('should throw the correct error if the menu is not defined after init', fakeAsync(() => {
    const fixture = createComponent(SimpleMenu);

    // @ts-expect-error fix nullability
    fixture.componentInstance.trigger.contextMenu = null;
    fixture.detectChanges();

    expect(() => {
      fixture.componentInstance.trigger.openContextMenu();
      fixture.detectChanges();
      flush();
    }).toThrowError(/must pass in an nx-context-menu instance/);
  }));

  it('should be able to swap out a menu after the first time it is opened', fakeAsync(() => {
    const fixture = createComponent(DynamicPanelMenu);
    expect(overlayContainerElement.textContent).toBe('');

    fixture.componentInstance.trigger.openContextMenu();
    tick();
    fixture.detectChanges();

    expect(overlayContainerElement.textContent).toContain('One');
    expect(overlayContainerElement.textContent).not.toContain('Two');

    fixture.componentInstance.trigger.closeContextMenu();
    fixture.detectChanges();
    tick(500);
    fixture.detectChanges();

    expect(overlayContainerElement.textContent).toBe('');

    fixture.componentInstance.trigger.contextMenu = fixture.componentInstance.secondMenu;
    fixture.componentInstance.trigger.openContextMenu();
    tick();
    fixture.detectChanges();

    expect(overlayContainerElement.textContent).not.toContain('One');
    expect(overlayContainerElement.textContent).toContain('Two');

    fixture.componentInstance.trigger.closeContextMenu();
    fixture.detectChanges();
    tick(500);
    fixture.detectChanges();

    expect(overlayContainerElement.textContent).toBe('');
    flush();
  }));

  it('should focus the first item when pressing home', fakeAsync(() => {
    const fixture = createComponent(SimpleMenu);

    fixture.componentInstance.trigger.openContextMenu();
    fixture.detectChanges();

    const panel = overlayContainerElement.querySelector('.nx-context-menu');
    const items = Array.from(panel!.querySelectorAll('.nx-context-menu-item')) as HTMLElement[];

    // Focus the last item since focus starts from the first one.
    items[items.length - 1].focus();
    fixture.detectChanges();

    vi.spyOn(items[0], 'focus');

    const event = createKeyboardEvent('keydown', HOME);
    panel!.dispatchEvent(event);

    fixture.detectChanges();

    expect(items[0].focus).toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(true);
    flush();
  }));

  it('should not focus the first item when pressing home with a modifier key', fakeAsync(() => {
    const fixture = createComponent(SimpleMenu);

    fixture.componentInstance.trigger.openContextMenu();
    fixture.detectChanges();

    const panel = overlayContainerElement.querySelector('.nx-context-menu');
    const items = Array.from(panel!.querySelectorAll('.nx-context-menu-item')) as HTMLElement[];

    // Focus the last item since focus starts from the first one.
    items[items.length - 1].focus();
    fixture.detectChanges();

    vi.spyOn(items[0], 'focus');

    const event = createKeyboardEvent('keydown', HOME);
    Object.defineProperty(event, 'altKey', { get: () => true });
    panel!.dispatchEvent(event);

    fixture.detectChanges();

    expect(items[0].focus).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
    flush();
  }));

  it('should focus the last item when pressing end', fakeAsync(() => {
    const fixture = createComponent(SimpleMenu);

    fixture.componentInstance.trigger.openContextMenu();
    fixture.detectChanges();

    const panel = overlayContainerElement.querySelector('.nx-context-menu');
    const items = Array.from(panel!.querySelectorAll('.nx-context-menu-item')) as HTMLElement[];

    vi.spyOn(items[items.length - 1], 'focus');

    const event = createKeyboardEvent('keydown', END);
    panel!.dispatchEvent(event);

    fixture.detectChanges();

    expect(items[items.length - 1].focus).toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(true);
    flush();
  }));

  it('should not focus the last item when pressing end with a modifier key', fakeAsync(() => {
    const fixture = createComponent(SimpleMenu);

    fixture.componentInstance.trigger.openContextMenu();
    fixture.detectChanges();

    const panel = overlayContainerElement.querySelector('.nx-context-menu');
    const items = Array.from(panel!.querySelectorAll('.nx-context-menu-item')) as HTMLElement[];

    vi.spyOn(items[items.length - 1], 'focus');

    const event = createKeyboardEvent('keydown', END);
    Object.defineProperty(event, 'altKey', { get: () => true });
    panel!.dispatchEvent(event);

    fixture.detectChanges();

    expect(items[items.length - 1].focus).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
    flush();
  }));

  it('should set trigger button active state', fakeAsync(() => {
    const fixture = createComponent(SimpleMenu);

    fixture.componentInstance.trigger.openContextMenu();
    fixture.detectChanges();
    expect(fixture.componentInstance.button.active).toBe(true);

    fixture.componentInstance.trigger.closeContextMenu();
    fixture.detectChanges();
    expect(fixture.componentInstance.button.active).toBe(false);
    flush();
  }));

  it('should be able to override the scroll strategy in parent injector', fakeAsync(() => {
    const fixture = createComponent(OverrideScrollStrategyMenu, [
      {
        provide: NX_CONTEXT_MENU_SCROLL_STRATEGY,
        useFactory: () => fakeScrollStrategyFunction,
      },
    ]);
    expect(fixture.componentInstance.scrollStrategy).toBe(fakeScrollStrategyFunction);
    flush();
  }));

  describe('lazy rendering', () => {
    it('should be able to render the menu content lazily', fakeAsync(() => {
      const fixture = createComponent(SimpleLazyMenu);

      fixture.componentInstance.triggerEl.nativeElement.click();
      fixture.detectChanges();
      tick(500);

      const panel = overlayContainerElement.querySelector('.nx-context-menu');

      expect(panel, 'Expected panel to be defined').toBeTruthy();
      expect(panel!.textContent, 'Expected panel to have correct content').toContain(
        'Another item',
      );
      expect(fixture.componentInstance.trigger.contextMenuOpen, 'Expected menu to be open').toBe(
        true,
      );
      flush();
    }));

    it('should detach the lazy content when the menu is closed', fakeAsync(() => {
      const fixture = createComponent(SimpleLazyMenu);

      fixture.componentInstance.trigger.openContextMenu();
      fixture.detectChanges();
      tick(500);

      expect(fixture.componentInstance.items).not.toHaveLength(0);

      fixture.componentInstance.trigger.closeContextMenu();
      fixture.detectChanges();
      tick(500);
      fixture.detectChanges();

      expect(fixture.componentInstance.items).toHaveLength(0);
      flush();
    }));

    it('should wait for the close animation to finish before considering the panel as closed', fakeAsync(() => {
      const fixture = createComponent(SimpleLazyMenu);
      const trigger = fixture.componentInstance.trigger;

      expect(trigger.contextMenuOpen, 'Expected menu to start off closed').toBe(false);

      trigger.openContextMenu();
      fixture.detectChanges();
      tick(500);

      expect(trigger.contextMenuOpen, 'Expected menu to be open').toBe(true);

      trigger.closeContextMenu();
      fixture.detectChanges();

      expect(
        trigger.contextMenuOpen,
        'Expected menu to be considered open while the close animation is running',
      ).toBe(true);
      tick(500);
      fixture.detectChanges();

      expect(trigger.contextMenuOpen, 'Expected menu to be closed').toBe(false);
      flush();
    }));

    it('should focus the first menu item when opening a lazy menu via keyboard', async () => {
      const fixture = createComponent(SimpleLazyMenu);

      // Workaround for issue with afterNextRender: https://github.com/angular/angular/issues/57858
      TestBed.inject(NgZone).run(() => {
        // A click without a mousedown before it is considered a keyboard open.
        fixture.componentInstance.triggerEl.nativeElement.click();
        fixture.detectChanges();
      });

      const item = document.querySelector('.nx-context-menu [nxContextMenuItem]');

      expect(_getFocusedElementPierceShadowDom(), 'Expected first item to be focused').toBe(
        item as HTMLElement,
      );
    });

    it('should be able to open the same menu with a different context', fakeAsync(() => {
      const fixture = createComponent(LazyMenuWithContext);

      fixture.componentInstance.triggerOne.openContextMenu();
      fixture.detectChanges();
      tick(500);

      let item = overlayContainerElement.querySelector('.nx-context-menu [nxContextMenuItem]');

      expect(item!.textContent!.trim()).toBe('one');

      fixture.componentInstance.triggerOne.openContextMenu();
      fixture.detectChanges();
      tick(500);

      fixture.componentInstance.triggerTwo.openContextMenu();
      fixture.detectChanges();
      tick(500);
      item = overlayContainerElement.querySelector('.nx-context-menu [nxContextMenuItem]');

      expect(item!.textContent!.trim()).toBe('two');
      flush();
    }));
  });

  describe('focus restoration on close', () => {
    // Restoring focus through the FocusMonitor with the keyboard origin is what makes
    // the trigger show its focus indicator after the menu closes. The browser's own
    // heuristic is unreliable here, especially for SPACE (which activates on keyup
    // after the menu's exit animation), so we assert the deterministic mechanism.
    function openViaKeyboardAndActivate(keyCode: number) {
      const fixture = createComponent(SimpleMenu);
      const triggerEl = fixture.componentInstance.triggerEl.nativeElement;
      const focusMonitor = TestBed.inject(FocusMonitor);
      const focusViaSpy = vi.spyOn(focusMonitor, 'focusVia');

      // keyboard open (click with no preceding mousedown / detail 0)
      triggerEl.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      fixture.detectChanges();
      flush();

      const panel = overlayContainerElement.querySelector('.nx-context-menu') as HTMLElement;
      const items = Array.from(
        panel.querySelectorAll('.nx-context-menu-item'),
      ) as HTMLButtonElement[];
      const first = items[0];
      first.focus();
      fixture.detectChanges();
      focusViaSpy.mockClear();

      // simulate native button: ENTER fires click on keydown, SPACE on keyup
      dispatchKeyboardEvent(first, 'keydown', keyCode);
      if (keyCode === ENTER) {
        first.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      } else {
        dispatchKeyboardEvent(first, 'keyup', keyCode);
        first.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      }
      fixture.detectChanges();
      tick(500);
      flush();

      return { fixture, triggerEl, focusViaSpy };
    }

    it('restores keyboard focus to the trigger when an item is activated with ENTER', fakeAsync(() => {
      const { triggerEl, focusViaSpy } = openViaKeyboardAndActivate(ENTER);
      expect(focusViaSpy).toHaveBeenCalledWith(triggerEl as any, 'keyboard');
      expect(document.activeElement).toBe(triggerEl);
    }));

    it('restores keyboard focus to the trigger when an item is activated with SPACE', fakeAsync(() => {
      const { triggerEl, focusViaSpy } = openViaKeyboardAndActivate(SPACE);
      expect(focusViaSpy).toHaveBeenCalledWith(triggerEl as any, 'keyboard');
      expect(document.activeElement).toBe(triggerEl);
    }));
  });

  describe('fallback positions', () => {
    it('should fall back to "before" mode if not fit on screen', fakeAsync(() => {
      const fixture = createComponent(SimpleMenu);
      const trigger = fixture.componentInstance.triggerEl.nativeElement;

      // Push trigger to the right side of viewport, so it doesn't have space to open
      // in its default "after" position on the right side.
      trigger.style.position = 'fixed';
      trigger.style.right = '0';
      trigger.style.top = '200px';

      fixture.componentInstance.trigger.openContextMenu();
      fixture.detectChanges();
      const overlayPane = getOverlayPane();
      const triggerRect = trigger.getBoundingClientRect();
      const overlayRect = overlayPane.getBoundingClientRect();

      // In "before" position, the right sides of the overlay and the origin are aligned.
      // To find the overlay left, subtract the menu width from the origin's right side.
      const expectedLeft = triggerRect.right - overlayRect.width;
      expect(
        Math.floor(overlayRect.left),
        'Expected menu to open in "before" position if "after" position wouldn\'t fit.',
      ).toBe(Math.floor(expectedLeft));

      // The y-position of the overlay should be unaffected, as it can already fit vertically
      expect(
        Math.floor(overlayRect.top),
        'Expected menu top position to be unchanged if it can fit in the viewport.',
      ).toBe(Math.floor(triggerRect.bottom + MENU_PANEL_OFFSET_Y));
      flush();
    }));

    it('should fall back to "above" mode if not fit on screen', fakeAsync(() => {
      const fixture = createComponent(SimpleMenu);
      const trigger = fixture.componentInstance.triggerEl.nativeElement;

      // Push trigger to the bottom part of viewport, so it doesn't have space to open
      // in its default "below" position below the trigger.
      trigger.style.position = 'fixed';
      trigger.style.bottom = '65px';

      fixture.componentInstance.trigger.openContextMenu();
      fixture.detectChanges();
      const overlayPane = getOverlayPane();
      const triggerRect = trigger.getBoundingClientRect();
      const overlayRect = overlayPane.getBoundingClientRect();

      expect(
        Math.floor(overlayRect.bottom),
        'Expected menu to open in "above" position if "below" position wouldn\'t fit.',
      ).toBe(Math.floor(triggerRect.top - MENU_PANEL_OFFSET_Y));

      // The x-position of the overlay should be unaffected, as it can already fit horizontally
      expect(
        Math.floor(overlayRect.left),
        'Expected menu x position to be unchanged if it can fit in the viewport.',
      ).toBe(Math.floor(triggerRect.left));
      flush();
    }));

    it('should re-position menu on both axes if both defaults would not fit', fakeAsync(() => {
      const fixture = createComponent(SimpleMenu);
      const trigger = fixture.componentInstance.triggerEl.nativeElement;

      // push trigger to the bottom, right part of viewport, so it doesn't have space to open
      // in its default "after below" position.
      trigger.style.position = 'fixed';
      trigger.style.right = '0';
      trigger.style.bottom = '0';

      fixture.componentInstance.trigger.openContextMenu();
      fixture.detectChanges();
      const overlayPane = getOverlayPane();
      const triggerRect = trigger.getBoundingClientRect();
      const overlayRect = overlayPane.getBoundingClientRect();

      const expectedLeft = triggerRect.right - overlayRect.width;

      expect(
        Math.floor(overlayRect.left),
        'Expected menu to open in "before" position if "after" position wouldn\'t fit.',
      ).toBe(Math.floor(expectedLeft));

      expect(
        Math.floor(overlayRect.bottom),
        'Expected menu to open in "above" position if "below" position wouldn\'t fit.',
      ).toBe(Math.floor(triggerRect.top - MENU_PANEL_OFFSET_Y));
      flush();
    }));

    function getOverlayPane(): HTMLElement {
      return overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;
    }
  });

  describe('disabled items', () => {
    let fixture: ComponentFixture<DisabledItemsMenu>;

    beforeEach(() => {
      fixture = createComponent(DisabledItemsMenu);
    });

    it("should focus the first element even if it's disabled", fakeAsync(() => {
      fixture.detectChanges();

      // A click without a mousedown before it is considered a keyboard open.
      fixture.componentInstance.triggerEl.nativeElement.click();
      fixture.detectChanges();
      tick(500);

      // Flush due to the additional tick that is necessary for the FocusMonitor.
      flush();

      const item = document.querySelector('.nx-context-menu [nxContextMenuItem]');

      expect(_getFocusedElementPierceShadowDom(), 'Expected first item to be focused').toBe(
        item as HTMLElement,
      );
    }));

    it("should focus the second on ARROW_DOWN element even if it's disabled", fakeAsync(() => {
      fixture.detectChanges();

      // A click without a mousedown before it is considered a keyboard open.
      fixture.componentInstance.triggerEl.nativeElement.click();
      fixture.detectChanges();
      const panel = overlayContainerElement.querySelector('.nx-context-menu');
      const items = Array.from(panel!.querySelectorAll('.nx-context-menu-item')) as HTMLElement[];

      tick(500);
      dispatchKeyboardEvent(panel!, 'keydown', DOWN_ARROW);
      tick(500);

      // Flush due to the additional tick that is necessary for the FocusMonitor.
      flush();

      expect(_getFocusedElementPierceShadowDom(), 'Expected first item to be focused').toBe(
        items[1],
      );
    }));

    it('should not call (click) handler if item is disabled', fakeAsync(() => {
      fixture.detectChanges();

      // A click without a mousedown before it is considered a keyboard open.
      fixture.componentInstance.triggerEl.nativeElement.click();
      fixture.detectChanges();
      tick(500);

      // Flush due to the additional tick that is necessary for the FocusMonitor.
      flush();

      const item = document.querySelector('.nx-context-menu [nxContextMenuItem]');

      expect(_getFocusedElementPierceShadowDom(), 'Expected first item to be focused').toBe(
        item as HTMLElement,
      );

      item?.dispatchEvent(new MouseEvent('click'));
      expect(fixture.componentInstance.doSomethingItem).not.toHaveBeenCalled();
    }));
  });

  describe('close event', () => {
    let fixture: ComponentFixture<SimpleMenu>;

    beforeEach(() => {
      fixture = createComponent(SimpleMenu);
      fixture.componentInstance.trigger.openContextMenu();
    });

    it('should emit an event when a menu item is clicked', fakeAsync(() => {
      const menuItem = overlayContainerElement.querySelector('[nxContextMenuItem]') as HTMLElement;

      menuItem.click();
      fixture.detectChanges();

      expect(fixture.componentInstance.closeCallback).toHaveBeenCalledWith('click');
      expect(fixture.componentInstance.closeCallback).toHaveBeenCalledTimes(1);
      flush();
    }));

    it('should emit a close event when clicked outside of the context menu', fakeAsync(() => {
      dispatchMouseEvent(document, 'click');
      fixture.detectChanges();
      tick(500);

      expect(fixture.componentInstance.closeCallback).toHaveBeenCalledWith(undefined);
      expect(fixture.componentInstance.closeCallback).toHaveBeenCalledTimes(1);
      flush();
    }));

    it('should emit an event when pressing ESCAPE', fakeAsync(() => {
      const menu = overlayContainerElement.querySelector('.nx-context-menu') as HTMLElement;

      dispatchKeyboardEvent(menu, 'keydown', ESCAPE);
      fixture.detectChanges();

      expect(fixture.componentInstance.closeCallback).toHaveBeenCalledWith('keydown');
      expect(fixture.componentInstance.closeCallback).toHaveBeenCalledTimes(1);
      flush();
    }));
  });

  describe('injected document', () => {
    it('should close on clicks on the injected document instead of the global one', fakeAsync(() => {
      const fixture = createComponent(InjectedDocumentMenu);
      fixture.componentInstance.trigger.openContextMenu();
      fixture.detectChanges();

      dispatchMouseEvent(injectedDocument, 'click');
      fixture.detectChanges();
      tick(500);

      expect(fixture.componentInstance.closeCallback).toHaveBeenCalledTimes(1);
      flush();
    }));
  });

  describe('nested menu', () => {
    let fixture: ComponentFixture<NestedMenu>;
    let instance: NestedMenu;
    let overlay: HTMLElement;
    const compileTestComponent = (direction: Direction = 'ltr') => {
      const [fakeDirectionality] = fakeDirectionalityFactory(direction);
      fixture = createComponent(NestedMenu, [
        {
          provide: Directionality,
          useValue: fakeDirectionality,
        },
      ]);

      instance = fixture.componentInstance;
      overlay = overlayContainerElement;
    };

    it('should set the "triggersSubmenu" flags on the triggers', fakeAsync(() => {
      compileTestComponent();
      expect(instance.rootTrigger.triggersSubmenu()).toBe(false);
      expect(instance.levelOneTrigger.triggersSubmenu()).toBe(true);
      expect(instance.levelTwoTrigger.triggersSubmenu()).toBe(true);
      flush();
    }));

    it('should set the "parentMenu" on the sub-menu instances', fakeAsync(() => {
      compileTestComponent();
      instance.rootTriggerEl.nativeElement.click();
      fixture.detectChanges();

      instance.levelOneTrigger.openContextMenu();
      fixture.detectChanges();

      instance.levelTwoTrigger.openContextMenu();
      fixture.detectChanges();

      expect(instance.rootMenu.parentMenu).toBeFalsy();
      expect(instance.levelOneMenu.parentMenu).toBe(instance.rootMenu);
      expect(instance.levelTwoMenu.parentMenu).toBe(instance.levelOneMenu);
      flush();
    }));

    it('should pass the layout direction the nested menus', fakeAsync(() => {
      compileTestComponent('rtl');
      instance.rootTriggerEl.nativeElement.click();
      fixture.detectChanges();

      instance.levelOneTrigger.openContextMenu();
      fixture.detectChanges();

      instance.levelTwoTrigger.openContextMenu();
      fixture.detectChanges();

      expect(instance.rootMenu.direction).toBe('rtl');
      expect(instance.levelOneMenu.direction).toBe('rtl');
      expect(instance.levelTwoMenu.direction).toBe('rtl');
      flush();
    }));

    it('should emit an event when the hover state of the menu items changes', fakeAsync(() => {
      compileTestComponent();
      instance.rootTrigger.openContextMenu();
      fixture.detectChanges();

      const spy = vi.fn().mockName('hover spy');
      const subscription = instance.rootMenu._hovered().subscribe(spy);
      const menuItems = overlay.querySelectorAll('[nxContextMenuItem]');

      dispatchMouseEvent(menuItems[0], 'mouseenter');
      fixture.detectChanges();

      expect(spy).toHaveBeenCalledTimes(1);

      dispatchMouseEvent(menuItems[1], 'mouseenter');
      fixture.detectChanges();

      expect(spy).toHaveBeenCalledTimes(2);

      subscription.unsubscribe();
      flush();
    }));

    it('should toggle a nested menu when its trigger is hovered', fakeAsync(() => {
      compileTestComponent();
      instance.rootTriggerEl.nativeElement.click();
      fixture.detectChanges();
      expect(overlay.querySelectorAll('.nx-context-menu'), 'Expected one open menu').toHaveLength(
        1,
      );

      const items = Array.from(overlay.querySelectorAll('.nx-context-menu [nxContextMenuItem]'));
      const levelOneTrigger = overlay.querySelector('#level-one-trigger');

      dispatchMouseEvent(levelOneTrigger as Node, 'mouseenter');
      fixture.detectChanges();
      tick();
      fixture.detectChanges();

      expect(levelOneTrigger!, 'Expected the trigger to be highlighted').toHaveClass(
        'is-highlighted',
      );
      expect(overlay.querySelectorAll('.nx-context-menu'), 'Expected two open menus').toHaveLength(
        2,
      );

      dispatchMouseEvent(items[items.indexOf(levelOneTrigger as Element) + 1], 'mouseenter');
      fixture.detectChanges();
      tick(500);

      expect(overlay.querySelectorAll('.nx-context-menu'), 'Expected one open menu').toHaveLength(
        1,
      );
      expect(levelOneTrigger!, 'Expected the trigger to not be highlighted').not.toHaveClass(
        'is-highlighted',
      );
      flush();
    }));

    it('should close all the open sub-menus when the hover state is changed at the root', fakeAsync(() => {
      compileTestComponent();
      instance.rootTriggerEl.nativeElement.click();
      fixture.detectChanges();

      const items = Array.from(overlay.querySelectorAll('.nx-context-menu [nxContextMenuItem]'));
      const levelOneTrigger = overlay.querySelector('#level-one-trigger');

      dispatchMouseEvent(levelOneTrigger as Node, 'mouseenter');
      fixture.detectChanges();
      tick();

      const levelTwoTrigger = overlay.querySelector('#level-two-trigger') as HTMLElement;
      dispatchMouseEvent(levelTwoTrigger, 'mouseenter');
      fixture.detectChanges();
      tick();

      expect(
        overlay.querySelectorAll('.nx-context-menu'),
        'Expected three open menus',
      ).toHaveLength(3);

      dispatchMouseEvent(items[items.indexOf(levelOneTrigger as Element) + 1], 'mouseenter');
      fixture.detectChanges();
      tick(500);

      expect(overlay.querySelectorAll('.nx-context-menu'), 'Expected one open menu').toHaveLength(
        1,
      );
      flush();
    }));

    it('should close submenu when hovering over disabled sibling item', fakeAsync(() => {
      compileTestComponent();
      instance.rootTriggerEl.nativeElement.click();
      fixture.detectChanges();
      tick(500);

      const items = fixture.debugElement.queryAll(By.directive(NxContextMenuItemComponent));

      dispatchFakeEvent(items[0].nativeElement, 'mouseenter');
      fixture.detectChanges();
      tick(500);

      expect(overlay.querySelectorAll('.nx-context-menu'), 'Expected two open menus').toHaveLength(
        2,
      );

      items[1].componentInstance.disabled = true;
      fixture.detectChanges();

      // Invoke the handler directly since the fake events are flaky on disabled elements.
      items[1].componentInstance._handleMouseEnter();
      fixture.detectChanges();
      tick(500);

      expect(overlay.querySelectorAll('.nx-context-menu'), 'Expected one open menu').toHaveLength(
        1,
      );
      flush();
    }));

    it('should not open submenu when hovering over disabled trigger', fakeAsync(() => {
      compileTestComponent();
      instance.rootTriggerEl.nativeElement.click();
      fixture.detectChanges();
      tick(500);

      expect(overlay.querySelectorAll('.nx-context-menu'), 'Expected one open menu').toHaveLength(
        1,
      );

      const item = fixture.debugElement.query(By.directive(NxContextMenuItemComponent));

      item.componentInstance.disabled = true;
      fixture.detectChanges();

      // Invoke the handler directly since the fake events are flaky on disabled elements.
      item.componentInstance._handleMouseEnter();
      fixture.detectChanges();
      tick(500);

      expect(
        overlay.querySelectorAll('.nx-context-menu'),
        'Expected to remain at one open menu',
      ).toHaveLength(1);
      flush();
    }));

    it('should open a nested menu when its trigger is clicked', fakeAsync(() => {
      compileTestComponent();
      instance.rootTriggerEl.nativeElement.click();
      fixture.detectChanges();
      expect(overlay.querySelectorAll('.nx-context-menu'), 'Expected one open menu').toHaveLength(
        1,
      );

      const levelOneTrigger = overlay.querySelector('#level-one-trigger') as HTMLElement;

      levelOneTrigger.click();
      fixture.detectChanges();
      expect(overlay.querySelectorAll('.nx-context-menu'), 'Expected two open menus').toHaveLength(
        2,
      );

      levelOneTrigger.click();
      fixture.detectChanges();
      expect(
        overlay.querySelectorAll('.nx-context-menu'),
        'Expected repeat clicks not to close the menu.',
      ).toHaveLength(2);
      flush();
    }));

    it('should open and close a nested menu with arrow keys in ltr', fakeAsync(() => {
      compileTestComponent();
      instance.rootTriggerEl.nativeElement.click();
      fixture.detectChanges();
      expect(overlay.querySelectorAll('.nx-context-menu'), 'Expected one open menu').toHaveLength(
        1,
      );

      const levelOneTrigger = overlay.querySelector('#level-one-trigger') as HTMLElement;

      dispatchKeyboardEvent(levelOneTrigger, 'keydown', RIGHT_ARROW);
      fixture.detectChanges();

      const panels = overlay.querySelectorAll('.nx-context-menu');

      expect(panels, 'Expected two open menus').toHaveLength(2);
      dispatchKeyboardEvent(panels[1], 'keydown', LEFT_ARROW);
      fixture.detectChanges();
      tick(500);

      expect(overlay.querySelectorAll('.nx-context-menu')).toHaveLength(1);
      flush();
    }));

    it('should open and close a nested menu with the arrow keys in rtl', fakeAsync(() => {
      compileTestComponent('rtl');
      instance.rootTriggerEl.nativeElement.click();
      fixture.detectChanges();
      expect(overlay.querySelectorAll('.nx-context-menu'), 'Expected one open menu').toHaveLength(
        1,
      );

      const levelOneTrigger = overlay.querySelector('#level-one-trigger') as HTMLElement;

      dispatchKeyboardEvent(levelOneTrigger, 'keydown', LEFT_ARROW);
      fixture.detectChanges();

      const panels = overlay.querySelectorAll('.nx-context-menu');

      expect(panels, 'Expected two open menus').toHaveLength(2);
      dispatchKeyboardEvent(panels[1], 'keydown', RIGHT_ARROW);
      fixture.detectChanges();
      tick(500);

      expect(overlay.querySelectorAll('.nx-context-menu')).toHaveLength(1);
      flush();
    }));

    it('should not do anything with the arrow keys for a top-level menu', fakeAsync(() => {
      compileTestComponent();
      instance.rootTriggerEl.nativeElement.click();
      fixture.detectChanges();

      const menu = overlay.querySelector('.nx-context-menu');

      dispatchKeyboardEvent(menu as Node, 'keydown', RIGHT_ARROW);
      fixture.detectChanges();
      expect(
        overlay.querySelectorAll('.nx-context-menu'),
        'Expected one menu to remain open',
      ).toHaveLength(1);

      dispatchKeyboardEvent(menu as Node, 'keydown', LEFT_ARROW);
      fixture.detectChanges();
      expect(
        overlay.querySelectorAll('.nx-context-menu'),
        'Expected one menu to remain open',
      ).toHaveLength(1);
      flush();
    }));

    it('should close all of the menus when clicked outside the context menu', fakeAsync(() => {
      compileTestComponent();
      dispatchMouseEvent(instance.rootTriggerEl.nativeElement, 'click');
      fixture.detectChanges();

      instance.levelOneTrigger.openContextMenu();
      fixture.detectChanges();

      instance.levelTwoTrigger.openContextMenu();
      fixture.detectChanges();

      expect(
        overlay.querySelectorAll('.nx-context-menu'),
        'Expected three open menus',
      ).toHaveLength(3);

      document.body.click();
      fixture.detectChanges();
      tick(500);

      expect(overlay.querySelectorAll('.nx-context-menu'), 'Expected no open menus').toHaveLength(
        0,
      );
      flush();
    }));

    it('should shift focus between the sub-menus', () =>
      fakeAsync(() => {
        compileTestComponent();
        instance.rootTrigger.openContextMenu();

        tick(500);
        fixture.detectChanges();

        expect(
          overlay.querySelector('.nx-context-menu')!.contains(_getFocusedElementPierceShadowDom()),
          'Expected focus to be inside the root menu',
        ).toBe(true);

        instance.levelOneTrigger.openContextMenu();
        tick(500);
        fixture.detectChanges();

        expect(
          overlay
            .querySelectorAll('.nx-context-menu')[1]
            .contains(_getFocusedElementPierceShadowDom()),
          'Expected focus to be inside the first nested menu',
        ).toBe(true);

        instance.levelTwoTrigger.openContextMenu();
        tick(500);
        fixture.detectChanges();

        expect(
          overlay
            .querySelectorAll('.nx-context-menu')[2]
            .contains(_getFocusedElementPierceShadowDom()),
          'Expected focus to be inside the second nested menu',
        ).toBe(true);

        instance.levelTwoTrigger.closeContextMenu();
        tick(500);
        fixture.detectChanges();

        expect(
          overlay
            .querySelectorAll('.nx-context-menu')[1]
            .contains(_getFocusedElementPierceShadowDom()),
          'Expected focus to be back inside the first nested menu',
        ).toBe(true);
        instance.levelOneTrigger.closeContextMenu();
        tick(500);
        fixture.detectChanges();

        expect(
          overlay.querySelector('.nx-context-menu')!.contains(_getFocusedElementPierceShadowDom()),
          'Expected focus to be back inside the root menu',
        ).toBe(true);
        flush();
      }));

    it('should position the sub-menu to the right edge of the trigger in ltr', fakeAsync(() => {
      compileTestComponent();
      instance.rootTriggerEl.nativeElement.style.position = 'fixed';
      instance.rootTriggerEl.nativeElement.style.left = '50px';
      instance.rootTriggerEl.nativeElement.style.top = '50px';
      instance.rootTrigger.openContextMenu();
      fixture.detectChanges();

      instance.levelOneTrigger.openContextMenu();
      fixture.detectChanges();

      const triggerRect = overlay.querySelector('#level-one-trigger')!.getBoundingClientRect();
      const panelRect = overlay.querySelectorAll('.cdk-overlay-pane')[1].getBoundingClientRect();

      expect(Math.round(triggerRect.right)).toBe(Math.round(panelRect.left) - MENU_PANEL_OFFSET_X);
      expect(Math.round(triggerRect.top)).toBe(Math.round(panelRect.top) + MENU_PANEL_TOP_PADDING);
      flush();
    }));

    it('should fall back to aligning to the left edge of the trigger in ltr', fakeAsync(() => {
      compileTestComponent();
      instance.rootTriggerEl.nativeElement.style.position = 'fixed';
      instance.rootTriggerEl.nativeElement.style.right = '10px';
      instance.rootTriggerEl.nativeElement.style.top = '50%';
      instance.rootTrigger.openContextMenu();
      fixture.detectChanges();

      instance.levelOneTrigger.openContextMenu();
      fixture.detectChanges();

      const triggerRect = overlay.querySelector('#level-one-trigger')!.getBoundingClientRect();
      const panelRect = overlay.querySelectorAll('.cdk-overlay-pane')[1].getBoundingClientRect();

      expect(Math.round(triggerRect.left)).toBe(Math.round(panelRect.right) + MENU_PANEL_OFFSET_X);
      expect(Math.round(triggerRect.top)).toBe(Math.round(panelRect.top) + MENU_PANEL_TOP_PADDING);
      flush();
    }));

    it('should position the sub-menu to the left edge of the trigger in rtl', fakeAsync(() => {
      compileTestComponent('rtl');
      instance.rootTriggerEl.nativeElement.style.position = 'fixed';
      instance.rootTriggerEl.nativeElement.style.left = '50%';
      instance.rootTriggerEl.nativeElement.style.top = '50%';
      instance.rootTrigger.openContextMenu();
      fixture.detectChanges();

      instance.levelOneTrigger.openContextMenu();
      fixture.detectChanges();

      const triggerRect = overlay.querySelector('#level-one-trigger')!.getBoundingClientRect();
      const panelRect = overlay.querySelectorAll('.cdk-overlay-pane')[1].getBoundingClientRect();

      expect(Math.round(triggerRect.left)).toBe(Math.round(panelRect.right) + MENU_PANEL_OFFSET_X);
      expect(Math.round(triggerRect.top)).toBe(Math.round(panelRect.top) + MENU_PANEL_TOP_PADDING);
      flush();
    }));

    it('should fall back to aligning to the right edge of the trigger in rtl', fakeAsync(() => {
      compileTestComponent('rtl');
      instance.rootTriggerEl.nativeElement.style.position = 'fixed';
      instance.rootTriggerEl.nativeElement.style.left = '10px';
      instance.rootTriggerEl.nativeElement.style.top = '50%';
      instance.rootTrigger.openContextMenu();
      fixture.detectChanges();
      tick(500);

      instance.levelOneTrigger.openContextMenu();
      fixture.detectChanges();
      tick(500);

      const triggerRect = overlay.querySelector('#level-one-trigger')!.getBoundingClientRect();
      const panelRect = overlay.querySelectorAll('.cdk-overlay-pane')[1].getBoundingClientRect();

      expect(Math.round(triggerRect.right)).toBe(Math.round(panelRect.left) - MENU_PANEL_OFFSET_X);
      expect(Math.round(triggerRect.top)).toBe(Math.round(panelRect.top) + MENU_PANEL_TOP_PADDING);
      flush();
    }));

    it('should close all of the menus when an item is clicked', fakeAsync(() => {
      compileTestComponent();
      instance.rootTriggerEl.nativeElement.click();
      fixture.detectChanges();

      instance.levelOneTrigger.openContextMenu();
      fixture.detectChanges();

      instance.levelTwoTrigger.openContextMenu();
      fixture.detectChanges();

      const menus = overlay.querySelectorAll('.nx-context-menu');

      expect(menus, 'Expected three open menus').toHaveLength(3);

      (menus[2].querySelector('.nx-context-menu-item') as HTMLElement).click();
      fixture.detectChanges();
      tick(500);

      expect(overlay.querySelectorAll('.nx-context-menu'), 'Expected no open menus').toHaveLength(
        0,
      );
      flush();
    }));

    it('should close all of the menus when the user tabs away', fakeAsync(() => {
      compileTestComponent();
      instance.rootTriggerEl.nativeElement.click();
      tick();
      fixture.detectChanges();

      instance.levelOneTrigger.openContextMenu();
      tick();
      fixture.detectChanges();

      instance.levelTwoTrigger.openContextMenu();
      tick();
      fixture.detectChanges();

      const menus = overlay.querySelectorAll('.nx-context-menu');

      expect(menus, 'Expected three open menus').toHaveLength(3);

      dispatchKeyboardEvent(menus[menus.length - 1], 'keydown', TAB);
      fixture.detectChanges();
      tick(500);

      expect(overlay.querySelectorAll('.nx-context-menu'), 'Expected no open menus').toHaveLength(
        0,
      );
      expect(instance.rootButtonEl.active).toBe(false);
      flush();
    }));

    it('should add an expand icon to the menu items that trigger a sub-menu', fakeAsync(() => {
      compileTestComponent();
      instance.rootTrigger.openContextMenu();
      fixture.detectChanges();
      tick(500);

      instance.levelOneTrigger.openContextMenu();
      fixture.detectChanges();
      tick(500);

      const menuItems = overlay.querySelectorAll('[nxContextMenuItem]');

      expect(menuItems[0].querySelector('.nx-context-menu-item__expand')).toBeTruthy();
      flush();
    }));

    it('should close all of the menus when the root is closed programmatically', fakeAsync(() => {
      compileTestComponent();
      instance.rootTrigger.openContextMenu();
      fixture.detectChanges();

      instance.levelOneTrigger.openContextMenu();
      fixture.detectChanges();

      instance.levelTwoTrigger.openContextMenu();
      fixture.detectChanges();

      const menus = overlay.querySelectorAll('.nx-context-menu');

      expect(menus, 'Expected three open menus').toHaveLength(3);

      instance.rootTrigger.closeContextMenu();
      fixture.detectChanges();
      tick(500);

      expect(overlay.querySelectorAll('.nx-context-menu'), 'Expected no open menus').toHaveLength(
        0,
      );
      flush();
    }));

    it('should toggle a nested menu when its trigger is added after init', fakeAsync(() => {
      compileTestComponent();
      instance.rootTriggerEl.nativeElement.click();
      fixture.detectChanges();
      tick(500);
      expect(overlay.querySelectorAll('.nx-context-menu'), 'Expected one open menu').toHaveLength(
        1,
      );

      instance.showLazy = true;
      fixture.detectChanges();

      const lazyTrigger = overlay.querySelector('#lazy-trigger');

      dispatchMouseEvent(lazyTrigger as Node, 'mouseenter');
      fixture.detectChanges();
      tick(500);
      fixture.detectChanges();

      expect(lazyTrigger!, 'Expected the trigger to be highlighted').toHaveClass('is-highlighted');
      expect(overlay.querySelectorAll('.nx-context-menu'), 'Expected two open menus').toHaveLength(
        2,
      );
      flush();
    }));

    it('should prevent the default mousedown action if the menu item opens a sub-menu', fakeAsync(() => {
      compileTestComponent();
      instance.rootTrigger.openContextMenu();
      fixture.detectChanges();

      const event = createMouseEvent('mousedown');

      Object.defineProperty(event, 'buttons', { get: () => 1 });
      event.preventDefault = vi.fn().mockName('preventDefault spy');

      dispatchMouseEvent(
        overlay.querySelector('[nxContextMenuItem]') as Node,
        'mousedown',
        0,
        0,
        event,
      );
      expect(event.preventDefault).toHaveBeenCalled();
      flush();
    }));

    it('should handle the items being rendered in a repeater', fakeAsync(() => {
      const repeaterFixture = createComponent(NestedMenuRepeater);
      overlay = overlayContainerElement;

      expect(() => {
        repeaterFixture.detectChanges();
        flush();
      }).not.toThrow();

      repeaterFixture.componentInstance.rootTriggerEl.nativeElement.click();
      repeaterFixture.detectChanges();
      tick(500);
      expect(overlay.querySelectorAll('.nx-context-menu'), 'Expected one open menu').toHaveLength(
        1,
      );

      dispatchMouseEvent(overlay.querySelector('.level-one-trigger') as Node, 'mouseenter');
      repeaterFixture.detectChanges();
      tick(500);
      expect(overlay.querySelectorAll('.nx-context-menu'), 'Expected two open menus').toHaveLength(
        2,
      );
      flush();
    }));

    it('should be able to trigger the same nested menu from different triggers', fakeAsync(() => {
      const repeaterFixture = createComponent(NestedMenuRepeater);
      overlay = overlayContainerElement;

      repeaterFixture.detectChanges();
      repeaterFixture.componentInstance.rootTriggerEl.nativeElement.click();
      repeaterFixture.detectChanges();
      tick(500);
      expect(overlay.querySelectorAll('.nx-context-menu'), 'Expected one open menu').toHaveLength(
        1,
      );

      const triggers = overlay.querySelectorAll('.level-one-trigger');

      dispatchMouseEvent(triggers[0], 'mouseenter');
      repeaterFixture.detectChanges();
      tick(500);
      expect(overlay.querySelectorAll('.nx-context-menu'), 'Expected two open menus').toHaveLength(
        2,
      );

      dispatchMouseEvent(triggers[1], 'mouseenter');
      repeaterFixture.detectChanges();
      tick(500);

      expect(overlay.querySelectorAll('.nx-context-menu'), 'Expected two open menus').toHaveLength(
        2,
      );
      flush();
    }));

    it('should close the initial menu if the user moves away while animating', fakeAsync(() => {
      const repeaterFixture = createComponent(NestedMenuRepeater);
      overlay = overlayContainerElement;

      repeaterFixture.detectChanges();
      repeaterFixture.componentInstance.rootTriggerEl.nativeElement.click();
      repeaterFixture.detectChanges();
      tick(500);
      expect(overlay.querySelectorAll('.nx-context-menu'), 'Expected one open menu').toHaveLength(
        1,
      );

      const triggers = overlay.querySelectorAll('.level-one-trigger');

      dispatchMouseEvent(triggers[0], 'mouseenter');
      repeaterFixture.detectChanges();
      tick(100);
      dispatchMouseEvent(triggers[1], 'mouseenter');
      repeaterFixture.detectChanges();
      tick(500);

      expect(overlay.querySelectorAll('.nx-context-menu'), 'Expected two open menus').toHaveLength(
        2,
      );
      flush();
    }));

    it('should be able to open a submenu through an item that is not a direct descendant of the panel', fakeAsync(() => {
      const nestedFixture = createComponent(SubmenuDeclaredInsideParentMenu);
      overlay = overlayContainerElement;

      nestedFixture.detectChanges();
      nestedFixture.componentInstance.rootTriggerEl.nativeElement.click();
      nestedFixture.detectChanges();
      tick(500);
      expect(overlay.querySelectorAll('.nx-context-menu'), 'Expected one open menu').toHaveLength(
        1,
      );

      dispatchMouseEvent(overlay.querySelector('.level-one-trigger') as Node, 'mouseenter');
      nestedFixture.detectChanges();
      tick(500);

      expect(overlay.querySelectorAll('.nx-context-menu'), 'Expected two open menus').toHaveLength(
        2,
      );
      flush();
    }));

    it('should not close when hovering over a menu item inside a sub-menu panel that is declared inside the root menu', fakeAsync(() => {
      const nestedFixture = createComponent(SubmenuDeclaredInsideParentMenu);
      overlay = overlayContainerElement;

      nestedFixture.detectChanges();
      nestedFixture.componentInstance.rootTriggerEl.nativeElement.click();
      nestedFixture.detectChanges();
      tick(500);
      expect(overlay.querySelectorAll('.nx-context-menu'), 'Expected one open menu').toHaveLength(
        1,
      );

      dispatchMouseEvent(overlay.querySelector('.level-one-trigger') as Node, 'mouseenter');
      nestedFixture.detectChanges();
      tick(500);

      expect(overlay.querySelectorAll('.nx-context-menu'), 'Expected two open menus').toHaveLength(
        2,
      );

      dispatchMouseEvent(overlay.querySelector('.level-two-item') as Node, 'mouseenter');
      nestedFixture.detectChanges();
      tick(500);

      expect(
        overlay.querySelectorAll('.nx-context-menu'),
        'Expected two open menus to remain',
      ).toHaveLength(2);
      flush();
    }));
  });

  describe('directionality of overlay', () => {
    it('should be set to ltr by default', fakeAsync(() => {
      const fixture = createComponent(SimpleMenu);
      const trigger = fixture.componentInstance.trigger;
      trigger.openContextMenu();
      fixture.detectChanges();
      flush();

      const direction = (trigger as any)._overlayRef.getDirection();
      expect(direction).toBe('ltr');
    }));

    it('should be set to rtl if ancestor direction is rtl', fakeAsync(() => {
      const [fakeDirectionality] = fakeDirectionalityFactory('rtl');
      const fixture = createComponent(SimpleMenu, [
        {
          provide: Directionality,
          useValue: fakeDirectionality,
        },
      ]);
      const trigger = fixture.componentInstance.trigger;
      trigger.openContextMenu();
      fixture.detectChanges();
      flush();
      const direction = (trigger as any)._overlayRef.getDirection();
      expect(direction).toBe('rtl');
    }));
  });

  describe('when ancestor direction changes', () => {
    it('the context menu should be closed', fakeAsync(() => {
      const [fakeDirectionality, changeEmitter] = fakeDirectionalityFactory('rtl', true);
      const fixture = createComponent(SimpleMenu, [
        {
          provide: Directionality,
          useValue: fakeDirectionality,
        },
      ]);
      const trigger = fixture.componentInstance.trigger;
      vi.spyOn(trigger, 'closeContextMenu').mockReturnValue(undefined);
      trigger.openContextMenu();
      fixture.detectChanges();
      flush();
      changeEmitter.emit('ltr');
      expect(trigger.closeContextMenu).toHaveBeenCalledTimes(1);
      changeEmitter.complete();
    }));
  });

  describe('cursor mode', () => {
    let fixture: ComponentFixture<RightClickMenu>;

    beforeEach(() => {
      fixture = createComponent(RightClickMenu);
    });

    it('is not opening on click', fakeAsync(() => {
      fixture.componentInstance.triggerArea!.nativeElement.click();
      fixture.detectChanges();
      flush();
      expect(getContextMenuElement()).toBeNull();
    }));

    describe('when opening with right click', () => {
      beforeEach(fakeAsync(() => {
        const event = new MouseEvent('contextmenu', { clientX: 100, clientY: 100 });
        fixture.componentInstance.triggerArea!.nativeElement.dispatchEvent(event);
        fixture.detectChanges();
        flush();
      }));

      it('opens the menu at click position', fakeAsync(() => {
        const contextMenu = getContextMenuElement() as HTMLElement;
        expect(contextMenu).not.toBeNull();
        const rect = contextMenu.getBoundingClientRect();
        expect(rect.top).toBe(100);
        expect(rect.left).toBe(100);
        flush();
      }));

      describe('and right clicking again', () => {
        beforeEach(fakeAsync(() => {
          const event = new MouseEvent('contextmenu', { clientX: 50, clientY: 50 });
          fixture.componentInstance.triggerArea!.nativeElement.dispatchEvent(event);
          fixture.detectChanges();
          flush();
        }));

        it('opens the menu at click position', fakeAsync(() => {
          const contextMenu = getContextMenuElement() as HTMLElement;
          expect(contextMenu).not.toBeNull();
          const rect = contextMenu.getBoundingClientRect();
          expect(rect.top).toBe(50);
          expect(rect.left).toBe(50);
          flush();
        }));
      });

      describe('and clicking outside the menu', () => {
        it('closed the menu', fakeAsync(() => {
          fixture.componentInstance.triggerArea!.nativeElement.click();
          fixture.detectChanges();
          flush();
          expect(getContextMenuElement()).toBeNull();
        }));
      });
    });
  });

  describe('selectable menu item', () => {
    let fixture: ComponentFixture<SelectionMenu>;

    beforeEach(() => {
      fixture = createComponent(SelectionMenu);
      fixture.componentInstance.trigger.openContextMenu();
    });

    it('menu item with selectable should have is-selectable class', fakeAsync(() => {
      const menuItem = overlayContainerElement.querySelector('[nxContextMenuItem]') as HTMLElement;
      expect(menuItem!).toHaveClass('is-selectable');
      flush();
    }));
  });

  describe('multiple menu checkbox', () => {
    let fixture: ComponentFixture<CheckboxMenu>;

    beforeEach(() => {
      fixture = createComponent(CheckboxMenu);
      fixture.componentInstance.trigger.openContextMenu();
    });

    it('should be able to navigate and select item with keyboard', fakeAsync(() => {
      const panel = overlayContainerElement.querySelector('.nx-context-menu');
      const items = Array.from(panel!.querySelectorAll('.nx-context-menu-item')) as HTMLElement[];

      dispatchKeyboardEvent(panel!, 'keydown', DOWN_ARROW);
      // Asserted before any change detection: `openContextMenu()` queued a
      // `focusFirstItem()` in an `afterNextRender` hook, and that re-focuses this same
      // item with the `program` origin, replacing `cdk-keyboard-focused`.
      expect(items[0]!).toHaveClass('cdk-keyboard-focused');
      fixture.detectChanges();

      dispatchKeyboardEvent(items[0]!, 'keydown', ENTER);
      fixture.detectChanges();
      const checkbox = items[0].querySelector('.nx-checkbox__input') as HTMLInputElement;
      expect(checkbox.checked).toBe(true);
      expect(fixture.componentInstance.selected).toEqual(['A']);
      flush();
    }));
  });

  describe('label alignment', () => {
    function getItems(): HTMLElement[] {
      return Array.from(
        overlayContainerElement.querySelectorAll<HTMLElement>('.nx-context-menu-item'),
      );
    }

    it('flags items whose first projected element is an nx-icon', fakeAsync(() => {
      const fixture = createComponent(MixedIconMenu);
      fixture.componentInstance.trigger.openContextMenu();
      fixture.detectChanges();
      flush();

      const [withIcon, withoutIcon, trailingIcon] = getItems();
      expect(withIcon).toHaveClass('nx-context-menu-item--has-leading-icon');
      expect(withoutIcon).not.toHaveClass('nx-context-menu-item--has-leading-icon');
      // A stylistic icon placed after the label must not count as "leading".
      expect(trailingIcon).not.toHaveClass('nx-context-menu-item--has-leading-icon');
    }));

    it('does not flag the internal submenu chevron as a leading icon', fakeAsync(() => {
      const fixture = createComponent(SubmenuParentMenu);
      fixture.componentInstance.trigger.openContextMenu();
      fixture.detectChanges();
      flush();

      const [submenuTrigger] = getItems();
      // The chevron icon is appended by the item template, not projected — it must not flip the flag.
      expect(submenuTrigger).not.toHaveClass('nx-context-menu-item--has-leading-icon');
    }));

    it('updates the leading-icon flag when an icon-bearing item is added to the menu at runtime', fakeAsync(() => {
      const fixture = createComponent(DynamicItemMenu);
      fixture.componentInstance.trigger.openContextMenu();
      fixture.detectChanges();
      flush();

      // Initially only a plain item — no indentation needed.
      const [plain] = getItems();
      expect(plain).not.toHaveClass('nx-context-menu-item--has-leading-icon');

      // Adding an icon-bearing item should re-run detection on existing items.
      fixture.componentInstance.showIconItem = true;
      fixture.detectChanges();
      flush();

      const [, withIcon] = getItems();
      expect(plain).not.toHaveClass('nx-context-menu-item--has-leading-icon');
      expect(withIcon).toHaveClass('nx-context-menu-item--has-leading-icon');
    }));

    it('flags items inside a group whose first projected element is an nx-icon', fakeAsync(() => {
      const fixture = createComponent(GroupedMixedIconMenu);
      fixture.componentInstance.trigger.openContextMenu();
      fixture.detectChanges();
      flush();

      const [withIcon, withoutIcon] = getItems();
      expect(withIcon).toHaveClass('nx-context-menu-item--has-leading-icon');
      expect(withoutIcon).not.toHaveClass('nx-context-menu-item--has-leading-icon');
    }));
  });
});

@Component({
  selector: 'test-grouped-mixed-icon-menu',
  template: `
    <button nxButton="tertiary small" [nxContextMenuTriggerFor]="menu" #triggerEl>
      Toggle menu
    </button>
    <nx-context-menu #menu="nxContextMenu">
      <nx-context-menu-group>
        <button nxContextMenuItem type="button">
          <nx-icon name="settings"></nx-icon>
          With leading icon
        </button>
        <button nxContextMenuItem type="button">Without icon</button>
      </nx-context-menu-group>
    </nx-context-menu>
  `,
  imports: [NxContextMenuModule, NxButtonComponent, NxIconComponent],
})
class GroupedMixedIconMenu {
  @ViewChild(NxContextMenuTriggerDirective)
  trigger!: NxContextMenuTriggerDirective;
}

@Component({
  selector: 'test-mixed-icon-menu',
  template: `
    <button nxButton="tertiary small" [nxContextMenuTriggerFor]="menu" #triggerEl>
      Toggle menu
    </button>
    <nx-context-menu #menu="nxContextMenu">
      <button nxContextMenuItem>
        <nx-icon name="settings"></nx-icon>
        With leading icon
      </button>
      <button nxContextMenuItem>Without icon</button>
      <button nxContextMenuItem>
        Trailing icon
        <nx-icon name="info-circle-o"></nx-icon>
      </button>
    </nx-context-menu>
  `,
  imports: [NxContextMenuModule, NxButtonComponent, NxIconComponent],
})
class MixedIconMenu {
  @ViewChild(NxContextMenuTriggerDirective)
  trigger!: NxContextMenuTriggerDirective;
}

@Component({
  selector: 'test-submenu-parent-menu',
  template: `
    <button nxButton="tertiary small" [nxContextMenuTriggerFor]="rootMenu">Toggle menu</button>
    <nx-context-menu #rootMenu="nxContextMenu">
      <button nxContextMenuItem [nxContextMenuTriggerFor]="subMenu">Has submenu</button>
    </nx-context-menu>
    <nx-context-menu #subMenu="nxContextMenu">
      <button nxContextMenuItem>Sub item</button>
    </nx-context-menu>
  `,
  imports: [NxContextMenuModule, NxButtonComponent],
})
class SubmenuParentMenu {
  @ViewChild(NxContextMenuTriggerDirective)
  trigger!: NxContextMenuTriggerDirective;
}

@Component({
  selector: 'test-dynamic-item-menu',
  template: `
    <button nxButton="tertiary small" [nxContextMenuTriggerFor]="menu" #triggerEl>
      Toggle menu
    </button>
    <nx-context-menu #menu="nxContextMenu">
      <button nxContextMenuItem type="button">Plain item</button>
      @if (showIconItem) {
        <button nxContextMenuItem type="button">
          <nx-icon name="settings"></nx-icon>
          With icon
        </button>
      }
    </nx-context-menu>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxContextMenuModule, NxButtonComponent, NxIconComponent],
})
class DynamicItemMenu {
  @ViewChild(NxContextMenuTriggerDirective)
  trigger!: NxContextMenuTriggerDirective;
  showIconItem = false;
}

@Component({
  selector: 'test-simple-menu',
  template: `
    <button nxButton="tertiary small" [nxContextMenuTriggerFor]="menu" #triggerEl>
      Toggle menu
    </button>
    <nx-context-menu #menu="nxContextMenu" (closed)="closeCallback($event)">
      <button nxContextMenuItem>Item</button>
      <button nxContextMenuItem disabled>Disabled</button>
      <button nxContextMenuItem>
        <nx-icon name="settings"></nx-icon>
        Item with an icon
      </button>
      @for (item of extraItems; track $index) {
        <button nxContextMenuItem>{{ item }}</button>
      }
    </nx-context-menu>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxContextMenuModule, NxButtonComponent, NxIconComponent],
})
class SimpleMenu {
  @ViewChild(NxContextMenuTriggerDirective)
  trigger!: NxContextMenuTriggerDirective;
  @ViewChild('triggerEl', { read: ElementRef })
  triggerEl!: ElementRef<HTMLElement>;
  @ViewChild(NxButtonComponent)
  button!: NxButtonComponent;
  @ViewChild(NxContextMenuComponent)
  menu!: NxContextMenuComponent;
  @ViewChildren(NxContextMenuItemComponent)
  items!: QueryList<NxContextMenuItemComponent>;
  extraItems: string[] = [];
  closeCallback = vi.fn().mockName('menu closed callback');
}

const injectedDocument = document.implementation.createHTMLDocument();

@Component({
  selector: 'test-injected-document-menu',
  template: `
    <button nxButton="tertiary small" [nxContextMenuTriggerFor]="menu" #triggerEl>
      Toggle menu
    </button>
    <nx-context-menu #menu="nxContextMenu" (closed)="closeCallback($event)">
      <button nxContextMenuItem>Item</button>
    </nx-context-menu>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxContextMenuModule, NxButtonComponent],
  providers: [{ provide: DOCUMENT, useValue: injectedDocument }],
})
class InjectedDocumentMenu {
  @ViewChild(NxContextMenuTriggerDirective)
  trigger!: NxContextMenuTriggerDirective;
  closeCallback = vi.fn().mockName('menu closed callback');
}

@Component({
  selector: 'test-override-scroll-strategy-menu',
  template: `
    <button nxButton="tertiary small" [nxContextMenuTriggerFor]="menu" #triggerEl>
      Toggle menu
    </button>
    <nx-context-menu #menu="nxContextMenu" (closed)="closeCallback($event)">
      <button nxContextMenuItem>Item</button>
      <button nxContextMenuItem disabled>Disabled</button>
      <button nxContextMenuItem>
        <nx-icon name="settings"></nx-icon>
        Item with an icon
      </button>
      @for (item of extraItems; track $index) {
        <button nxContextMenuItem>{{ item }}</button>
      }
    </nx-context-menu>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxContextMenuModule, NxButtonComponent, NxIconComponent],
})
class OverrideScrollStrategyMenu {
  constructor(
    @Inject(NX_CONTEXT_MENU_SCROLL_STRATEGY)
    public scrollStrategy: () => ScrollStrategy,
  ) {}
  closeCallback = vi.fn().mockName('menu closed callback');
  extraItems: string[] = [];
}

@Component({
  selector: 'test-selection-menu',
  template: `
    <button nxButton="tertiary small" [nxContextMenuTriggerFor]="menu">Toggle menu</button>
    <nx-context-menu #menu="nxContextMenu" (closed)="closeCallback($event)">
      <button nxContextMenuItem selectable>Item</button>
      <button nxContextMenuItem selectable>Item 2</button>
      <button nxContextMenuItem selectable>
        <nx-icon name="check"></nx-icon>
        Item with an icon
      </button>
    </nx-context-menu>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxContextMenuModule, NxButtonComponent, NxIconComponent],
})
class SelectionMenu {
  @ViewChild(NxContextMenuTriggerDirective)
  trigger!: NxContextMenuTriggerDirective;
  @ViewChildren(NxContextMenuItemComponent)
  items!: QueryList<NxContextMenuItemComponent>;
  closeCallback = vi.fn().mockName('menu closed callback');
}

@Component({
  selector: 'test-nested-menu',
  template: `
    <button
      nxButton="tertiary small"
      [nxContextMenuTriggerFor]="root"
      #rootTrigger="nxContextMenuTrigger"
      #rootTriggerEl
      #rootTriggerButton
    >
      Toggle menu
    </button>

    <button [nxContextMenuTriggerFor]="levelTwo" #alternateTrigger="nxContextMenuTrigger">
      Toggle alternate menu
    </button>

    <nx-context-menu #root="nxContextMenu" (closed)="rootCloseCallback($event)">
      <button
        nxContextMenuItem
        id="level-one-trigger"
        [nxContextMenuTriggerFor]="levelOne"
        #levelOneTrigger="nxContextMenuTrigger"
      >
        One
      </button>
      <button nxContextMenuItem>Two</button>
      @if (showLazy) {
        <button
          nxContextMenuItem
          id="lazy-trigger"
          [nxContextMenuTriggerFor]="lazy"
          #lazyTrigger="nxContextMenuTrigger"
        >
          Three
        </button>
      }
    </nx-context-menu>

    <nx-context-menu #levelOne="nxContextMenu" (closed)="levelOneCloseCallback($event)">
      <button nxContextMenuItem>Four</button>
      <button
        nxContextMenuItem
        id="level-two-trigger"
        [nxContextMenuTriggerFor]="levelTwo"
        #levelTwoTrigger="nxContextMenuTrigger"
      >
        Five
      </button>
      <button nxContextMenuItem>Six</button>
    </nx-context-menu>

    <nx-context-menu #levelTwo="nxContextMenu" (closed)="levelTwoCloseCallback($event)">
      <button nxContextMenuItem>Seven</button>
      <button nxContextMenuItem>Eight</button>
      <button nxContextMenuItem>Nine</button>
    </nx-context-menu>

    <nx-context-menu #lazy="nxContextMenu">
      <button nxContextMenuItem>Ten</button>
      <button nxContextMenuItem>Eleven</button>
      <button nxContextMenuItem>Twelve</button>
    </nx-context-menu>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxContextMenuModule, NxButtonComponent],
})
class NestedMenu {
  @ViewChild('root')
  rootMenu!: NxContextMenuComponent;
  @ViewChild('rootTrigger')
  rootTrigger!: NxContextMenuTriggerDirective;
  @ViewChild('rootTriggerEl', { read: ElementRef })
  rootTriggerEl!: ElementRef<HTMLElement>;
  @ViewChild('rootTriggerEl', { read: NxButtonComponent })
  rootButtonEl!: NxButtonComponent;
  @ViewChild('alternateTrigger')
  alternateTrigger!: NxContextMenuTriggerDirective;
  readonly rootCloseCallback = vi.fn().mockName('root menu closed callback');

  @ViewChild('levelOne')
  levelOneMenu!: NxContextMenuComponent;
  @ViewChild('levelOneTrigger')
  levelOneTrigger!: NxContextMenuTriggerDirective;
  readonly levelOneCloseCallback = vi.fn().mockName('level one menu closed callback');

  @ViewChild('levelTwo')
  levelTwoMenu!: NxContextMenuComponent;
  @ViewChild('levelTwoTrigger')
  levelTwoTrigger!: NxContextMenuTriggerDirective;
  readonly levelTwoCloseCallback = vi.fn().mockName('level one menu closed callback');

  @ViewChild('lazy')
  lazyMenu!: NxContextMenuComponent;
  @ViewChild('lazyTrigger')
  lazyTrigger!: NxContextMenuTriggerDirective;
  showLazy = false;
}

@Component({
  selector: 'test-nested-menu-custom-elevation',
  template: `
    <button [nxContextMenuTriggerFor]="root" #rootTrigger="nxContextMenuTrigger">
      Toggle menu
    </button>

    <nx-context-menu #root="nxContextMenu">
      <button
        nxContextMenuItem
        [nxContextMenuTriggerFor]="levelOne"
        #levelOneTrigger="nxContextMenuTrigger"
      >
        One
      </button>
    </nx-context-menu>

    <nx-context-menu #levelOne="nxContextMenu" class="mat-elevation-z24">
      <button nxContextMenuItem>Two</button>
    </nx-context-menu>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxContextMenuModule],
})
class NestedMenuCustomElevation {
  @ViewChild('rootTrigger')
  rootTrigger!: NxContextMenuTriggerDirective;
  @ViewChild('levelOneTrigger')
  levelOneTrigger!: NxContextMenuTriggerDirective;
}

@Component({
  selector: 'test-nested-menu-repeater',
  template: `
    <button [nxContextMenuTriggerFor]="root" #rootTriggerEl>Toggle menu</button>
    <nx-context-menu #root="nxContextMenu">
      @for (item of items; track item) {
        <button nxContextMenuItem class="level-one-trigger" [nxContextMenuTriggerFor]="levelOne">
          {{ item }}
        </button>
      }
    </nx-context-menu>

    <nx-context-menu #levelOne="nxContextMenu">
      <button nxContextMenuItem>Four</button>
      <button nxContextMenuItem>Five</button>
    </nx-context-menu>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxContextMenuModule],
})
class NestedMenuRepeater {
  @ViewChild('rootTriggerEl')
  rootTriggerEl!: ElementRef<HTMLElement>;
  @ViewChild('levelOneTrigger')
  levelOneTrigger!: NxContextMenuTriggerDirective;

  items = ['one', 'two', 'three'];
}

@Component({
  selector: 'test-submenu-declared-inside-parent-menu',
  template: `
    <button [nxContextMenuTriggerFor]="root" #rootTriggerEl>Toggle menu</button>

    <nx-context-menu #root="nxContextMenu">
      <button nxContextMenuItem class="level-one-trigger" [nxContextMenuTriggerFor]="levelOne">
        One
      </button>

      <nx-context-menu #levelOne="nxContextMenu">
        <button nxContextMenuItem class="level-two-item">Two</button>
      </nx-context-menu>
    </nx-context-menu>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxContextMenuModule],
})
class SubmenuDeclaredInsideParentMenu {
  @ViewChild('rootTriggerEl')
  rootTriggerEl!: ElementRef;
}

@Component({
  selector: 'test-simple-lazy-menu',
  template: `
    <button [nxContextMenuTriggerFor]="menu" #triggerEl>Toggle menu</button>

    <nx-context-menu #menu="nxContextMenu">
      <ng-template nxContextMenuContent>
        <button nxContextMenuItem>Item</button>
        <button nxContextMenuItem>Another item</button>
      </ng-template>
    </nx-context-menu>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxContextMenuModule],
})
class SimpleLazyMenu {
  @ViewChild(NxContextMenuTriggerDirective)
  trigger!: NxContextMenuTriggerDirective;
  @ViewChild('triggerEl')
  triggerEl!: ElementRef<HTMLElement>;
  @ViewChildren(NxContextMenuItemComponent)
  items!: QueryList<NxContextMenuItemComponent>;
}

@Component({
  selector: 'test-lazy-menu-with-context',
  template: `
    <button
      [nxContextMenuTriggerFor]="menu"
      [nxContextMenuTriggerData]="{ label: 'one' }"
      #triggerOne="nxContextMenuTrigger"
    >
      One
    </button>

    <button
      [nxContextMenuTriggerFor]="menu"
      [nxContextMenuTriggerData]="{ label: 'two' }"
      #triggerTwo="nxContextMenuTrigger"
    >
      Two
    </button>

    <nx-context-menu #menu="nxContextMenu">
      <ng-template let-label="label" nxContextMenuContent>
        <button nxContextMenuItem>{{ label }}</button>
      </ng-template>
    </nx-context-menu>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxContextMenuModule],
})
class LazyMenuWithContext {
  @ViewChild('triggerOne')
  triggerOne!: NxContextMenuTriggerDirective;
  @ViewChild('triggerTwo')
  triggerTwo!: NxContextMenuTriggerDirective;
}

@Component({
  selector: 'test-dynamic-panel-menu',
  template: `
    <button [nxContextMenuTriggerFor]="one">Toggle menu</button>
    <nx-context-menu #one="nxContextMenu">
      <button nxContextMenuItem>One</button>
    </nx-context-menu>

    <nx-context-menu #two="nxContextMenu">
      <button nxContextMenuItem>Two</button>
    </nx-context-menu>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxContextMenuModule],
})
class DynamicPanelMenu {
  @ViewChild(NxContextMenuTriggerDirective)
  trigger!: NxContextMenuTriggerDirective;
  @ViewChild('one')
  firstMenu!: NxContextMenuComponent;
  @ViewChild('two')
  secondMenu!: NxContextMenuComponent;
}

@Component({
  selector: 'test-right-click-menu',
  template: `
    <div
      #triggerArea
      [nxContextMenuTriggerFor]="menu"
      nxContextMenuTriggerMode="cursor"
      style="height: 200px;"
    ></div>
    <nx-context-menu #menu="nxContextMenu">
      <button nxContextMenuItem>Item</button>
    </nx-context-menu>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxContextMenuModule],
})
class RightClickMenu {
  @ViewChild(NxContextMenuTriggerDirective)
  trigger!: NxContextMenuTriggerDirective;
  @ViewChild('triggerArea', { read: ElementRef })
  triggerArea!: ElementRef<HTMLElement>;
  @ViewChild(NxContextMenuComponent)
  menu!: NxContextMenuComponent;
}

@Component({
  selector: 'test-checkbox-menu',
  template: `
    <button [nxContextMenuTriggerFor]="menu">Toggle menu</button>
    <nx-context-menu #menu="nxContextMenu">
      <nx-checkbox-group [(ngModel)]="selected">
        <nx-context-menu-item-wrap>
          @for (o of options; track o) {
            <div nxContextMenuItem nxContextMenuItemCheckbox disableCloseOnSelect>
              <nx-checkbox [value]="o.value">{{ o.label }}</nx-checkbox>
            </div>
          }
        </nx-context-menu-item-wrap>
      </nx-checkbox-group>
    </nx-context-menu>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxContextMenuModule, NxCheckboxModule, FormsModule],
})
class CheckboxMenu {
  @ViewChild(NxContextMenuTriggerDirective)
  trigger!: NxContextMenuTriggerDirective;
  @ViewChild('triggerArea', { read: ElementRef })
  triggerArea!: ElementRef<HTMLElement>;
  @ViewChild(NxContextMenuComponent)
  menu!: NxContextMenuComponent;

  options = [
    { label: 'Front window', value: 'A' },
    { label: 'Driver Window', value: 'B' },
    { label: 'Rear Window', value: 'C' },
  ];

  selected = [''];
}

@Component({
  selector: 'test-disabled-items-menu',
  template: `
    <button nxButton="tertiary small" [nxContextMenuTriggerFor]="menu" #triggerEl>
      Toggle menu
    </button>
    <nx-context-menu #menu="nxContextMenu">
      <button nxContextMenuItem [disabled]="true" (click)="doSomethingItem()">Item</button>
      <button nxContextMenuItem disabled (click)="doSomethingDisabled()">Disabled</button>
      <button nxContextMenuItem disabled (click)="doSomethingIconItem()">
        <nx-icon name="settings"></nx-icon>
        Item with an icon
      </button>
    </nx-context-menu>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NxContextMenuModule, NxButtonComponent, NxIconComponent],
})
class DisabledItemsMenu {
  @ViewChild(NxContextMenuTriggerDirective)
  trigger!: NxContextMenuTriggerDirective;
  @ViewChild('triggerEl', { read: ElementRef })
  triggerEl!: ElementRef<HTMLElement>;
  @ViewChild(NxButtonComponent)
  button!: NxButtonComponent;
  @ViewChild(NxContextMenuComponent)
  menu!: NxContextMenuComponent;

  doSomethingItem = vi.fn().mockName('itemDisabledClick');
  doSomethingDisabled = vi.fn().mockName('disabledClick');
  doSomethingIconItem = vi.fn().mockName('iconDisabledClick');
}
