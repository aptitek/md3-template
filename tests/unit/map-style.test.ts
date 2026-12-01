import { describe, expect, it } from 'vitest';
import { mapStyle } from '../../src/theme/map-style.ts';
import { solarizedTheme } from '../../src/theme/theme-engine.ts';

describe('map-style procedural 3D MapLibre style generator', () => {
  it('builds a Solarized Light & Dark 3D vector style with building-3d fill-extrusion and theme palette tokens', () => {
    const p = solarizedTheme.modes.light;
    const light = mapStyle.buildMapStyle({ theme: 'solarized', mode: 'light' });
    expect(light).toEqual({
      version: 8,
      sources: {
        openmaptiles: {
          type: 'vector',
          url: 'https://tiles.openfreemap.org/planet',
        },
      },
      sprite: 'https://tiles.openfreemap.org/sprites/ofm_f384/ofm',
      glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
      light: {
        anchor: 'viewport',
        color: p.onSurfaceVariant,
        intensity: 0.45,
        position: [1.15, 210, 45],
      },
      layers: [
        {
          id: 'background',
          type: 'background',
          paint: { 'background-color': p.surface },
        },
        {
          id: 'landuse',
          type: 'fill',
          source: 'openmaptiles',
          'source-layer': 'landuse',
          paint: { 'fill-color': p.surfaceContainerLow, 'fill-opacity': 0.72 },
        },
        {
          id: 'park',
          type: 'fill',
          source: 'openmaptiles',
          'source-layer': 'park',
          paint: { 'fill-color': p.secondaryContainer, 'fill-opacity': 0.42 },
        },
        {
          id: 'landcover-green',
          type: 'fill',
          source: 'openmaptiles',
          'source-layer': 'landcover',
          filter: ['match', ['get', 'class'], ['grass', 'wood'], true, false],
          paint: { 'fill-color': p.secondaryContainer, 'fill-opacity': 0.45 },
        },
        {
          id: 'water',
          type: 'fill',
          source: 'openmaptiles',
          'source-layer': 'water',
          paint: { 'fill-color': p.info, 'fill-opacity': 0.28 },
        },
        {
          id: 'waterway',
          type: 'line',
          source: 'openmaptiles',
          'source-layer': 'waterway',
          layout: { 'line-cap': 'round' },
          paint: {
            'line-color': p.info,
            'line-width': ['interpolate', ['linear'], ['zoom'], 12, 1, 18, 4],
          },
        },
        {
          id: 'road-path',
          type: 'line',
          source: 'openmaptiles',
          'source-layer': 'transportation',
          filter: [
            'match',
            ['get', 'class'],
            ['path', 'service', 'track'],
            true,
            false,
          ],
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': p.outlineVariant,
            'line-width': [
              'interpolate',
              ['linear'],
              ['zoom'],
              13,
              0.8,
              18,
              3.5,
            ],
          },
        },
        {
          id: 'road-minor',
          type: 'line',
          source: 'openmaptiles',
          'source-layer': 'transportation',
          filter: [
            'match',
            ['get', 'class'],
            ['minor', 'tertiary'],
            true,
            false,
          ],
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': p.surfaceContainerHighest,
            'line-width': ['interpolate', ['linear'], ['zoom'], 12, 1.4, 18, 8],
          },
        },
        {
          id: 'road-primary',
          type: 'line',
          source: 'openmaptiles',
          'source-layer': 'transportation',
          filter: [
            'match',
            ['get', 'class'],
            ['primary', 'secondary', 'trunk'],
            true,
            false,
          ],
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': p.info,
            'line-width': [
              'interpolate',
              ['linear'],
              ['zoom'],
              11,
              1.8,
              18,
              11,
            ],
          },
        },
        {
          id: 'road-motorway',
          type: 'line',
          source: 'openmaptiles',
          'source-layer': 'transportation',
          filter: ['match', ['get', 'class'], ['motorway'], true, false],
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': p.warning,
            'line-width': [
              'interpolate',
              ['linear'],
              ['zoom'],
              10,
              2.2,
              18,
              13,
            ],
          },
        },
        {
          id: 'building',
          type: 'fill',
          source: 'openmaptiles',
          'source-layer': 'building',
          paint: { 'fill-color': p.outline, 'fill-opacity': 0.55 },
        },
        {
          id: 'building-3d',
          type: 'fill-extrusion',
          source: 'openmaptiles',
          'source-layer': 'building',
          minzoom: 13,
          paint: {
            'fill-extrusion-color': p.outline,
            'fill-extrusion-height': [
              'interpolate',
              ['linear'],
              ['zoom'],
              13,
              0,
              14,
              ['coalesce', ['get', 'render_height'], ['get', 'height'], 12],
            ],
            'fill-extrusion-base': [
              'interpolate',
              ['linear'],
              ['zoom'],
              13,
              0,
              14,
              [
                'coalesce',
                ['get', 'render_min_height'],
                ['get', 'min_height'],
                0,
              ],
            ],
            'fill-extrusion-opacity': 0.9,
          },
        },
        {
          id: 'road-label',
          type: 'symbol',
          source: 'openmaptiles',
          'source-layer': 'transportation_name',
          minzoom: 13,
          layout: {
            'symbol-placement': 'line',
            'text-font': ['Noto Sans Regular'],
            'text-size': 11,
            'text-field': ['coalesce', ['get', 'name'], ''],
          },
          paint: {
            'text-color': p.onSurface,
            'text-halo-color': p.surface,
            'text-halo-width': 1.5,
          },
        },
        {
          id: 'place-label',
          type: 'symbol',
          source: 'openmaptiles',
          'source-layer': 'place',
          layout: {
            'text-font': ['Noto Sans Bold'],
            'text-size': 12,
            'text-field': ['coalesce', ['get', 'name'], ''],
          },
          paint: {
            'text-color': p.onSurface,
            'text-halo-color': p.surface,
            'text-halo-width': 1.5,
          },
        },
      ],
    });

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
