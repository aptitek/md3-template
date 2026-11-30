import { M3eChip } from '@m3e/react/chips';
import { M3eIcon } from '@m3e/react/icon';
import type { ReactElement, ReactNode } from 'react';
import { Box } from 'styled-system/jsx';
import { resolveA11yString } from '../../i18n/strings';
import {
  formatMapPinAlignment,
  hasMapPinCoordinates,
  hasMapPinGround,
  hasMapPinRadar,
  hasMapPinShadow,
  isMapPinActivationKey,
  isMapPinInteractive,
  type MapPinAlignment,
  type MapPinAnchor,
  type MapPinEvent,
  type MapPinGroundEffects,
  type MapPinHost,
  type MapPinInteraction,
  type MapPinOrientation,
  type MapPinProps,
  resolveMapPinClasses,
  resolveMapPinColor,
  resolveMapPinCustomAria,
  resolveMapPinIconName,
} from '../../theme/map-pin-spatial';

export type {
  MapPinAlignment,
  MapPinAnchor,
  MapPinEvent,
  MapPinGroundEffects,
  MapPinHost,
  MapPinInteraction,
  MapPinOrientation,
  MapPinProps,
};

type PinFn = ((el: MapPinHost | null) => void) & ((e: MapPinEvent) => void);
type PinElement = ReactElement<Record<string, PinFn | ReactNode>>;

const applyPinColor =
  (props: MapPinProps) =>
  (el: MapPinHost | null): void =>
    void el?.style.setProperty('--map-pin-color', resolveMapPinColor(props));

const handleChipClick = (fn?: () => void) => (e: MapPinEvent) => (
  e.stopPropagation(),
  fn?.()
);

const handlePinKeyDown = (props: MapPinProps, e: MapPinEvent): void =>
  void (
    isMapPinActivationKey(e.key) && (e.preventDefault(), props.onClick?.())
  );

const renderEffectBox = (show: boolean, className: string, testId: string) =>
  show ? <Box className={className} data-testid={testId} /> : null;

const renderGroundEffects = (props: MapPinProps, id: string) => (
  <>
    {renderEffectBox(
      hasMapPinShadow(props.groundEffects),
      'reapti_pin_shadow',
      `${id}-shadow`
    )}
    {renderEffectBox(
      hasMapPinRadar(props.groundEffects),
      'reapti_pin_radar',
      `${id}-radar`
    )}
  </>
);

const renderChip = (props: MapPinProps, id: string) =>
  props.label ? (
    <Box className="reapti_pin_chip_container" data-testid={`${id}-chip`}>
      <M3eChip
        variant={props.chipVariant ?? 'elevated'}
        onClick={handleChipClick(props.onChipClick)}
      >
        {props.label}
      </M3eChip>
    </Box>
  ) : null;

const resolveAriaLabel = (props: MapPinProps): string =>
  resolveMapPinCustomAria(props) ??
  resolveA11yString(props.locale, 'mapPinLabel');

const renderBody = (props: MapPinProps, id: string, inlineGround: boolean) => (
  <>
    {renderChip(props, id)}
    {inlineGround ? renderGroundEffects(props, id) : null}
    <Box className="reapti_pin_icon" aria-hidden="true">
      <M3eIcon
        name={resolveMapPinIconName(props)}
        variant={props.iconVariant ?? 'rounded'}
      />
    </Box>
    {props.children}
  </>
);

const renderInteractivePin = (
  props: MapPinProps,
  id: string,
  body: ReactNode
): PinElement => (
  <Box
    ref={applyPinColor(props)}
    className={resolveMapPinClasses(props)}
    role="button"
    tabIndex={0}
    aria-label={resolveAriaLabel(props)}
    data-testid={id}
    onKeyDown={(e) => handlePinKeyDown(props, e)}
    onClick={props.onClick}
  >
    {body}
  </Box>
);

const renderPinBody = (
  props: MapPinProps,
  id: string,
  inlineGround: boolean
): PinElement =>
  isMapPinInteractive(props) ? (
    renderInteractivePin(props, id, renderBody(props, id, inlineGround))
  ) : (
    <Box
      ref={applyPinColor(props)}
      className={resolveMapPinClasses(props)}
      role="img"
      aria-label={resolveAriaLabel(props)}
      data-testid={id}
    >
      {renderBody(props, id, inlineGround)}
    </Box>
  );

const renderGroundMarker = (props: MapPinProps, id: string) =>
  hasMapPinGround(props) ? (
    <Box className="reapti_pin_ground_surface" data-testid={`${id}-ground`}>
      {renderGroundEffects(props, id)}
    </Box>
  ) : null;

export function MapPin(props: MapPinProps): PinElement {
  const id = props.dataTestId ?? 'map-pin';
  if (!hasMapPinCoordinates(props)) return renderPinBody(props, id, true);
  return (
    <Box
      ref={applyPinColor(props)}
      data-testid={`${id}-marker`}
      data-alignment={formatMapPinAlignment(props)}
    >
      {renderGroundMarker(props, id)}
      {renderPinBody(props, id, false)}
    </Box>
  );
}
