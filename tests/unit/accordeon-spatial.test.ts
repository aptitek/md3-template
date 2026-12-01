import { describe, expect, it, vi } from 'vitest';
import {
  getAccordeonMeshController,
  mountAccordeonMeshCanvas,
} from '../../src/theme/accordeon-mesh.ts';
import {
  type AccordeonHost,
  accordeonSpatial,
} from '../../src/theme/accordeon-spatial.ts';
import { createMockWebGlHarness } from './webgl-mock-harness.ts';

describe('Accordeon Spatial & Canvas Attribute Helpers', () => {
  it('resolves even panel counts and canvas attributes with defaults and overrides', () => {
    expect(accordeonSpatial.resolvePanelCount()).toBe(4);
    expect(accordeonSpatial.resolvePanelCount(undefined, 3)).toBe(6);
    expect(accordeonSpatial.resolvePanelCount(5, undefined)).toBe(6);

    const defaults = accordeonSpatial.resolveCanvasAttrs(
      { isFolded: false, count: 4 },
      {}
    );
    expect(defaults).toEqual({
      key: 'mesh-4-64',
      folded: 'false',
      folds: '2',
      depth: '0.42',
      radius: '0.05',
      segments: '64',
    });

    const custom = accordeonSpatial.resolveCanvasAttrs(
      { isFolded: true, count: 6 },
      { depth: 0.4, radius: 0.08, segments: 32 }
    );
    expect(custom).toEqual({
      key: 'mesh-6-32',
      folded: 'true',
      folds: '3',
      depth: '0.4',
      radius: '0.08',
      segments: '32',
    });
  });

  it('synchronizes controlled syncRoot and uncontrolled handleToggle with active mesh controller', () => {
    const prevRaf = Reflect.get(globalThis, 'requestAnimationFrame');
    const prevCaf = Reflect.get(globalThis, 'cancelAnimationFrame');
    const frames: FrameRequestCallback[] = [];
    Reflect.set(
      globalThis,
      'requestAnimationFrame',
      (cb: FrameRequestCallback) => {
        frames.push(cb);
        return frames.length;
      }
    );
    Reflect.set(globalThis, 'cancelAnimationFrame', vi.fn());

    try {
      const attrs = new Map<string, string>([['data-folded', 'false']]);
      const rootHost: AccordeonHost = {
        style: { setProperty: vi.fn() },
        getAttribute: (k) => attrs.get(k) ?? null,
        setAttribute: (k, v) => {
          attrs.set(k, v);
        },
      };
      const harness = createMockWebGlHarness();
      const cleanup = mountAccordeonMeshCanvas({
        closest: () => rootHost as unknown as Element,
        getContext: () => harness.gl,
      });

      accordeonSpatial.syncRoot(rootHost, 4, {});
      expect(frames).toHaveLength(0);

      accordeonSpatial.syncRoot(rootHost, 4, { isFolded: true });
      expect(frames).toHaveLength(1);
      frames[0]?.(performance.now() + 600);
      expect(getAccordeonMeshController(rootHost)?.getProgress()).toBe(1);
      accordeonSpatial.syncRoot(rootHost, 3, {});
      expect(frames).toHaveLength(1);

      attrs.set('data-folded', 'true');
      accordeonSpatial.handleToggle({ defaultFolded: true }, rootHost);
      expect(frames).toHaveLength(2);
      frames[1]?.(performance.now() + 600);
      expect(getAccordeonMeshController(rootHost)?.getProgress()).toBe(0);

      cleanup?.();
    } finally {
      Reflect.set(globalThis, 'requestAnimationFrame', prevRaf);
      Reflect.set(globalThis, 'cancelAnimationFrame', prevCaf);
    }
  });
});
