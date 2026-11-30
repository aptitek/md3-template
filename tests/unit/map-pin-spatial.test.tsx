import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  MapPin,
  type MapPinHost,
} from '../../src/components/atoms/map-pin.tsx';

describe('MapPin Atom (3D Spatial Ground & Billboard Markers)', () => {
  it('renders spatial ground and billboard markers when both longitude and latitude are numbers', () => {
    const partialCoordHtml = renderToStaticMarkup(
      <MapPin longitude={2.3522} dataTestId="partial-lng" />
    );
    expect(partialCoordHtml).not.toContain('partial-lng-marker');

    const spatialHtml = renderToStaticMarkup(
      <MapPin
        longitude={2.3522}
        latitude={48.8566}
        label="Spatial Hub"
        dataTestId="spatial-pin"
      />
    );
    expect(spatialHtml).toContain('data-testid="spatial-pin-ground"');
    expect(spatialHtml).toContain('data-testid="spatial-pin-shadow"');
    expect(spatialHtml.match(/data-testid="spatial-pin-shadow"/g)).toHaveLength(
      1
    );
    expect(spatialHtml).toContain('data-testid="spatial-pin-radar"');
    expect(spatialHtml).toContain('data-testid="spatial-pin-marker"');
    expect(spatialHtml).toContain(
      'data-alignment="2.3522,48.8566:viewport:viewport:bottom"'
    );

    const nonBillboardSpatialHtml = renderToStaticMarkup(
      <MapPin
        longitude={-0.1276}
        latitude={51.5072}
        orientation="flat"
        groundEffects="none"
        dataTestId="flat-spatial"
      />
    );
    expect(nonBillboardSpatialHtml).not.toContain('flat-spatial-ground');
    expect(nonBillboardSpatialHtml).toContain(
      'data-testid="flat-spatial-marker"'
    );
    expect(nonBillboardSpatialHtml).toContain(
      'data-alignment="-0.1276,51.5072:map:auto:bottom"'
    );

    const customSpatialEl = MapPin({
      longitude: 139.6917,
      latitude: 35.6895,
      pitchAlignment: 'auto',
      rotationAlignment: 'map',
      anchor: 'top-left',
      color: 'var(--theme-secondary)',
      groundEffects: 'radar',
      dataTestId: 'tokyo',
    });
    const customSpatialHtml = renderToStaticMarkup(customSpatialEl);
    expect(customSpatialHtml).toContain('data-testid="tokyo-ground"');
    expect(customSpatialHtml).toContain(
      'data-alignment="139.6917,35.6895:auto:map:top-left"'
    );

    const vars: Record<string, string> = {};
    const markerHost: MapPinHost = {
      style: {
        setProperty: (k: string, v: string) => {
          vars[k] = v;
        },
      },
    };
    (customSpatialEl.props.ref as (el: MapPinHost | null) => void)(markerHost);
    expect(vars).toEqual({ '--map-pin-color': 'var(--theme-secondary)' });
  });

  it('applies --map-pin-color CSS custom property via ref on interactive and static pins', () => {
    const vars: Record<string, string> = {};
    const host: MapPinHost = {
      style: {
        setProperty: (k: string, v: string) => {
          vars[k] = v;
        },
      },
    };
    const defaultEl = MapPin({ onClick: () => undefined });
    const refFn = defaultEl.props.ref as (el: MapPinHost | null) => void;
    expect(refFn(null)).toBeUndefined();
    refFn(host);
    expect(vars).toEqual({ '--map-pin-color': 'var(--theme-primary)' });

    const customEl = MapPin({ color: 'var(--theme-tertiary)' });
    (customEl.props.ref as (el: MapPinHost | null) => void)(host);
    expect(vars).toEqual({ '--map-pin-color': 'var(--theme-tertiary)' });
  });
});
