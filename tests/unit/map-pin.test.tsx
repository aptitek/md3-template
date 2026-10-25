import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Box } from 'styled-system/jsx';
import { describe, expect, it, vi } from 'vitest';
import {
  MapPin,
  type MapPinEvent,
  type MapPinHost,
} from '../../src/components/atoms/map-pin.tsx';

function createMockPinHost(): {
  readonly host: MapPinHost;
  readonly getVars: () => Readonly<Record<string, string>>;
} {
  const vars: Record<string, string> = {};
  return {
    host: {
      style: {
        setProperty: (k: string, v: string) => {
          vars[k] = v;
        },
      },
    },
    getVars: () => vars,
  };
}

function getPinBodyChildren(el: ReactElement<{ readonly children?: unknown }>) {
  return (
    el.props.children as ReactElement<{
      readonly children: readonly ReactElement<{
        readonly children: ReactElement<{
          readonly name?: string;
          readonly variant?: string;
          readonly onClick?: (e: MapPinEvent) => void;
        }>;
      }>[];
    }>
  ).props.children;
}

describe('MapPin Atom (3D Spatial & Standalone MD3 Map Marker)', () => {
  it('renders standalone non-interactive pin with default classes, icon, ground effects, and localized aria-label', () => {
    const defaultEl = MapPin({});
    const defaultHtml = renderToStaticMarkup(defaultEl);

    expect(defaultHtml).toContain('role="img"');
    expect(defaultHtml).toContain('aria-label="Location map pin"');
    expect(defaultHtml).toContain('data-testid="map-pin"');
    expect(defaultHtml).toContain(
      'class="reapti_pin override-reapti_pin reapti_pin--billboard"'
    );
    expect(defaultHtml).toContain('data-testid="map-pin-shadow"');
    expect(defaultHtml).toContain('data-testid="map-pin-radar"');
    expect(defaultHtml).toContain('class="reapti_pin_icon"');
    expect(defaultHtml).not.toContain('m3e-chip');

    const defaultBody = getPinBodyChildren(defaultEl);
    expect(defaultBody[2]?.props.children.props.name).toBe('location_on');
    expect(defaultBody[2]?.props.children.props.variant).toBe('rounded');

    const frEl = MapPin({
      locale: 'fr',
      billboard: false,
      className: 'extra-pin',
      dataTestId: 'custom-pin',
      label: <Box data-testid="jsx-label">JSX</Box>,
      chipVariant: 'outlined',
      icon: 'explore',
      iconVariant: 'sharp',
      children: <Box data-testid="pin-child">Child</Box>,
    });
    const frHtml = renderToStaticMarkup(frEl);

    expect(frHtml).toContain('aria-label="Repère géographique sur carte"');
    expect(frHtml).toContain(
      'class="reapti_pin override-reapti_pin extra-pin"'
    );
    expect(frHtml).toContain('class="reapti_pin_chip_container"');
    expect(frHtml).toContain('data-testid="custom-pin-chip"');
    expect(frHtml).toContain('data-testid="jsx-label"');
    expect(frHtml).toContain('data-testid="pin-child"');

    const frBody = getPinBodyChildren(frEl);
    expect(frBody[0]?.props.children.props.variant).toBe('outlined');
    expect(frBody[2]?.props.children.props.name).toBe('explore');
    expect(frBody[2]?.props.children.props.variant).toBe('sharp');
  });

  it('resolves aria-label priority from ariaLabel, string label, or i18n dictionary and toggles shadow/radar independently', () => {
    const stringLabelEl = MapPin({
      label: 'Paris Campus',
      showShadow: false,
      showRadar: true,
    });
    const stringLabelHtml = renderToStaticMarkup(stringLabelEl);
    expect(stringLabelHtml).toContain('aria-label="Paris Campus"');
    expect(stringLabelHtml).not.toContain('reapti_pin_shadow');
    expect(stringLabelHtml).toContain('reapti_pin_radar');

    const children = getPinBodyChildren(stringLabelEl);
    expect(children[0]?.props.children.props.variant).toBe('elevated');

    const explicitAriaHtml = renderToStaticMarkup(
      <MapPin
        label="Paris Campus"
        ariaLabel="Explicit Override"
        showShadow={true}
        showRadar={false}
      />
    );
    expect(explicitAriaHtml).toContain('aria-label="Explicit Override"');
    expect(explicitAriaHtml).toContain('reapti_pin_shadow');
    expect(explicitAriaHtml).not.toContain('reapti_pin_radar');
  });

  it('toggles interactive button role vs static img role based on actions, interactive flag, and disabled state', () => {
    const onClick = vi.fn();
    const onChipClick = vi.fn();

    const clickPinHtml = renderToStaticMarkup(
      <MapPin onClick={onClick} dataTestId="click-pin" />
    );
    expect(clickPinHtml).toContain('role="button"');
    expect(clickPinHtml).toContain('tabindex="0"');
    expect(clickPinHtml).toContain(
      'class="reapti_pin override-reapti_pin reapti_pin--billboard reapti_pin--interactive"'
    );

    const chipClickPinHtml = renderToStaticMarkup(
      <MapPin onChipClick={onChipClick} dataTestId="chip-action-pin" />
    );
    expect(chipClickPinHtml).toContain('role="button"');
    expect(chipClickPinHtml).toContain('reapti_pin--interactive');

    const nonInteractiveEl = MapPin({ onClick, interactive: false });
    const nonInteractiveHtml = renderToStaticMarkup(nonInteractiveEl);
    expect(nonInteractiveHtml).toContain('role="img"');
    expect(nonInteractiveHtml).not.toContain('tabindex="0"');
    expect(nonInteractiveHtml).not.toContain('reapti_pin--interactive');
    expect(nonInteractiveEl.props.onClick).toBeUndefined();

    const disabledHtml = renderToStaticMarkup(
      <MapPin onClick={onClick} disabled={true} />
    );
    expect(disabledHtml).toContain('role="img"');
    expect(disabledHtml).not.toContain('reapti_pin--interactive');
    expect(disabledHtml).toContain(
      'class="reapti_pin override-reapti_pin reapti_pin--billboard reapti_pin--disabled"'
    );
  });

  it('applies --map-pin-color CSS custom property via ref on interactive and static pins', () => {
    const defaultEl = MapPin({ onClick: () => undefined });
    const refFn = defaultEl.props.ref as (el: MapPinHost | null) => void;
    expect(refFn(null)).toBeUndefined();

    const defaultHost = createMockPinHost();
    refFn(defaultHost.host);
    expect(defaultHost.getVars()).toEqual({
      '--map-pin-color': 'var(--theme-primary)',
    });

    const customEl = MapPin({ color: 'var(--theme-tertiary)' });
    const customHost = createMockPinHost();
    (customEl.props.ref as (el: MapPinHost | null) => void)(customHost.host);
    expect(customHost.getVars()).toEqual({
      '--map-pin-color': 'var(--theme-tertiary)',
    });
  });

  it('handles keyboard Enter/Space activation and chip click propagation stop', () => {
    let clicked = 0;
    let chipClicked = 0;
    let prevented = 0;
    let stopped = 0;
    const noop = () => undefined;

    const el = MapPin({
      label: 'Station',
      onClick: () => {
        clicked += 1;
      },
      onChipClick: () => {
        chipClicked += 1;
      },
    });

    const keyDownFn = el.props.onKeyDown as (e: MapPinEvent) => void;
    keyDownFn({
      key: 'Enter',
      preventDefault: () => {
        prevented += 1;
      },
      stopPropagation: noop,
    });
    expect(prevented).toBe(1);
    expect(clicked).toBe(1);

    keyDownFn({
      key: ' ',
      preventDefault: () => {
        prevented += 1;
      },
      stopPropagation: noop,
    });
    expect(prevented).toBe(2);
    expect(clicked).toBe(2);

    keyDownFn({
      key: 'Escape',
      preventDefault: () => {
        prevented += 1;
      },
      stopPropagation: noop,
    });
    expect(prevented).toBe(2);
    expect(clicked).toBe(2);

    const bodyChildren = (
      el.props.children as ReactElement<{
        readonly children: readonly ReactElement<{
          readonly children: ReactElement<{
            readonly onClick: (e: MapPinEvent) => void;
          }>;
        }>[];
      }>
    ).props.children;
    bodyChildren[0]?.props.children.props.onClick({
      preventDefault: noop,
      stopPropagation: () => {
        stopped += 1;
      },
    });
    expect(stopped).toBe(1);
    expect(chipClicked).toBe(1);
  });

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
    expect(spatialHtml).toContain('data-testid="spatial-pin-radar"');
    expect(spatialHtml).toContain('data-testid="spatial-pin-marker"');
    expect(spatialHtml).toContain(
      'data-alignment="2.3522,48.8566:viewport:viewport:bottom"'
    );

    const nonBillboardSpatialHtml = renderToStaticMarkup(
      <MapPin
        longitude={-0.1276}
        latitude={51.5072}
        billboard={false}
        showShadow={false}
        showRadar={false}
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
      showShadow: false,
      showRadar: true,
      dataTestId: 'tokyo',
    });
    const customSpatialHtml = renderToStaticMarkup(customSpatialEl);
    expect(customSpatialHtml).toContain('data-testid="tokyo-ground"');
    expect(customSpatialHtml).toContain(
      'data-alignment="139.6917,35.6895:auto:map:top-left"'
    );

    const markerHost = createMockPinHost();
    (customSpatialEl.props.ref as (el: MapPinHost | null) => void)(
      markerHost.host
    );
    expect(markerHost.getVars()).toEqual({
      '--map-pin-color': 'var(--theme-secondary)',
    });
  });
});
