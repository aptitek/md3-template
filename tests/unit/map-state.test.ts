import { describe, expect, it, vi } from 'vitest';
import { debugTheme } from '../../src/theme/debug-theme.ts';
import { mapState } from '../../src/theme/map-state.ts';
import { solarizedTheme } from '../../src/theme/theme-engine.ts';

describe('map-state pure state and style resolution', () => {
  it('resolves coordinates, camera defaults, fold flags, dimensions, and custom style specs', () => {
    const def = mapState.resolveState({});
    expect(def.lat).toBe(48.7118);
    expect(def.lon).toBe(2.1698);
    expect(def.zoom).toBe(15.2);
    expect(def.pitch).toBe(55);
    expect(def.bearing).toBe(-25);
    expect(def.maxPitch).toBe(85);
    expect(def.interactive).toBe(true);
    expect(def.enable3dBuildings).toBe(true);
    expect(def.startsFolded).toBe(true);
    expect(def.showPin).toBe(true);

    const openFoldable = mapState.resolveState({
      foldable: true,
      initialFolded: false,
      unfoldOnLoad: false,
    });
    expect(openFoldable.startsFolded).toBe(false);

    const custom = mapState.resolveState({
      coordinates: { lat: 48.85, lon: 2.35 },
      maxPitch: 60,
      foldable: false,
      showPin: false,
      interactive: false,
      showControls: true,
      enable3dBuildings: false,
      disableWebGL: true,
      mapStyle: 'https://tiles.openfreemap.org/styles/positron',
    });
    expect(custom.lat).toBe(48.85);
    expect(custom.lon).toBe(2.35);
    expect(custom.maxPitch).toBe(60);
    expect(custom.interactive).toBe(false);
    expect(custom.enable3dBuildings).toBe(false);
    expect(custom.startsFolded).toBe(false);
    expect(mapState.resolveStyleSpec(custom)).toBe(
      'https://tiles.openfreemap.org/styles/positron'
    );
    const defSpec = mapState.resolveStyleSpec(def);
    expect(typeof defSpec).toBe('object');
    expect(mapState.formatDim(420)).toBe('420px');
    expect(mapState.formatDim('100%')).toBe('100%');
    expect(mapState.formatDim(undefined)).toBe(undefined);
    expect(mapState.formatCoords(48.7118, 2.1698)).toBe('48.7118, 2.1698');
    expect(mapState.MAP_CONTROLS).toHaveLength(4);

    const docAttrs: Record<string, string> = {
      'data-theme': 'debug',
      'data-color-mode': 'dark',
    };
    const seenTags: string[] = [];
    const seenCtx: string[] = [];
    vi.stubGlobal('document', {
      documentElement: { getAttribute: (k: string) => docAttrs[k] ?? null },
      createElement: (tag: string) => {
        seenTags.push(tag);
        return {
          getContext: (ctx: string) => {
            seenCtx.push(ctx);
            return null;
          },
        };
      },
    });
    const noGl = mapState.resolveState({});
    expect(noGl.disableWebGL).toBe(true);
    expect(seenTags).toEqual(['canvas']);
    expect(seenCtx).toEqual(['webgl2']);
    const bgColorOf = (spec: ReturnType<typeof mapState.resolveStyleSpec>) =>
      typeof spec === 'object' && spec.layers[0]?.type === 'background'
        ? spec.layers[0].paint?.['background-color']
        : '';
    expect(bgColorOf(mapState.resolveStyleSpec(noGl))).toBe(
      debugTheme.modes.dark.surface
    );
    expect(
      bgColorOf(
        mapState.resolveStyleSpec(
          mapState.resolveState({ theme: 'solarized', mode: 'light' })
        )
      )
    ).toBe(solarizedTheme.modes.light.surface);

    vi.stubGlobal('document', {
      documentElement: { getAttribute: () => null },
      createElement: () => ({ getContext: () => ({}) }),
    });
    const lightGl = mapState.resolveState({});
    expect(lightGl.disableWebGL).toBe(false);
    expect(bgColorOf(mapState.resolveStyleSpec(lightGl))).toBe(
      solarizedTheme.modes.light.surface
    );
    vi.unstubAllGlobals();
  });
});
