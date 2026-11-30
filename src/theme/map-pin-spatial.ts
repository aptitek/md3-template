import type { ReactNode } from 'react';

type VEdge = 'top' | 'bottom';
type HEdge = 'left' | 'right';

export type MapPinAlignment = 'map' | 'viewport' | 'auto';
export type MapPinAnchor = 'center' | VEdge | HEdge | `${VEdge}-${HEdge}`;
export type MapPinOrientation = 'billboard' | 'flat';
export type MapPinGroundEffects = 'both' | 'shadow' | 'radar' | 'none';
export type MapPinInteraction = 'auto' | 'static' | 'disabled';

export type MapPinHost = {
  readonly style: { readonly setProperty: (k: string, v: string) => void };
};

export type MapPinEvent = {
  readonly key?: string;
  readonly preventDefault: () => void;
  readonly stopPropagation: () => void;
};

export type MapPinProps = {
  readonly label?: ReactNode;
  readonly color?: string;
  readonly icon?: string;
  readonly iconVariant?: 'outlined' | 'rounded' | 'sharp';
  readonly chipVariant?: 'outlined' | 'elevated';
  readonly longitude?: number;
  readonly latitude?: number;
  readonly orientation?: MapPinOrientation;
  readonly pitchAlignment?: MapPinAlignment;
  readonly rotationAlignment?: MapPinAlignment;
  readonly anchor?: MapPinAnchor;
  readonly onClick?: () => void;
  readonly onChipClick?: () => void;
  readonly groundEffects?: MapPinGroundEffects;
  readonly interaction?: MapPinInteraction;
  readonly className?: string;
  readonly dataTestId?: string;
  readonly ariaLabel?: string;
  readonly locale?: string;
  readonly children?: ReactNode;
};

const flag = (condition: unknown, className: string): string =>
  condition ? ` ${className}` : '';

const hasAction = (props: MapPinProps): boolean =>
  Boolean(props.onClick ?? props.onChipClick);

export const isMapPinInteractive = (props: MapPinProps): boolean =>
  (props.interaction ?? 'auto') === 'auto' && hasAction(props);

export const hasMapPinGround = (props: MapPinProps): boolean =>
  props.groundEffects !== 'none';

export const hasMapPinCoordinates = (props: MapPinProps): boolean =>
  [props.longitude, props.latitude].every((v) => typeof v === 'number');

const resolvePitch = (props: MapPinProps): MapPinAlignment =>
  props.pitchAlignment ?? (props.orientation === 'flat' ? 'map' : 'viewport');

const resolveRotation = (props: MapPinProps): MapPinAlignment =>
  props.rotationAlignment ??
  (props.orientation === 'flat' ? 'auto' : 'viewport');

export const formatMapPinAlignment = (props: MapPinProps): string =>
  `${props.longitude},${props.latitude}:${resolvePitch(props)}:${resolveRotation(props)}:${props.anchor ?? 'bottom'}`;

export const resolveMapPinCustomAria = (
  props: MapPinProps
): string | undefined =>
  props.ariaLabel ||
  (typeof props.label === 'string' ? props.label : undefined);

export const resolveMapPinColor = (props: MapPinProps): string =>
  props.color ?? 'var(--theme-primary)';

const stateClasses = (props: MapPinProps): string =>
  `${flag(isMapPinInteractive(props), 'reapti_pin--interactive')}${flag(props.interaction === 'disabled', 'reapti_pin--disabled')}`;

export const resolveMapPinClasses = (props: MapPinProps): string =>
  `reapti_pin override-reapti_pin${flag(props.orientation !== 'flat', 'reapti_pin--billboard')}${stateClasses(props)}${props.className ? ` ${props.className}` : ''}`;

export const resolveMapPinIconName = (props: MapPinProps): string =>
  props.icon ?? 'location_on';

export const hasMapPinShadow = (fx?: MapPinGroundEffects): boolean =>
  fx !== 'none' && fx !== 'radar';

export const hasMapPinRadar = (fx?: MapPinGroundEffects): boolean =>
  fx !== 'none' && fx !== 'shadow';

export const isMapPinActivationKey = (key?: string): boolean =>
  key === 'Enter' || key === ' ';
