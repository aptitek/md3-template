import { M3eButton } from '@m3e/react/button';
import { M3eIcon } from '@m3e/react/icon';
import '@m3e/react/shape';
import type { ShapeName } from '@m3e/react/shape';
import type { ReactElement, ReactNode } from 'react';
import { Box } from 'styled-system/jsx';
import { resolveA11yString } from '../../i18n/strings';
import {
  type HoldButtonBase,
  type HoldButtonBorderWidth,
  type HoldButtonEvent,
  type HoldButtonHost,
  resolveHoldBorderPx,
  syncHoldButtonShadowBase,
} from '../../theme/hold-button-shadow';

export type {
  HoldButtonBase,
  HoldButtonBorderWidth,
  HoldButtonEvent,
  HoldButtonHost,
};

export type HoldButtonProps = {
  readonly id?: string;
  readonly variant?: 'elevated' | 'filled' | 'tonal' | 'outlined' | 'text';
  readonly size?: 'extra-small' | 'small' | 'medium' | 'large' | 'extra-large';
  readonly shape?: ShapeName | 'rounded';
  readonly targetShape?: ShapeName | 'rounded';
  readonly holdingTime?: number;
  readonly retractDuration?: number;
  readonly borderWidth?: HoldButtonBorderWidth;
  readonly borderColor?: string;
  readonly disabled?: boolean;
  readonly icon?: ReactNode;
  readonly trailingIcon?: ReactNode;
  readonly children?: ReactNode;
  readonly ariaLabel?: string;
  readonly locale?: string;
  readonly dataTestId?: string;
  readonly onHoldComplete?: () => void;
  readonly onBriefPress?: () => void;
};

type MaybeHost = HoldButtonHost | null | undefined;
type HoldFn = ((host: MaybeHost) => void) & ((event: HoldButtonEvent) => void);
type HoldElement = ReactElement<Record<string, HoldFn>>;

const TIMERS = new WeakMap<HoldButtonHost, ReturnType<typeof setTimeout>>();
const shapeOf = (shape?: string, fallback = 'rounded') => shape ?? fallback;
const holdMs = (props: HoldButtonProps) => props.holdingTime ?? 1000;
const retractMs = (props: HoldButtonProps) => props.retractDuration ?? 350;
const borderColorOf = (props: HoldButtonProps) =>
  props.borderColor ?? 'var(--theme-secondary)';
const baseOf = (host: HoldButtonHost) =>
  host.shadowRoot?.querySelector('.base');
const isHoldKey = (event: HoldButtonEvent) =>
  !event.repeat && (event.key === 'Enter' || event.key === ' ');
const resolveAriaLabel = (props: HoldButtonProps) =>
  props.ariaLabel || resolveA11yString(props.locale, 'holdButtonLabel');

function initHoldButton(
  host: HoldButtonHost | null,
  props: HoldButtonProps
): void {
  if (!host) return;
  host.style.setProperty('--hold-duration', `${holdMs(props)}ms`);
  host.style.setProperty('--hold-retract-duration', `${retractMs(props)}ms`);
  host.style.setProperty(
    '--hold-border-width',
    `${resolveHoldBorderPx(props.borderWidth)}px`
  );
  host.style.setProperty('--hold-border-color', borderColorOf(props));
  syncHoldButtonShadowBase(baseOf(host));
  void host.updateComplete.then(() => syncHoldButtonShadowBase(baseOf(host)));
}

function completeHold(host: HoldButtonHost, props: HoldButtonProps): void {
  host.setAttribute('data-holding', 'false');
  host.setAttribute('data-completed', 'true');
  props.onHoldComplete?.();
}

function startHold(host: MaybeHost, props: HoldButtonProps): void {
  if (!host || props.disabled) return;
  clearTimeout(TIMERS.get(host));
  host.setAttribute('data-shape', shapeOf(props.targetShape, props.shape));
  host.setAttribute('data-holding', 'true');
  host.setAttribute('data-completed', 'false');
  const timer = setTimeout(() => completeHold(host, props), holdMs(props));
  TIMERS.set(host, timer);
}

function cancelHold(host: MaybeHost, props: HoldButtonProps): MaybeHost {
  if (host?.getAttribute('data-holding') !== 'true') return null;
  clearTimeout(TIMERS.get(host));
  host.setAttribute('data-holding', 'false');
  host.setAttribute('data-shape', shapeOf(props.shape));
  return host;
}

function releaseHold(host: MaybeHost, props: HoldButtonProps): void {
  const active = cancelHold(host, props);
  if (!active) return;
  active.setAttribute('data-shaking', 'true');
  setTimeout(() => active.setAttribute('data-shaking', 'false'), 400);
  props.onBriefPress?.();
}

function handleHoldKey(
  props: HoldButtonProps,
  event: HoldButtonEvent,
  action: typeof startHold
): void {
  if (!isHoldKey(event)) return;
  event.preventDefault?.();
  action(event.currentTarget, props);
}

const toIcon = (icon: ReactNode) =>
  typeof icon === 'string' ? <M3eIcon name={icon} /> : icon;

const renderSlot = (icon: ReactNode, slotName: string) =>
  icon ? (
    <Box slot={slotName} data-testid={`hold-button-${slotName}`}>
      {toIcon(icon)}
    </Box>
  ) : null;

const handlePointerDown = (event: HoldButtonEvent, props: HoldButtonProps) =>
  void (!event.button && startHold(event.currentTarget, props));

export function HoldButton(props: HoldButtonProps): HoldElement {
  return (
    <M3eButton
      ref={(el) => initHoldButton(el, props)}
      id={props.id}
      variant={props.variant}
      size={props.size}
      disabled={Boolean(props.disabled)}
      className="hold_button"
      aria-label={resolveAriaLabel(props)}
      data-shape={shapeOf(props.shape)}
      data-holding="false"
      data-disabled={String(Boolean(props.disabled))}
      data-testid={props.dataTestId ?? 'me3-hold-button'}
      onPointerDown={(e) => handlePointerDown(e, props)}
      onPointerUp={(e) => releaseHold(e.currentTarget, props)}
      onPointerLeave={(e) => cancelHold(e.currentTarget, props)}
      onPointerCancel={(e) => cancelHold(e.currentTarget, props)}
      onKeyDown={(e) => handleHoldKey(props, e, startHold)}
      onKeyUp={(e) => handleHoldKey(props, e, releaseHold)}
    >
      {renderSlot(props.icon, 'icon')}
      {props.children || resolveAriaLabel(props)}
      {renderSlot(props.trailingIcon, 'trailing-icon')}
    </M3eButton>
  );
}
