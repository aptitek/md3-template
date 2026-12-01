import { afterEach, describe, expect, it, vi } from 'vitest';
import { galaxyRuntime } from '../../src/theme/galaxy-runtime.ts';
import {
  DEFAULT_GALAXY_PALETTE,
  galaxyShaders,
  type GalaxyCanvasHost,
} from '../../src/theme/galaxy-shaders.ts';
import { createMockWebGlHarness } from './webgl-mock-harness.ts';

const SAVED = {
  doc: globalThis.document,
  el: globalThis.Element,
  gcs: globalThis.getComputedStyle,
  raf: globalThis.requestAnimationFrame,
  caf: globalThis.cancelAnimationFrame,
  ro: globalThis.ResizeObserver,
  mo: globalThis.MutationObserver,
};

function setGlobal(key: string, val: unknown): void {
  if (val === undefined) {
    Reflect.deleteProperty(globalThis, key);
    return;
  }
  Object.defineProperty(globalThis, key, {
    value: val,
    configurable: true,
    writable: true,
  });
}

afterEach(() => {
  setGlobal('document', SAVED.doc);
  setGlobal('Element', SAVED.el);
  setGlobal('getComputedStyle', SAVED.gcs);
  setGlobal('requestAnimationFrame', SAVED.raf);
  setGlobal('cancelAnimationFrame', SAVED.caf);
  setGlobal('ResizeObserver', SAVED.ro);
  setGlobal('MutationObserver', SAVED.mo);
  vi.restoreAllMocks();
  vi.useRealTimers();
});

class FakeEl {
  readonly attrs = new Map<string, string>();
  setAttribute(k: string, v: string): void {
    this.attrs.set(k, v);
  }
}

describe('Galaxy Runtime Lifecycle, Pointer Smoothing & Observers', () => {
  it('interpolates pointer state deterministically via stepGalaxyPointer', () => {
    const stepped = galaxyRuntime.stepGalaxyPointer(
      { x: 0.5, y: 0.5, active: 0 },
      { x: 1, y: 0, active: 1 },
      0.2
    );
    expect(stepped.x).toBeCloseTo(0.6, 6);
    expect(stepped.y).toBeCloseTo(0.4, 6);
    expect(stepped.active).toBeCloseTo(0.2, 6);

    const defAlpha = galaxyRuntime.stepGalaxyPointer(
      { x: 0, y: 1, active: 0 },
      { x: 1, y: 0, active: 1 }
    );
    expect(defAlpha.x).toBeCloseTo(0.08, 6);
    expect(defAlpha.y).toBeCloseTo(0.92, 6);
    expect(defAlpha.active).toBeCloseTo(0.08, 6);
  });

  it('handles null mounts, fallback mode marking on WebGL failure, and parentElement fallback', () => {
    const cfg = galaxyShaders.resolveGalaxyConfig({ disableAnimation: true });
    expect(galaxyRuntime.mount(null, cfg)).toBeUndefined();
    expect(galaxyRuntime.mountCanvas(null)).toBeUndefined();
    expect(galaxyRuntime.getInstance(null)).toBeUndefined();
    expect(galaxyRuntime.getInstance(undefined)).toBeUndefined();

    const root = new FakeEl() as unknown as Element;
    const failCanvas: GalaxyCanvasHost = {
      closest: () => root,
      getContext: () => null,
    };
    expect(galaxyRuntime.mount(failCanvas, cfg)).toBeUndefined();
    expect((root as unknown as FakeEl).attrs.get('data-mode')).toBe('fallback');

    const orphanFail: GalaxyCanvasHost = { getContext: () => null };
    expect(galaxyRuntime.mount(orphanFail, cfg)).toBeUndefined();

    const parentRoot = new FakeEl() as unknown as Element;
    const parentFail: GalaxyCanvasHost = {
      parentElement: parentRoot,
      getContext: () => null,
    };
    expect(galaxyRuntime.mount(parentFail, cfg)).toBeUndefined();
    expect((parentRoot as unknown as FakeEl).attrs.get('data-mode')).toBe(
      'fallback'
    );

    const cancelZero = vi.fn();
    setGlobal('cancelAnimationFrame', cancelZero);
    const harness = createMockWebGlHarness();
    const frozenCanvas: GalaxyCanvasHost = {
      clientWidth: 100,
      clientHeight: 100,
      getContext: () => harness.gl,
    };
    const cleanupFrozen = galaxyRuntime.mount(frozenCanvas, cfg);
    cleanupFrozen?.();
    expect(cancelZero).toHaveBeenCalledTimes(0);

    // Null/unmounted hosts and missing getBoundingClientRect are safe
    galaxyRuntime.syncRoot(null, cfg);
    galaxyRuntime.handlePointerLeave(null);
    galaxyRuntime.handlePointerMove(null, true, {
      clientX: 10,
      clientY: 10,
      currentTarget: {},
    });
  });

  it('drives rAF loop, ResizeObserver, MutationObserver, theme sampling, and pointer interactions', () => {
    setGlobal('Element', FakeEl);
    const docRoot = new FakeEl();
    setGlobal('document', { documentElement: docRoot });

    const cssVars = new Map<string, string>([
      ['--theme-background', '#fdf6e3'],
      ['--theme-surface', '#eee8d5'],
      ['--colors-red', '#dc322f'],
      ['--colors-yellow', '#b58900'],
      ['--colors-blue', '#268bd2'],
      ['--colors-base3', '#fdf6e3'],
    ]);
    setGlobal('getComputedStyle', () => ({
      getPropertyValue: (k: string) => cssVars.get(k) ?? '',
    }));

    const rafQueue = new Map<number, (ms: number) => void>();
    let nextRaf = 10;
    const cancelSpy = vi.fn((id: number) => void rafQueue.delete(id));
    setGlobal('requestAnimationFrame', (cb: (ms: number) => void) => {
      nextRaf += 1;
      rafQueue.set(nextRaf, cb);
      return nextRaf;
    });
    setGlobal('cancelAnimationFrame', cancelSpy);

    let resizeCb:
      | ((
          entries: ReadonlyArray<{
            contentRect: { width: number; height: number };
          }>
        ) => void)
      | undefined;
    const roDisconnect = vi.fn();
    let observedHost: unknown = null;
    setGlobal(
      'ResizeObserver',
      class {
        constructor(cb: typeof resizeCb) {
          resizeCb = cb;
        }
        observe(el: unknown): void {
          observedHost = el;
        }
        disconnect(): void {
          roDisconnect();
        }
      }
    );

    let mutationCb: (() => void) | undefined;
    let mutationOpts: unknown = null;
    const moDisconnect = vi.fn();
    setGlobal(
      'MutationObserver',
      class {
        constructor(cb: () => void) {
          mutationCb = cb;
        }
        observe(_el: unknown, opts: unknown): void {
          mutationOpts = opts;
        }
        disconnect(): void {
          moDisconnect();
        }
      }
    );

    vi.spyOn(performance, 'now').mockReturnValue(1000);
    const harness = createMockWebGlHarness();
    const rootEl = new FakeEl() as unknown as Element;
    const canvasHost = Object.assign(new FakeEl(), {
      clientWidth: 600,
      clientHeight: 300,
      parentElement: rootEl,
      closest: (sel: string) => (sel === '.galaxy_root' ? rootEl : null),
      getContext: () => harness.gl,
    }) as unknown as GalaxyCanvasHost;

    const cleanup = galaxyRuntime.mountCanvas(canvasHost);
    expect(typeof cleanup).toBe('function');
    expect(observedHost).toBe(rootEl);
    expect(mutationOpts).toEqual({
      attributes: true,
      attributeFilter: ['data-theme', 'data-color-mode', 'style'],
    });
    expect(galaxyRuntime.getInstance(canvasHost)).toBe(
      galaxyRuntime.getInstance(rootEl)
    );
    expect(harness.uniforms.get('uBgColor')).toEqual([0.992, 0.965, 0.89]);

    const rect = { left: 100, top: 50, width: 400, height: 200 };
    galaxyRuntime.handlePointerMove(rootEl, false, {
      clientX: 300,
      clientY: 150,
      currentTarget: { getBoundingClientRect: () => rect },
    });
    const [firstTick] = rafQueue.values();
    const drawsBeforeSkip = harness.getStats().drawCalls;
    setGlobal('document', { documentElement: docRoot, hidden: true });
    firstTick?.(1500);
    expect(harness.getStats().drawCalls).toBe(drawsBeforeSkip);
    setGlobal('document', { documentElement: docRoot, hidden: false });
    firstTick?.(2000);
    expect(harness.uniforms.get('uTime')).toBeCloseTo(1, 6);
    expect(harness.uniforms.get('uMouseActiveFactor')).toBe(0);

    galaxyRuntime.handlePointerMove(rootEl, true, {
      clientX: 500,
      clientY: 50,
      currentTarget: { getBoundingClientRect: () => rect },
    });
    const secondTick = [...rafQueue.values()].at(-1);
    secondTick?.(2500);
    expect(harness.uniforms.get('uMouse')).toEqual([0.54, 0.54]);
    expect(harness.uniforms.get('uMouseActiveFactor')).toBeCloseTo(0.08, 6);
    galaxyRuntime.handlePointerMove(rootEl, true, {
      clientX: 120,
      clientY: 100,
      currentTarget: { getBoundingClientRect: () => rect },
    });
    galaxyRuntime.getInstance(rootEl)?.renderFrame(2516);
    expect(
      (harness.uniforms.get('uMouse') as readonly [number, number])[0]
    ).toBeLessThan(0.54);

    galaxyRuntime.handlePointerMove(rootEl, true, {
      clientX: -50,
      clientY: 999,
      currentTarget: {
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }),
      },
    });
    galaxyRuntime.handlePointerMove(rootEl, true, { clientX: 10, clientY: 10 });

    resizeCb?.([{ contentRect: { width: 900, height: 450 } }]);
    expect(harness.uniforms.get('uResolution')).toEqual([675, 338, 2]);

    cssVars.set('--theme-background', '#002b36');
    mutationCb?.();
    expect(harness.uniforms.get('uBgColor')).toEqual([0, 0.169, 0.212]);

    const frozenCfg = galaxyShaders.resolveGalaxyConfig({
      disableAnimation: true,
      spikeCount: 8,
    });
    const lastScheduledBeforeFreeze = [...rafQueue.keys()].at(-1);
    const queuedBeforeFreeze = rafQueue.size;
    galaxyRuntime.syncRoot(rootEl, frozenCfg);
    expect(harness.uniforms.get('uSpikeCount')).toBe(8);
    expect(cancelSpy).toHaveBeenCalledWith(lastScheduledBeforeFreeze);
    expect(rafQueue.size).toBe(queuedBeforeFreeze - 1);

    const resumedCfg = galaxyShaders.resolveGalaxyConfig({
      disableAnimation: false,
      spikeCount: 4,
    });
    galaxyRuntime.syncRoot(rootEl, resumedCfg);
    expect(rafQueue.size).toBe(queuedBeforeFreeze);
    const resumedRafId = [...rafQueue.keys()].at(-1);
    galaxyRuntime.syncRoot(rootEl, frozenCfg);
    expect(cancelSpy).toHaveBeenCalledWith(resumedRafId);

    galaxyRuntime.handlePointerLeave(rootEl);
    expect(harness.uniforms.get('uMouse')).toEqual([0.5, 0.5]);
    expect(harness.uniforms.get('uMouseActiveFactor')).toBe(0);

    const cancelsBeforeCleanup = cancelSpy.mock.calls.length;
    cleanup!();
    expect(roDisconnect).toHaveBeenCalledTimes(1);
    expect(moDisconnect).toHaveBeenCalledTimes(1);
    expect(cancelSpy).toHaveBeenCalledTimes(cancelsBeforeCleanup);
    cleanup!();
    expect(cancelSpy).toHaveBeenCalledTimes(cancelsBeforeCleanup);
    expect(galaxyRuntime.getInstance(canvasHost)).toBeUndefined();
    expect(galaxyRuntime.getInstance(rootEl)).toBeUndefined();
  });

  it('supports setTimeout timer fallback when rAF and observers are unavailable in headless environments', () => {
    vi.useFakeTimers();
    setGlobal('document', undefined);
    setGlobal('Element', FakeEl);
    setGlobal('getComputedStyle', undefined);
    setGlobal('requestAnimationFrame', undefined);
    setGlobal('cancelAnimationFrame', undefined);
    setGlobal('ResizeObserver', undefined);
    setGlobal('MutationObserver', undefined);

    const harness = createMockWebGlHarness();
    const canvas = Object.assign(new FakeEl(), {
      clientWidth: 320,
      clientHeight: 160,
      getContext: () => harness.gl,
    }) as unknown as GalaxyCanvasHost;

    const cleanup = galaxyRuntime.mount(
      canvas,
      galaxyShaders.resolveGalaxyConfig({ spikeCount: 3 })
    );
    expect(harness.uniforms.get('uBgColor')).toEqual(DEFAULT_GALAXY_PALETTE.bg);
    expect(harness.uniforms.get('uSpikeCount')).toBe(3);

    const beforeDraws = harness.getStats().drawCalls;
    vi.advanceTimersByTime(60);
    expect(harness.getStats().drawCalls).toBeGreaterThan(beforeDraws);

    galaxyRuntime.getInstance(canvas)?.renderFrame(500);
    cleanup?.();
    expect(harness.getStats().lostContextCount).toBe(1);
    expect(typeof galaxyRuntime.mountCanvas).toBe('function');
  });
});
