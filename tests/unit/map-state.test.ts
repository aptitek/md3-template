import { describe, expect, it, vi } from 'vitest';
import { mapState } from '../../src/theme/map-state.ts';

describe('map-state pure state and style resolution', () => {
  it('resolves coordinates, camera defaults, fold flags, dimensions, and custom style specs', () => {
    const def = mapState.resolveState({});
    expect(def.lat).toBe(48.7118);
    expect(def.lon).toBe(2.1698);
    expect(def.zoom).toBe(15.2);
    expect(def.pitch).toBe(55);
    expect(def.bearing).toBe(-25);
    expect(def.startsFolded).toBe(true);
    expect(def.showPin).toBe(true);

    const custom = mapState.resolveState({
      coordinates: { lat: 48.85, lon: 2.35 },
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
    expect(custom.startsFolded).toBe(false);
    expect(mapState.resolveStyleSpec(custom)).toBe(
      'https://tiles.openfreemap.org/styles/positron'
    );
    expect(typeof mapState.resolveStyleSpec(def)).toBe('object');
    expect(mapState.formatDim(420)).toBe('420px');
    expect(mapState.formatDim('100%')).toBe('100%');
    expect(mapState.formatDim(undefined)).toBe(undefined);
    expect(mapState.formatCoords(48.7118, 2.1698)).toBe('48.7118, 2.1698');
    expect(mapState.MAP_CONTROLS).toHaveLength(4);

    vi.stubGlobal('document', {
      createElement: () => ({ getContext: () => null }),
    });
    expect(mapState.resolveState({}).disableWebGL).toBe(true);
    vi.stubGlobal('document', {
      createElement: () => ({ getContext: () => ({}) }),
    });
    expect(mapState.resolveState({}).disableWebGL).toBe(false);
    vi.unstubAllGlobals();
  });
});
