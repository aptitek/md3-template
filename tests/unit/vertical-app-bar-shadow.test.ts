import { describe, expect, it, vi } from 'vitest';
import {
  verticalAppBarShadow,
  type ScrollEnvironment,
  type VerticalAppBarBaseNode,
  type VerticalAppBarHost,
  type VerticalAppBarShadowRoot,
} from '../../src/theme/vertical-app-bar-shadow.ts';

function createMockNode(opts?: {
  readonly slotted?: boolean;
  readonly assigned?: readonly unknown[];
  readonly withClassList?: boolean;
}): {
  readonly node: VerticalAppBarBaseNode;
  readonly getReplacedCount: () => number;
  readonly getInserted: () => { readonly pos: string; readonly html: string };
  readonly getToggles: () => ReadonlyArray<
    readonly [string, boolean | undefined]
  >;
  readonly getAttr: (k: string) => string | undefined;
} {
  const attrs = new Map<string, string>(
    opts?.slotted ? [['data-vertical-slotted', 'true']] : []
  );
  const toggles: Array<readonly [string, boolean | undefined]> = [];
  let replaced = 0;
  let inserted = { pos: '', html: '' };

  const assignedList = opts?.assigned;
  const node: VerticalAppBarBaseNode = {
    ...(assignedList !== undefined
      ? {
          assignedElements: vi.fn(
            (_o?: { readonly flatten?: boolean }) => assignedList
          ),
        }
      : {}),
    ...(opts?.withClassList !== false
      ? {
          classList: {
            toggle: (token: string, force?: boolean) => {
              toggles.push([token, force]);
            },
          },
        }
      : {}),
    hasAttribute: (name: string) => attrs.has(name),
    setAttribute: (name: string, value: string) => {
      attrs.set(name, value);
    },
    replaceChildren: () => {
      replaced += 1;
    },
    insertAdjacentHTML: (pos: InsertPosition, html: string) => {
      inserted = { pos, html };
    },
  };

  return {
    node,
    getReplacedCount: () => replaced,
    getInserted: () => inserted,
    getToggles: () => toggles,
    getAttr: (k: string) => attrs.get(k),
  };
}

describe('verticalAppBarShadow DOM upgrade & scroll lifecycle', () => {
  it('upgrades .base idempotently with vertical app bar shadow template and CSS tokens', async () => {
    expect(verticalAppBarShadow.SHADOW_HTML).toContain(
      'data-vertical-app-bar="true"'
    );
    expect(verticalAppBarShadow.SHADOW_HTML).toContain(
      ':host([data-side="left"]) .wrapper'
    );
    expect(verticalAppBarShadow.SHADOW_HTML).toContain(
      ':host([data-side="right"]) .wrapper'
    );
    expect(verticalAppBarShadow.SHADOW_HTML).toContain('slot name="header"');
    expect(verticalAppBarShadow.SHADOW_HTML).toContain('slot name="footer"');

    expect(verticalAppBarShadow.upgradeBase(null)).toBe(false);

    const fresh = createMockNode();
    expect(verticalAppBarShadow.upgradeBase(fresh.node)).toBe(true);
    expect(fresh.getAttr('data-vertical-slotted')).toBe('true');
    expect(fresh.getReplacedCount()).toBe(1);
    expect(fresh.getInserted().pos).toBe('afterbegin');
    expect(fresh.getInserted().html).toBe(verticalAppBarShadow.SHADOW_HTML);

    expect(verticalAppBarShadow.upgradeBase(fresh.node)).toBe(false);
    expect(fresh.getReplacedCount()).toBe(1);

    // Upgrades child m3e-nav-item shadow .outer idempotently (sync and after updateComplete)
    const outerMock = createMockNode();
    let lateOuterReady = false;
    const lateOuterMock = createMockNode();
    let resolveItemUpdate!: (v: boolean) => void;
    const childA = {
      shadowRoot: {
        querySelector: (s: string) => (s === '.outer' ? outerMock.node : null),
      },
    };
    const childB = {
      shadowRoot: {
        querySelector: (s: string) =>
          lateOuterReady && s === '.outer' ? lateOuterMock.node : null,
      },
      updateComplete: new Promise<boolean>((r) => {
        resolveItemUpdate = r;
      }),
    };
    const childNull = { shadowRoot: null };
    const navHost: VerticalAppBarHost = {
      shadowRoot: null,
      updateComplete: Promise.resolve(true),
      setAttribute: () => {},
      querySelectorAll: (sel: string) =>
        sel === 'm3e-nav-item' ? [childA, childB, childNull] : [],
    };
    verticalAppBarShadow.syncNavItems(navHost);
    expect(outerMock.getAttr('data-vertical-item-styled')).toBe('true');
    expect(outerMock.getInserted().pos).toBe('beforebegin');
    expect(outerMock.getInserted().html).toBe(
      verticalAppBarShadow.NAV_ITEM_STYLE_HTML
    );
    // Second call is idempotent
    outerMock.node.insertAdjacentHTML('afterbegin', 'unchanged');
    verticalAppBarShadow.syncNavItems(navHost);
    expect(outerMock.getInserted().html).toBe('unchanged');

    expect(lateOuterMock.getAttr('data-vertical-item-styled')).toBe(undefined);
    lateOuterReady = true;
    resolveItemUpdate(true);
    await childB.updateComplete;
    expect(lateOuterMock.getAttr('data-vertical-item-styled')).toBe('true');
  });

  it('synchronizes top and bottom slot sections with flatten: true and attaches slotchange once', () => {
    expect(() => verticalAppBarShadow.syncSlots(null)).not.toThrow();
    expect(() => verticalAppBarShadow.syncShadow(null)).not.toThrow();

    let headerItems: readonly unknown[] = [{ id: 'logo' }];
    let leadingItems: readonly unknown[] = [];
    let footerItems: readonly unknown[] = [];
    let trailingItems: readonly unknown[] = [{ id: 'action' }];

    const baseMock = createMockNode();
    const topMock = createMockNode();
    const bottomMock = createMockNode();
    const headerSlot = createMockNode({ assigned: headerItems });
    let slotListener: (() => void) | undefined;
    const addListener = vi.fn((type: string, fn: () => void) => {
      if (type === 'slotchange') slotListener = fn;
    });

    const selectors: Record<string, () => VerticalAppBarBaseNode> = {
      '.base': () => baseMock.node,
      '.top-section': () => topMock.node,
      '.bottom-section': () => bottomMock.node,
      'slot[name="header"]': () => headerSlot.node,
      'slot[name="leading"]': () =>
        createMockNode({ assigned: leadingItems }).node,
      'slot[name="footer"]': () =>
        createMockNode({ assigned: footerItems }).node,
      'slot[name="trailing"]': () =>
        createMockNode({ assigned: trailingItems }).node,
    };

    const shadowRoot: VerticalAppBarShadowRoot = {
      addEventListener: addListener,
      querySelector: (sel: string) => selectors[sel]?.() ?? null,
    };

    verticalAppBarShadow.syncShadow(shadowRoot);
    expect(headerSlot.node.assignedElements).toHaveBeenCalledWith({
      flatten: true,
    });
    expect(addListener).toHaveBeenCalledTimes(1);
    expect(topMock.getToggles()).toEqual([['has-content', true]]);
    expect(bottomMock.getToggles()).toEqual([['has-content', true]]);

    verticalAppBarShadow.syncShadow(shadowRoot);
    expect(addListener).toHaveBeenCalledTimes(1);

    headerItems = [];
    selectors['slot[name="header"]'] = () =>
      createMockNode({ assigned: headerItems }).node;
    trailingItems = [];
    slotListener?.();
    expect(topMock.getToggles().at(-1)).toEqual(['has-content', false]);
    expect(bottomMock.getToggles().at(-1)).toEqual(['has-content', false]);

    leadingItems = [{ id: 'menu' }];
    footerItems = [{ id: 'settings' }];
    slotListener?.();
    expect(topMock.getToggles().at(-1)).toEqual(['has-content', true]);
    expect(bottomMock.getToggles().at(-1)).toEqual(['has-content', true]);

    const sparseRoot: VerticalAppBarShadowRoot = {
      querySelector: (sel: string) => {
        if (sel === '.base') return createMockNode().node;
        if (sel === '.top-section') {
          return createMockNode({ withClassList: false }).node;
        }
        if (sel === 'slot[name="header"]') return createMockNode().node;
        if (sel === 'slot[name="leading"]') {
          return {
            ...createMockNode().node,
            assignedElements: () => undefined as unknown as readonly unknown[],
          };
        }
        return null;
      },
    };
    expect(() => verticalAppBarShadow.syncShadow(sparseRoot)).not.toThrow();
  });

  it('resolves scroll offsets and binds default window scroll listeners when globalThis.window exists', () => {
    expect(
      verticalAppBarShadow.resolveScrollOffset({
        getScrollY: () => 48,
        getDocScrollTop: () => 120,
      })
    ).toBe(48);
    expect(
      verticalAppBarShadow.resolveScrollOffset({
        getScrollY: () => 0,
        getDocScrollTop: () => 64,
      })
    ).toBe(64);
    expect(verticalAppBarShadow.resolveScrollOffset({})).toBe(0);
    expect(verticalAppBarShadow.resolveScrollOffset()).toBe(0);

    const prevWin = Object.getOwnPropertyDescriptor(globalThis, 'window');
    const prevDoc = Object.getOwnPropertyDescriptor(globalThis, 'document');

    const fakeWin = {
      scrollY: 32,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: fakeWin,
    });
    expect(verticalAppBarShadow.resolveScrollOffset()).toBe(32);

    fakeWin.scrollY = 0;
    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: { documentElement: { scrollTop: 55 } },
    });
    expect(verticalAppBarShadow.resolveScrollOffset()).toBe(55);

    const winHostAttrs = new Map<string, string>();
    const winHost: VerticalAppBarHost = {
      shadowRoot: null,
      updateComplete: Promise.resolve(true),
      setAttribute: (k, v) => {
        winHostAttrs.set(k, v);
      },
    };
    const winCleanup = verticalAppBarShadow.attachScroll(winHost);
    expect(winHostAttrs.get('data-scrolled')).toBe('true');
    expect(fakeWin.addEventListener).toHaveBeenCalledWith(
      'scroll',
      expect.any(Function),
      { passive: true }
    );
    winCleanup?.();
    expect(fakeWin.removeEventListener).toHaveBeenCalledTimes(1);

    if (prevWin) {
      Object.defineProperty(globalThis, 'window', prevWin);
    } else {
      Reflect.deleteProperty(globalThis, 'window');
    }
    if (prevDoc) {
      Object.defineProperty(globalThis, 'document', prevDoc);
    } else {
      Reflect.deleteProperty(globalThis, 'document');
    }
  });

  it('verifies synchronous and post-updateComplete mount phases, htmlFor bypass, and cleanup', async () => {
    expect(verticalAppBarShadow.mount(null)).toBe(undefined);
    expect(verticalAppBarShadow.attachScroll(null)).toBe(undefined);

    const wrapperMock = createMockNode();
    const baseMock = createMockNode();
    const hostAttrs = new Map<string, string>();
    let scrollHandler: (() => void) | undefined;
    let scrollPos = 0;
    let resolveUpdate!: (val: boolean) => void;
    const deferredUpdate = new Promise<boolean>((r) => {
      resolveUpdate = r;
    });

    const env: ScrollEnvironment = {
      getScrollY: () => scrollPos,
      addEventListener: vi.fn((type: string, fn: () => void) => {
        if (type === 'scroll') scrollHandler = fn;
      }),
      removeEventListener: vi.fn(),
    };

    const host: VerticalAppBarHost = {
      shadowRoot: {
        querySelector: (sel: string) => {
          if (sel === '.base') return baseMock.node;
          if (sel === '.wrapper') return wrapperMock.node;
          return null;
        },
      },
      updateComplete: deferredUpdate,
      setAttribute: (k: string, v: string) => {
        hostAttrs.set(k, v);
      },
    };

    const cleanup = verticalAppBarShadow.mount(host, undefined, env);
    // Assert synchronous mount phase BEFORE updateComplete resolves
    expect(baseMock.getReplacedCount()).toBe(1);
    expect(hostAttrs.get('data-scrolled')).toBe('false');
    expect(wrapperMock.getToggles()).toEqual([['on-scroll', false]]);

    scrollPos = 80;
    scrollHandler?.();
    expect(hostAttrs.get('data-scrolled')).toBe('true');

    scrollPos = 0;
    scrollHandler?.();
    expect(hostAttrs.get('data-scrolled')).toBe('false');

    cleanup?.();
    expect(env.removeEventListener).toHaveBeenCalledWith(
      'scroll',
      scrollHandler
    );

    // Late shadowRoot render resolved on updateComplete with scrollPos > 0
    let shadowReady = false;
    const lateBase = createMockNode();
    const lateWrapper = createMockNode();
    const lateAttrs = new Map<string, string>();
    let resolveLate!: (v: boolean) => void;
    const syncNavOuter = createMockNode();
    const lateNavOuter = createMockNode();
    const lateHost: VerticalAppBarHost = {
      shadowRoot: {
        querySelector: (sel: string) => {
          if (!shadowReady) return null;
          if (sel === '.base') return lateBase.node;
          if (sel === '.wrapper') return lateWrapper.node;
          return null;
        },
      },
      querySelectorAll: (sel: string) =>
        sel === 'm3e-nav-item'
          ? [
              {
                shadowRoot: {
                  querySelector: (s: string) =>
                    s === '.outer' ? syncNavOuter.node : null,
                },
              },
              {
                shadowRoot: {
                  querySelector: (s: string) =>
                    shadowReady && s === '.outer' ? lateNavOuter.node : null,
                },
              },
            ]
          : [],
      updateComplete: new Promise<boolean>((r) => {
        resolveLate = r;
      }),
      setAttribute: (k, v) => {
        lateAttrs.set(k, v);
      },
    };
    let lateScroll = 0;
    verticalAppBarShadow.mount(lateHost, undefined, {
      getScrollY: () => lateScroll,
    });
    expect(lateBase.getReplacedCount()).toBe(0);
    expect(lateAttrs.get('data-scrolled')).toBe('false');
    expect(syncNavOuter.getAttr('data-vertical-item-styled')).toBe('true');
    expect(lateNavOuter.getAttr('data-vertical-item-styled')).toBe(undefined);

    shadowReady = true;
    lateScroll = 96;
    resolveLate(true);
    await lateHost.updateComplete;
    expect(lateBase.getReplacedCount()).toBe(1);
    expect(lateAttrs.get('data-scrolled')).toBe('true');
    expect(lateWrapper.getToggles()).toEqual([['on-scroll', true]]);
    expect(lateNavOuter.getAttr('data-vertical-item-styled')).toBe('true');

    // Late updateComplete with scrollPos === 0 sets data-scrolled="false"
    const zeroAttrs = new Map<string, string>([['data-scrolled', 'true']]);
    let resolveZero!: (v: boolean) => void;
    const zeroHost: VerticalAppBarHost = {
      shadowRoot: null,
      updateComplete: new Promise<boolean>((r) => {
        resolveZero = r;
      }),
      setAttribute: (k, v) => {
        zeroAttrs.set(k, v);
      },
    };
    verticalAppBarShadow.mount(zeroHost, undefined, { getScrollY: () => 0 });
    zeroAttrs.set('data-scrolled', 'stale');
    resolveZero(true);
    await zeroHost.updateComplete;
    expect(zeroAttrs.get('data-scrolled')).toBe('false');

    resolveUpdate(true);
    await deferredUpdate;

    // htmlFor skips window scroll both synchronously and after updateComplete
    const forAttrs = new Map<string, string>();
    const forEnv: ScrollEnvironment = {
      getScrollY: () => 100,
      addEventListener: vi.fn(),
    };
    const forHost: VerticalAppBarHost = {
      shadowRoot: null,
      updateComplete: Promise.resolve(true),
      setAttribute: (k: string, v: string) => {
        forAttrs.set(k, v);
      },
    };
    const forCleanup = verticalAppBarShadow.mount(
      forHost,
      'scroll-pane',
      forEnv
    );
    await forHost.updateComplete;
    expect(forCleanup).toBe(undefined);
    expect(forEnv.addEventListener).not.toHaveBeenCalled();
    expect(forAttrs.has('data-scrolled')).toBe(false);

    const noRemoveCleanup = verticalAppBarShadow.attachScroll(
      forHost,
      undefined,
      {
        getScrollY: () => 0,
        addEventListener: vi.fn(),
      }
    );
    expect(() => noRemoveCleanup?.()).not.toThrow();
    expect(verticalAppBarShadow.SHADOW_HTML).not.toContain(
      '--m3e-app-bar-container-color:var(--theme-surface)'
    );
    expect(verticalAppBarShadow.SHADOW_HTML).not.toContain(
      ':host([data-mode="compact"])'
    );
  });
});
