import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  easeOutCubic,
  getAccordeonMeshController,
  mountAccordeonMeshCanvas,
  resolveEffectiveAccordeonMode,
  stepMeshProgress,
  syncAccordeonMeshHost,
} from '../../src/theme/accordeon-mesh.ts';
import {
  DEFAULT_MESH_PALETTE,
  type MeshCanvasHost,
} from '../../src/theme/accordeon-shaders.ts';
import { createMockWebGlHarness } from './webgl-mock-harness.ts';

function withRestoredGlobals(keys: readonly string[], fn: () => void): void {
  const saved = keys.map(
    (k) => [k, Reflect.get(globalThis, k), k in globalThis] as const
  );
  try {
    fn();
  } finally {
    for (const [k, val, existed] of saved) {
      if (existed) {
        Reflect.set(globalThis, k, val);
      } else {
        Reflect.deleteProperty(globalThis, k);
      }
    }
  }
}

function setupMockObservers(themeState: { primary: string }) {
  let resizeCb: ResizeObserverCallback = () => undefined;
  let resizeTarget: Element | null = null;
  let resizeDisconnected = 0;
  let mutationCb: MutationCallback = () => undefined;
  let mutationTarget: Node | null = null;
  let mutationOptions: MutationObserverInit | undefined;
  let mutationDisconnected = 0;
  let styleElPassed: Element | null = null;

  const docEl = { tag: 'HTML' } as unknown as Element;

  globalThis.ResizeObserver = class {
    constructor(cb: ResizeObserverCallback) {
      resizeCb = cb;
    }
    observe(target: Element) {
      resizeTarget = target;
    }
    unobserve() {}
    disconnect() {
      resizeDisconnected += 1;
    }
  };
  globalThis.MutationObserver = class {
    constructor(cb: MutationCallback) {
      mutationCb = cb;
    }
    observe(target: Node, options?: MutationObserverInit) {
      mutationTarget = target;
      mutationOptions = options;
    }
    disconnect() {
      mutationDisconnected += 1;
    }
    takeRecords() {
      return [];
    }
  };
  Reflect.set(globalThis, 'document', { documentElement: docEl });
  Reflect.set(globalThis, 'getComputedStyle', (el: Element) => {
    if (!el || typeof el !== 'object') throw new Error('invalid style target');
    styleElPassed = el;
    return {
      getPropertyValue: (prop: string) =>
        prop === '--theme-info' ? themeState.primary : '',
    };
  });

  let rafSeq = 10;
  const pendingRaf = new Map<number, FrameRequestCallback>();
  const cancelledRafIds: number[] = [];
  Reflect.set(
    globalThis,
    'requestAnimationFrame',
    (cb: FrameRequestCallback) => {
      rafSeq += 1;
      pendingRaf.set(rafSeq, cb);
      return rafSeq;
    }
  );
  Reflect.set(globalThis, 'cancelAnimationFrame', (id: number) => {
    cancelledRafIds.push(id);
    pendingRaf.delete(id);
  });

  return {
    docEl,
    pendingRaf,
    cancelledRafIds,
    getObserved: () => ({
      resizeTarget,
      mutationTarget,
      mutationOptions,
      styleElPassed,
    }),
    triggerResize: (width: number, height: number) =>
      resizeCb(
        [{ contentRect: { width, height } } as ResizeObserverEntry],
        {} as ResizeObserver
      ),
    triggerMutation: () => mutationCb([], {} as MutationObserver),
    getDisconnects: () => ({ resizeDisconnected, mutationDisconnected }),
  };
}

describe('Accordeon Mesh Animation & Lifecycle Engine', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('computes cubic ease-out curve and pure animation progress steps', () => {
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(0.5)).toBeCloseTo(0.875, 5);
    expect(easeOutCubic(1)).toBe(1);

    const base = {
      current: 0,
      start: 0,
      target: 1,
      startTime: 100,
      duration: 500,
    };
    const before = stepMeshProgress(base, 50);
    expect(before.done).toBe(false);
    expect(before.next.current).toBe(0);

    const mid = stepMeshProgress(base, 350);
    expect(mid.done).toBe(false);
    expect(mid.next.current).toBeCloseTo(0.875, 5);

    const end = stepMeshProgress(base, 600);
    expect(end.done).toBe(true);
    expect(end.next.current).toBe(1);

    const zeroDur = stepMeshProgress({ ...base, duration: 0 }, 101);
    expect(zeroDur.done).toBe(true);
    expect(zeroDur.next.current).toBe(1);
  });

  it('resolves effective mode between css and mesh with WebGL and forceFallback checks', () => {
    withRestoredGlobals(['window'], () => {
      Reflect.deleteProperty(globalThis, 'window');
      expect(resolveEffectiveAccordeonMode({})).toBe('css');
      expect(resolveEffectiveAccordeonMode({ mode: 'css' })).toBe('css');
      expect(resolveEffectiveAccordeonMode({ mode: 'mesh' })).toBe('css');

      Reflect.set(globalThis, 'window', {
        WebGLRenderingContext: function Gl() {},
      });
      expect(resolveEffectiveAccordeonMode({ mode: 'css' })).toBe('css');
      expect(resolveEffectiveAccordeonMode({ mode: 'mesh' })).toBe('mesh');
      expect(
        resolveEffectiveAccordeonMode({ mode: 'mesh', forceFallback: true })
      ).toBe('css');
    });
  });

  it('switches root host data-mode to css fallback when WebGL context acquisition fails at mount', () => {
    expect(mountAccordeonMeshCanvas(null)).toBeUndefined();
    expect(
      mountAccordeonMeshCanvas({ getContext: () => null })
    ).toBeUndefined();
    expect(getAccordeonMeshController(null)).toBeUndefined();
    syncAccordeonMeshHost(null, true);

    const rootAttrs = new Map<string, string>([['data-mode', 'mesh']]);
    const mockRoot = {
      setAttribute: (k: string, v: string) => {
        rootAttrs.set(k, v);
      },
    } as unknown as Element;

    const noGlCanvas: MeshCanvasHost = {
      closest: (sel) => (sel === '.accordeon_root' ? mockRoot : null),
      getContext: () => null,
    };
    expect(mountAccordeonMeshCanvas(noGlCanvas)).toBeUndefined();
    expect(rootAttrs.get('data-mode')).toBe('css');

    const parentFallbackAttrs = new Map<string, string>();
    const parentEl = {
      setAttribute: (k: string, v: string) => {
        parentFallbackAttrs.set(k, v);
      },
    } as unknown as Element;
    expect(
      mountAccordeonMeshCanvas({ parentElement: parentEl })
    ).toBeUndefined();
    expect(parentFallbackAttrs.get('data-mode')).toBe('css');
  });

  it('mounts WebGL canvas, verifies observer targets/options, multi-frame RAF, cancellation, and cleanup', () => {
    const keys = [
      'ResizeObserver',
      'MutationObserver',
      'document',
      'getComputedStyle',
      'requestAnimationFrame',
      'cancelAnimationFrame',
      'Element',
    ];
    withRestoredGlobals(keys, () => {
      const harness = createMockWebGlHarness();
      const themeState = { primary: '#2aa198' };
      const obs = setupMockObservers(themeState);
      class MockDomElement {}
      Reflect.set(globalThis, 'Element', MockDomElement);

      const rootEl = { setAttribute: vi.fn() } as unknown as Element;
      const parentEl = new MockDomElement() as unknown as Element;
      const canvasAttrs: Record<string, string> = {
        'data-folded': 'false',
        'data-folds': '3',
        'data-depth': '0.32',
        'data-radius': '0.04',
        'data-segments': '12',
      };
      const canvas = Object.assign(new MockDomElement(), {
        clientWidth: 400,
        clientHeight: 200,
        parentElement: parentEl,
        getAttribute: (name: string) => canvasAttrs[name] ?? null,
        setAttribute: (name: string, val: string) => {
          canvasAttrs[name] = val;
        },
        closest: () => rootEl,
        getContext: () => harness.gl,
      }) as unknown as MeshCanvasHost;

      const cleanup = mountAccordeonMeshCanvas(canvas);
      const ctrl = getAccordeonMeshController(rootEl);
      expect(typeof cleanup).toBe('function');
      expect(ctrl).toBe(getAccordeonMeshController(canvas));
      if (!cleanup || !ctrl) return;

      expect(obs.getObserved()).toEqual({
        resizeTarget: parentEl,
        mutationTarget: obs.docEl,
        mutationOptions: {
          attributes: true,
          attributeFilter: ['data-theme', 'data-color-mode', 'style'],
        },
        styleElPassed: canvas as unknown as Element,
      });
      expect(harness.getStats().drawCalls).toBe(1);
      expect(harness.getStats().lastDrawCount).toBe(12 * 2 * 6);
      expect(harness.uniforms.get('uFolds')).toBe(3);
      expect(harness.uniforms.get('uDepth')).toBe(0.32);
      expect(harness.uniforms.get('uRadius')).toBe(0.04);
      expect(ctrl.getProgress()).toBe(0);

      ctrl.animateTo(0);
      expect(obs.pendingRaf.size).toBe(0);
      expect(obs.cancelledRafIds).toEqual([]);

      themeState.primary = '#cb4b16';
      syncAccordeonMeshHost(rootEl, true);
      expect(canvasAttrs['data-animating']).toBe('true');
      expect(obs.pendingRaf.size).toBe(1);
      const [id1, cb1] = [...obs.pendingRaf.entries()][0] as [
        number,
        FrameRequestCallback,
      ];
      obs.pendingRaf.delete(id1);
      cb1(performance.now() + 250);
      expect(harness.getStats().drawCalls).toBe(2);
      expect(harness.uniforms.get('uAccentColor')).toEqual([
        0.796, 0.294, 0.086,
      ]);
      expect(harness.uniforms.get('uFoldProgress')).toBeCloseTo(0.875, 3);
      expect(obs.pendingRaf.size).toBe(1);
      const id2 = [...obs.pendingRaf.keys()][0];

      // Reversing mid-animation cancels id2 and schedules id3
      syncAccordeonMeshHost(rootEl, false);
      expect(obs.cancelledRafIds).toEqual([id2]);
      const [id3, cb3] = [...obs.pendingRaf.entries()][0] as [
        number,
        FrameRequestCallback,
      ];
      obs.pendingRaf.delete(id3);
      cb3(performance.now() + 600);
      expect(ctrl.getProgress()).toBe(0);
      expect(canvasAttrs['data-animating']).toBe('false');
      expect(obs.pendingRaf.size).toBe(0);

      obs.triggerResize(800, 400);
      expect(harness.getStats().viewportRect).toEqual([0, 0, 800, 400]);

      themeState.primary = '#39ff14';
      obs.triggerMutation();
      expect(harness.uniforms.get('uAccentColor')).toEqual([0.224, 1, 0.078]);

      ctrl.setTextureSource({} as unknown as TexImageSource);
      expect(harness.uniforms.get('uHasTexture')).toBe(1);

      // Start an animation right before unmount so cleanup() cancels active RAF
      syncAccordeonMeshHost(rootEl, true);
      const unmountRafId = [...obs.pendingRaf.keys()][0] ?? 0;
      cleanup();
      const cancelCountAfterUnmount = obs.cancelledRafIds.length;
      expect(obs.cancelledRafIds.at(-1)).toBe(unmountRafId);
      expect(obs.getDisconnects()).toEqual({
        resizeDisconnected: 1,
        mutationDisconnected: 1,
      });
      expect(harness.getStats().lostContextCount).toBe(1);
      cleanup();
      expect(obs.cancelledRafIds).toHaveLength(cancelCountAfterUnmount);
      expect(getAccordeonMeshController(rootEl)).toBeUndefined();
      expect(getAccordeonMeshController(canvas)).toBeUndefined();
    });
  });

  it('covers setTimeout/clearTimeout fallbacks and plain object style target fallback', () => {
    const keys = [
      'ResizeObserver',
      'MutationObserver',
      'document',
      'getComputedStyle',
      'requestAnimationFrame',
      'cancelAnimationFrame',
      'Element',
    ];
    withRestoredGlobals(keys, () => {
      const harness = createMockWebGlHarness();
      const themeState = { primary: '#268bd2' };
      const obs = setupMockObservers(themeState);
      class MockDomElement {}
      Reflect.set(globalThis, 'Element', MockDomElement);
      Reflect.deleteProperty(globalThis, 'requestAnimationFrame');
      Reflect.deleteProperty(globalThis, 'cancelAnimationFrame');
      const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout');

      const plainCanvas: MeshCanvasHost = {
        getAttribute: (k) => (k === 'data-folded' ? 'true' : null),
        getContext: () => harness.gl,
      };
      const cleanupPlain = mountAccordeonMeshCanvas(plainCanvas);
      const ctrl = getAccordeonMeshController(plainCanvas);
      expect(obs.getObserved().styleElPassed).toBe(obs.docEl);
      expect(obs.getObserved().resizeTarget).toBeNull();
      expect(typeof ctrl?.getProgress).toBe('function');
      if (!ctrl || !cleanupPlain) return;

      expect(ctrl.getProgress()).toBe(1);
      ctrl.animateTo(0);
      ctrl.animateTo(1);
      ctrl.animateTo(0);
      expect(clearTimeoutSpy).toHaveBeenCalled();
      vi.advanceTimersByTime(600);
      expect(ctrl.getProgress()).toBe(0);
      cleanupPlain();
      clearTimeoutSpy.mockRestore();
    });
  });

  it('covers canvas instanceof Element resize fallback and missing DOM observer globals', () => {
    const keys = [
      'ResizeObserver',
      'MutationObserver',
      'document',
      'getComputedStyle',
      'Element',
    ];
    withRestoredGlobals(keys, () => {
      const harness = createMockWebGlHarness();
      class MockDomElement {}
      Reflect.set(globalThis, 'Element', MockDomElement);
      const obs = setupMockObservers({ primary: '#268bd2' });
      Reflect.deleteProperty(globalThis, 'getComputedStyle');
      Reflect.deleteProperty(globalThis, 'document');

      const elCanvas = Object.assign(new MockDomElement(), {
        getContext: () => harness.gl,
      }) as unknown as MeshCanvasHost;
      const cleanupEl = mountAccordeonMeshCanvas(elCanvas);
      expect(obs.getObserved().resizeTarget).toBe(
        elCanvas as unknown as Element
      );
      expect(harness.uniforms.get('uLandColor')).toEqual(
        DEFAULT_MESH_PALETTE.land
      );
      cleanupEl?.();

      Reflect.set(globalThis, 'document', { documentElement: {} as Element });
      Reflect.deleteProperty(globalThis, 'ResizeObserver');
      Reflect.deleteProperty(globalThis, 'MutationObserver');
      const noObsCleanup = mountAccordeonMeshCanvas({
        parentElement: {} as Element,
        getContext: () => harness.gl,
      });
      noObsCleanup?.();

      Reflect.deleteProperty(globalThis, 'Element');
      const minimalCleanup = mountAccordeonMeshCanvas({
        getContext: () => harness.gl,
      });
      minimalCleanup?.();
      expect(typeof resolveEffectiveAccordeonMode).toBe('function');
      expect(typeof syncAccordeonMeshHost).toBe('function');
    });
  });
});
