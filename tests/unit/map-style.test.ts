import { describe, expect, it } from 'vitest';
import { mapStyle } from '../../src/theme/map-style.ts';
import { solarizedTheme } from '../../src/theme/theme-engine.ts';

describe('map-style procedural 3D MapLibre style generator', () => {
  it('builds a Solarized Light & Dark 3D vector style with building-3d fill-extrusion and theme palette tokens', () => {
    const light = mapStyle.buildMapStyle({ theme: 'solarized', mode: 'light' });
    expect(light.version).toBe(8);
    expect(light.layers.some((l) => l.id === 'building-3d')).toBe(true);
    const bg = light.layers.find((l) => l.id === 'background');
    expect(
      bg && bg.type === 'background'
        ? bg.paint?.['background-color']
        : undefined
    ).toBe(solarizedTheme.modes.light.surface);

    const dark = mapStyle.buildMapStyle({
      theme: 'solarized',
      mode: 'dark',
      providerUrl: 'https://tiles.example.test/planet',
    });
    expect(dark.sources.openmaptiles).toEqual({
      type: 'vector',
      url: 'https://tiles.example.test/planet',
    });
    const darkBg = dark.layers.find((l) => l.id === 'background');
    expect(
      darkBg && darkBg.type === 'background'
        ? darkBg.paint?.['background-color']
        : undefined
    ).toBe(solarizedTheme.modes.dark.surface);
  });

  it('omits 3D extruded buildings when enable3dBuildings is false and defaults cleanly', () => {
    const flat = mapStyle.buildMapStyle({ enable3dBuildings: false });
    expect(flat.layers.some((l) => l.id === 'building-3d')).toBe(false);
    expect(flat.layers.some((l) => l.id === 'building')).toBe(true);

    const def = mapStyle.buildMapStyle();
    expect(def.layers.some((l) => l.id === 'building-3d')).toBe(true);
  });
});
