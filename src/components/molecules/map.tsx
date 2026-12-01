import { M3eButton } from '@m3e/react/button';
import { M3eIcon } from '@m3e/react/icon';
import type { ReactElement, ReactNode } from 'react';
import { Box } from 'styled-system/jsx';
import { DEFAULT_LOCALE } from '../../i18n/locales';
import { resolveA11yString, type A11yStringKey } from '../../i18n/strings';
import { mapRuntime } from '../../theme/map-runtime';
import { mapState, type MapProps } from '../../theme/map-state';
import { Accordeon } from '../atoms/accordeon';
import { MapPin } from '../atoms/map-pin';

export type { MapProps };

type Resolved = ReturnType<typeof mapState.resolveState>;

const label = (p: MapProps, k: A11yStringKey): string =>
  resolveA11yString(p.locale ?? DEFAULT_LOCALE, k);

const CONTROL_ITEMS = [
  {
    action: 'toggle-fold' as const,
    icon: 'unfold_more',
    key: 'mapToggleFold' as const,
    id: 'map-toggle-fold',
    cls: 'map_control_btn',
  },
  {
    action: 'zoom-in' as const,
    icon: 'add',
    key: 'mapZoomIn' as const,
    id: 'map-zoom-in',
    cls: 'map_control_btn map_control_nav',
  },
  {
    action: 'zoom-out' as const,
    icon: 'remove',
    key: 'mapZoomOut' as const,
    id: 'map-zoom-out',
    cls: 'map_control_btn map_control_nav',
  },
  {
    action: 'reset' as const,
    icon: 'restart_alt',
    key: 'mapReset' as const,
    id: 'map-reset',
    cls: 'map_control_btn map_control_nav',
  },
];

const renderPin = (p: MapProps, st: Resolved): ReactElement | null => {
  if (!st.showPin) return null;
  return (
    <Box className="map_pin_anchor" data-testid="map-pin-anchor">
      <MapPin
        label={p.pinLabel}
        color={p.pinColor}
        groundEffects="both"
        locale={p.locale}
      />
    </Box>
  );
};

const renderControls = (st: Resolved, p: MapProps): ReactElement | null => {
  if (!st.showControls || st.disableWebGL) return null;
  return (
    <Box className="map_controls" data-testid="map-controls">
      {CONTROL_ITEMS.map((c) => (
        <M3eButton
          key={c.action}
          variant="tonal"
          className={c.cls}
          aria-label={label(p, c.key)}
          data-testid={c.id}
          onClick={(e) => mapRuntime.runAction(e.currentTarget, c.action)}
        >
          <M3eIcon name={c.icon} aria-hidden="true" />
        </M3eButton>
      ))}
    </Box>
  );
};

const renderFallback = (st: Resolved, p: MapProps): ReactElement => (
  <Box className="map_fallback" data-testid="map-fallback">
    {renderPin(p, st)}
    <Box className="map_coords_badge">
      {mapState.formatCoords(st.lat, st.lon)}
    </Box>
  </Box>
);

const renderCanvas = (st: Resolved, p: MapProps): ReactElement => (
  <Box className="map_stage" data-testid="map-stage">
    <Box
      className="map_canvas_host"
      data-testid="map-canvas-host"
      ref={(el) =>
        mapRuntime.mountHost(el, st, { onFoldChange: p.onFoldChange })
      }
    />
    {renderPin(p, st)}
  </Box>
);

const wrapFoldable = (
  st: Resolved,
  p: MapProps,
  content: ReactNode
): ReactElement => {
  if (!st.foldable) return <Box className="map_stage">{content}</Box>;
  return (
    <Accordeon
      mode="css"
      folds={2}
      defaultFolded={st.startsFolded}
      ariaLabel={p.ariaLabel ?? label(p, 'mapLabel')}
      locale={p.locale}
      dataTestId="map-accordeon"
      onToggle={(folded) => p.onFoldChange?.(folded)}
    >
      {content}
    </Accordeon>
  );
};

const setDimVar = (el: HTMLElement, name: string, raw?: string | number) => {
  const val = mapState.formatDim(raw);
  if (val) el.style.setProperty(name, val);
};

const applyRootSize = (el: HTMLElement | null, p: MapProps): void => {
  if (!el) return;
  setDimVar(el, '--map-width', p.width);
  setDimVar(el, '--map-height', p.height);
};

const rootClass = (cls?: string): string =>
  cls ? `map_root ${cls}` : 'map_root';
const rootAria = (p: MapProps): string => p.ariaLabel ?? label(p, 'mapLabel');

export function Map3D(props: MapProps): ReactElement {
  const st = mapState.resolveState(props);
  const body = st.disableWebGL
    ? renderFallback(st, props)
    : renderCanvas(st, props);
  return (
    <Box
      id={props.id}
      ref={(el) => applyRootSize(el, props)}
      className={rootClass(props.className)}
      role="region"
      aria-label={rootAria(props)}
      data-folded={String(st.startsFolded)}
      data-3d={String(st.enable3dBuildings)}
      data-testid={props.dataTestId ?? 'map-3d'}
    >
      {wrapFoldable(st, props, body)}
      {renderControls(st, props)}
    </Box>
  );
}
