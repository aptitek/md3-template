import { describe, expect, it, vi } from 'vitest';
import { mapRuntime } from '../../src/theme/map-runtime.ts';
import { mapState } from '../../src/theme/map-state.ts';

type MountOpts = NonNullable<Parameters<typeof mapRuntime.mountHost>[2]>;
type MapFactory = NonNullable<MountOpts['factory']>;
type MapInstanceLike = ReturnType<MapFactory['mount']>;

type FakeEl = {
  readonly className: string;
  readonly attrs: Map<string, string>;
  readonly children: Record<string, FakeEl>;
  readonly listeners: Record<
    string,
    ((e: { readonly stopPropagation: () => void }) => void)[]
  >;
  readonly getAttribute: (k: string) => string | null;
  readonly setAttribute: (k: string, v: string) => void;
  readonly querySelector: (sel: string) => FakeEl | null;
  closest: (sel: string) => FakeEl | null;
  readonly addEventListener: (
    type: string,
    fn: (e: { readonly stopPropagation: () => void }) => void
  ) => void;
};

function makeFakeElement(cls: string): FakeEl {
  const attrs = new Map<string, string>();
  const children: Record<string, FakeEl> = {};
  const listeners: Record<
    string,
    ((e: { readonly stopPropagation: () => void }) => void)[]
  > = {};
  const el: FakeEl = {
    className: cls,
    attrs,
    children,
    listeners,
    getAttribute: (k) => attrs.get(k) ?? null,
    setAttribute: (k, v) => {
      attrs.set(k, v);
    },
    querySelector: (sel) => children[sel] ?? null,
    closest: (sel) => (sel === `.${cls}` ? el : null),
    addEventListener: (type, fn) => {
      listeners[type] = [...(listeners[type] ?? []), fn];
    },
  };
  return el;
}

describe('map-runtime camera and fold orchestration', () => {
  it('mounts MapLibre via factory, attaches MapPin marker, runs camera actions, and unfolds into 3D', () => {
    vi.useFakeTimers();
    const root = makeFakeElement('map_root');
    const acc = makeFakeElement('accordeon_root');
    const pin = makeFakeElement('map_pin_anchor');
    const host = makeFakeElement('map_canvas_host');
    root.children['.accordeon_root'] = acc;
    root.children['.map_pin_anchor'] = pin;
    root.children['.maplibregl-canvas'] = makeFakeElement('maplibregl-canvas');
    host.closest = (sel: string) => (sel === '.map_root' ? root : null);

    const calls: string[] = [];
    const easeArgs: unknown[] = [];
    const flyArgs: unknown[] = [];
    const fakeMap: MapInstanceLike = {
      easeTo: (o) => {
        easeArgs.push(o);
        calls.push('easeTo');
      },
      flyTo: (o) => {
        flyArgs.push(o);
        calls.push('flyTo');
      },
      zoomIn: () => calls.push('zoomIn'),
      zoomOut: () => calls.push('zoomOut'),
      resize: () => calls.push('resize'),
      remove: () => calls.push('remove'),
    };
    const factory: MapFactory = {
      mount: ({ pinEl }) => {
        if (pinEl) calls.push('marker');
        return fakeMap;
      },
    };

    const foldEvents: boolean[] = [];
    const st = mapState.resolveState({
      latitude: 48.7118,
      longitude: 2.1698,
    });
    mapRuntime.mountHost(null, st);
    mapRuntime.mountHost(host as unknown as HTMLElement, st, {
      factory,
      onFoldChange: (f) => foldEvents.push(f),
    });
    expect(calls).toEqual(['marker']);

    // Auto-unfold timer (260ms) + 3D tilt timer (620ms)
    vi.advanceTimersByTime(1000);
    expect(root.attrs.get('data-folded')).toBe('false');
    expect(acc.attrs.get('aria-expanded')).toBe('true');
    expect(foldEvents).toEqual([false]);
    expect(calls).toEqual(['marker', 'resize', 'easeTo']);

    // Click when unfolded stops propagation; click when folded lets Accordeon toggle
    let stopped = 0;
    host.listeners.click?.[0]?.({
      stopPropagation: () => {
        stopped += 1;
      },
    });
    expect(stopped).toBe(1);

    // Camera controls & fold toggle
    mapRuntime.runAction(host as unknown as EventTarget, 'zoom-in');
    mapRuntime.runAction(host as unknown as EventTarget, 'zoom-out');
    mapRuntime.runAction(host as unknown as EventTarget, 'reset');
    mapRuntime.runAction(host as unknown as EventTarget, 'toggle-fold');
    mapRuntime.runAction(null, 'zoom-in');
    expect(root.attrs.get('data-folded')).toBe('true');
    host.listeners.click?.[0]?.({
      stopPropagation: () => {
        stopped += 1;
      },
    });
    expect(stopped).toBe(1);
    // Re-mounting the same host is idempotent
    mapRuntime.mountHost(host as unknown as HTMLElement, st, { factory });
    // Root without accordeon_root still updates data-folded safely
    delete root.children['.accordeon_root'];
    mapRuntime.runAction(host as unknown as EventTarget, 'toggle-fold');
    expect(root.attrs.get('data-folded')).toBe('false');
    expect(calls).toEqual([
      'marker',
      'resize',
      'easeTo',
      'zoomIn',
      'zoomOut',
      'flyTo',
      'easeTo',
    ]);
    expect(easeArgs[0]).toEqual({ pitch: 55, bearing: -25, duration: 1350 });
    expect(easeArgs[1]).toEqual({ pitch: 0, bearing: 0, duration: 280 });
    expect(flyArgs[0]).toEqual({
      center: [2.1698, 48.7118],
      zoom: 15.2,
      pitch: 55,
      bearing: -25,
    });
    vi.useRealTimers();
  });

  it('builds default MapLibre factory with injected constructors and handles unfolded/no-pin states', async () => {
    const log: string[] = [];
    const mapOpts: Record<string, unknown>[] = [];
    const markerOpts: Record<string, unknown>[] = [];
    class FakeMap {
      constructor(opts: Record<string, unknown>) {
        mapOpts.push(opts);
        log.push(`map:${String(opts.pitch)}:${String(opts.bearing)}`);
      }
      easeTo() {}
      flyTo() {}
      zoomIn() {}
      zoomOut() {}
      resize() {}
      remove() {}
    }
    class FakeMarker {
      constructor(opts?: Record<string, unknown>) {
        if (opts) markerOpts.push(opts);
      }
      setLngLat(ll: [number, number]) {
        log.push(`ll:${ll[0]},${ll[1]}`);
        return {
          addTo: () => {
            log.push('added');
          },
        };
      }
    }
    const factory = mapRuntime.createDefaultFactory({
      Map: FakeMap,
      Marker: FakeMarker,
    });
    const openState = mapState.resolveState({
      foldable: false,
      pitch: 50,
      bearing: -20,
    });
    const prevHtmlEl = globalThis.HTMLElement;
    Reflect.deleteProperty(globalThis, 'HTMLElement');
    const ssrRoot = makeFakeElement('map_root');
    ssrRoot.children['.map_pin_anchor'] = makeFakeElement('map_pin_anchor');
    const ssrHost = makeFakeElement('map_canvas_host');
    ssrHost.closest = (sel: string) => (sel === '.map_root' ? ssrRoot : null);
    mapRuntime.mountHost(ssrHost as unknown as HTMLElement, openState, {
      factory,
    });
    expect(markerOpts[0]?.element).toBeUndefined();

    class MockHtmlEl {}
    Reflect.set(globalThis, 'HTMLElement', MockHtmlEl);
    vi.useFakeTimers();
    try {
      const root = makeFakeElement('map_root');
      const host = makeFakeElement('map_canvas_host');
      const pin = Object.assign(
        new MockHtmlEl(),
        makeFakeElement('map_pin_anchor')
      );
      root.children['.map_pin_anchor'] = pin;
      host.closest = (sel: string) => (sel === '.map_root' ? root : null);

      mapRuntime.mountHost(host as unknown as HTMLElement, openState, {
        factory,
      });
      expect(log.slice(3)).toEqual([
        'map:50:-20',
        'll:2.1698,48.7118',
        'added',
      ]);
      const mountedOpts = mapOpts[1]!;
      expect(mountedOpts.center).toEqual([2.1698, 48.7118]);
      expect(mountedOpts.attributionControl).toBe(false);
      expect(mountedOpts.canvasContextAttributes).toEqual({
        antialias: true,
        preserveDrawingBuffer: true,
      });
      expect(markerOpts[1]!.anchor).toBe('bottom');
      expect(markerOpts[1]!.element).toBe(pin);

      // Non-HTMLElement pin passes undefined element; host without addEventListener is safe
      const plainRoot = makeFakeElement('map_root');
      plainRoot.children['.map_pin_anchor'] = makeFakeElement('map_pin_anchor');
      const noEvtHost = {
        closest: (sel: string) => (sel === '.map_root' ? plainRoot : null),
      };
      mapRuntime.mountHost(
        noEvtHost as unknown as HTMLElement,
        mapState.resolveState({ foldable: false }),
        { factory }
      );
      expect(markerOpts[2]?.element).toBeUndefined();

      const foldedNoPin = mapState.resolveState({
        initialFolded: true,
        showPin: false,
      });
      const host2 = makeFakeElement('map_canvas_host');
      host2.closest = (sel: string) => (sel === '.map_root' ? root : null);
      mapRuntime.mountHost(host2 as unknown as HTMLElement, foldedNoPin, {
        factory,
      });
      expect(log[9]).toBe('map:0:0');
      vi.advanceTimersByTime(1000);
      expect(root.attrs.get('data-folded')).toBeUndefined();
      expect(plainRoot.attrs.get('data-folded')).toBeUndefined();
      mapRuntime.mountHost(
        { closest: () => 'primitive' } as unknown as HTMLElement,
        openState,
        { factory }
      );
      expect(log).toHaveLength(10);
      mapRuntime.runAction(
        { closest: () => 'primitive' } as unknown as EventTarget,
        'zoom-in'
      );
    } finally {
      vi.useRealTimers();
      if (prevHtmlEl === undefined) {
        Reflect.deleteProperty(globalThis, 'HTMLElement');
      } else {
        Reflect.set(globalThis, 'HTMLElement', prevHtmlEl);
      }
    }

    // Detached host (no .map_root), unknown target, and disableWebGL are safely skipped
    const detached = makeFakeElement('map_canvas_host');
    detached.closest = () => null;
    mapRuntime.mountHost(detached as unknown as HTMLElement, openState, {
      factory,
    });
    mapRuntime.mountHost(
      detached as unknown as HTMLElement,
      mapState.resolveState({ disableWebGL: true }),
      { factory }
    );
    mapRuntime.runAction({} as EventTarget, 'zoom-in');
    mapRuntime.runAction(
      makeFakeElement('map_root') as unknown as EventTarget,
      'zoom-in'
    );
    expect(log).toHaveLength(10);
    expect(typeof mapRuntime.runAction).toBe('function');
    expect(typeof mapRuntime.mountHost).toBe('function');
  });

  it('pushes live map canvas texture to WebGL mesh accordeon on render and toggle-fold', async () => {
    // Verify render listener pushes live map canvas texture to WebGL mesh accordeon
    const listeners: Record<string, () => void> = {};
    const fakeAcc = makeFakeElement('accordeon_root');
    const fakeCanvas = makeFakeElement('maplibregl-canvas');
    const fakeRoot = makeFakeElement('map_root');
    fakeRoot.attrs.set('data-folded', 'true');
    fakeRoot.children['.accordeon_root'] = fakeAcc;
    fakeRoot.children['.maplibregl-canvas'] = fakeCanvas;
    const fakeHost = makeFakeElement('map_canvas_host');
    fakeHost.closest = () => fakeRoot;
    const { mountAccordeonMeshCanvas } =
      await import('../../src/theme/accordeon-mesh.ts');
    const { createMockWebGlHarness } = await import('./webgl-mock-harness.ts');
    const glHarness = createMockWebGlHarness();
    const meshCanvas = {
      clientWidth: 320,
      clientHeight: 200,
      getAttribute: (n: string) => (n === 'data-folded' ? 'true' : null),
      setAttribute: () => {},
      closest: () => fakeAcc as unknown as Element,
      getContext: () => glHarness.gl,
    };
    const cleanupMesh = mountAccordeonMeshCanvas(meshCanvas);
    mapRuntime.mountHost(
      fakeHost as unknown as HTMLElement,
      mapState.resolveState({ initialFolded: true }),
      {
        factory: {
          mount: () => ({
            easeTo: () => {},
            flyTo: () => {},
            zoomIn: () => {},
            zoomOut: () => {},
            resize: () => {},
            remove: () => {},
            on: (ev: string, fn: () => void) => {
              listeners[ev] = fn;
            },
          }),
        },
      }
    );
    const texSpy = vi.spyOn(glHarness.gl, 'texImage2D');
    const texUploads = () => texSpy.mock.calls.length;
    const beforeRender = texUploads();
    listeners.render?.();
    const afterFoldedRender = texUploads();
    expect(afterFoldedRender).toBeGreaterThan(beforeRender);
    mapRuntime.runAction(fakeHost as unknown as EventTarget, 'toggle-fold');
    expect(fakeAcc.attrs.get('data-folded')).toBe('false');
    expect(fakeAcc.attrs.get('aria-expanded')).toBe('true');
    const afterToggle = texUploads();
    expect(afterToggle).toBeGreaterThan(afterFoldedRender);
    // Unfolded with progress = 0: render does not re-upload texture, but toggle-fold forces upload & animates mesh
    const mesh2Attrs = new Map<string, string>();
    const mesh2Canvas = {
      clientWidth: 320,
      clientHeight: 200,
      getAttribute: (n: string) => (n === 'data-folded' ? 'false' : null),
      setAttribute: (k: string, v: string) => void mesh2Attrs.set(k, v),
      closest: () => fakeAcc as unknown as Element,
      getContext: () => glHarness.gl,
    };
    const cleanup2 = mountAccordeonMeshCanvas(mesh2Canvas);
    const beforeIdleRender = texUploads();
    listeners.render?.();
    expect(texUploads()).toBe(beforeIdleRender);
    mapRuntime.runAction(fakeHost as unknown as EventTarget, 'toggle-fold');
    expect(texUploads()).toBeGreaterThan(beforeIdleRender);
    expect(mesh2Attrs.get('data-animating')).toBe('true');
    // Cover render & toggle-fold when canvas is absent
    delete fakeRoot.children['.maplibregl-canvas'];
    const beforeMissingCanvas = texUploads();
    listeners.render?.();
    mapRuntime.runAction(fakeHost as unknown as EventTarget, 'toggle-fold');
    expect(texUploads()).toBe(beforeMissingCanvas);
    cleanup2?.();
    cleanupMesh?.();
  });
});
