import { M3eChip } from '@m3e/react/chips';
import { M3eIcon } from '@m3e/react/icon';
import type { ReactElement, ReactNode } from 'react';
import { Box } from 'styled-system/jsx';
import { resolveA11yString } from '../../i18n/strings';

type VEdge = 'top' | 'bottom';
type HEdge = 'left' | 'right';
export type MapPinAlignment = 'map' | 'viewport' | 'auto';
export type MapPinAnchor = 'center' | VEdge | HEdge | `${VEdge}-${HEdge}`;
export interface MapPinHost {
  readonly style: { readonly setProperty: (k: string, v: string) => void };
}
export interface MapPinEvent {
  readonly key?: string;
  readonly preventDefault: () => void;
  readonly stopPropagation: () => void;
}
export interface MapPinProps {
  readonly label?: ReactNode;
  readonly color?: string;
  readonly icon?: string;
  readonly iconVariant?: 'outlined' | 'rounded' | 'sharp';
  readonly chipVariant?: 'outlined' | 'elevated';
  readonly longitude?: number;
  readonly latitude?: number;
  readonly billboard?: boolean;
  readonly pitchAlignment?: MapPinAlignment;
  readonly rotationAlignment?: MapPinAlignment;
  readonly anchor?: MapPinAnchor;
  readonly onClick?: () => void;
  readonly onChipClick?: () => void;
  readonly showRadar?: boolean;
  readonly showShadow?: boolean;
  readonly interactive?: boolean;
  readonly disabled?: boolean;
  readonly className?: string;
  readonly dataTestId?: string;
  readonly ariaLabel?: string;
  readonly locale?: string;
  readonly children?: ReactNode;
}
type P = MapPinProps;
type Ev = MapPinEvent;
type PinFn = ((el: MapPinHost | null) => void) & ((e: Ev) => void);
type PinEl = ReactElement<Record<string, PinFn | ReactNode>>;

const flag = (c: unknown, s: string) => (c ? ` ${s}` : '');
const hasAct = (p: P) => Boolean(p.onClick ?? p.onChipClick);
const isInt = (p: P) => !p.disabled && p.interactive !== false && hasAct(p);
const hasGnd = (p: P) => p.showShadow !== false || p.showRadar !== false;
const hasPos = (p: P) =>
  [p.longitude, p.latitude].every((v) => typeof v === 'number');
const pitchOf = (p: P): MapPinAlignment =>
  p.pitchAlignment ?? (p.billboard === false ? 'map' : 'viewport');
const rotOf = (p: P): MapPinAlignment =>
  p.rotationAlignment ?? (p.billboard === false ? 'auto' : 'viewport');
const bAlign = (p: P) =>
  `${p.longitude},${p.latitude}:${pitchOf(p)}:${rotOf(p)}:${p.anchor ?? 'bottom'}`;
const customAria = (p: P) =>
  p.ariaLabel || (typeof p.label === 'string' ? p.label : undefined);
const ariaOf = (p: P) =>
  customAria(p) ?? resolveA11yString(p.locale ?? 'en', 'mapPinLabel');
const iconOf = (p: P) => p.icon ?? 'location_on';
const chipVar = (p: P) => p.chipVariant ?? 'elevated';
const colOf = (p: P) => p.color ?? 'var(--theme-primary)';
const stateCls = (p: P) =>
  `${flag(isInt(p), 'reapti_pin--interactive')}${flag(p.disabled, 'reapti_pin--disabled')}`;
const classesOf = (p: P) =>
  `reapti_pin override-reapti_pin${flag(p.billboard !== false, 'reapti_pin--billboard')}${stateCls(p)}${flag(p.className, p.className ?? '')}`;
const refCol = (p: P) => (el: MapPinHost | null) =>
  void el?.style.setProperty('--map-pin-color', colOf(p));
const isKey = (k?: string) => k === 'Enter' || k === ' ';
const onChip = (fn?: () => void) => (e: Ev) => (e.stopPropagation(), fn?.());
const onKey = (p: P, e: Ev) =>
  void (isKey(e.key) && (e.preventDefault(), p.onClick?.()));
const fxBox = (s: boolean | undefined, c: string, id: string) =>
  s === false ? null : <Box className={c} data-testid={id} />;
const renderGround = (p: P, id: string) => (
  <>
    {fxBox(p.showShadow, 'reapti_pin_shadow', `${id}-shadow`)}
    {fxBox(p.showRadar, 'reapti_pin_radar', `${id}-radar`)}
  </>
);
const renderChip = (p: P, id: string) =>
  p.label ? (
    <Box className="reapti_pin_chip_container" data-testid={`${id}-chip`}>
      <M3eChip variant={chipVar(p)} onClick={onChip(p.onChipClick)}>
        {p.label}
      </M3eChip>
    </Box>
  ) : null;
const renderBody = (p: P, id: string, inline: boolean) => (
  <>
    {renderChip(p, id)}
    {inline ? renderGround(p, id) : null}
    <Box className="reapti_pin_icon" aria-hidden="true">
      <M3eIcon name={iconOf(p)} variant={p.iconVariant ?? 'rounded'} />
    </Box>
    {p.children}
  </>
);
const renderBtnPin = (p: P, id: string, body: ReactNode): PinEl => (
  <Box
    ref={refCol(p)}
    className={classesOf(p)}
    role="button"
    tabIndex={0}
    aria-label={ariaOf(p)}
    data-testid={id}
    onKeyDown={(e) => onKey(p, e)}
    onClick={p.onClick}
  >
    {body}
  </Box>
);
const renderPinBody = (p: P, id: string, inline: boolean): PinEl =>
  isInt(p) ? (
    renderBtnPin(p, id, renderBody(p, id, inline))
  ) : (
    <Box
      ref={refCol(p)}
      className={classesOf(p)}
      role="img"
      aria-label={ariaOf(p)}
      data-testid={id}
    >
      {renderBody(p, id, inline)}
    </Box>
  );
const renderGndMarker = (p: P, id: string) =>
  hasGnd(p) ? (
    <Box className="reapti_pin_ground_surface" data-testid={`${id}-ground`}>
      {renderGround(p, id)}
    </Box>
  ) : null;
export function MapPin(p: P): PinEl {
  const id = p.dataTestId ?? 'map-pin';
  if (!hasPos(p)) return renderPinBody(p, id, true);
  return (
    <Box
      ref={refCol(p)}
      data-testid={`${id}-marker`}
      data-alignment={bAlign(p)}
    >
      {renderGndMarker(p, id)}
      {renderPinBody(p, id, false)}
    </Box>
  );
}
