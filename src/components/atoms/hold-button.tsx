import { M3eButton } from '@m3e/react/button';
import { M3eIcon } from '@m3e/react/icon';
import type { ReactElement, ReactNode } from 'react';
import { Box } from 'styled-system/jsx';
import { resolveA11yString } from '../../i18n/strings';

const WIDTHS = { none: 0, thin: 1, medium: 2, thick: 3, heavy: 4 } as const;

export type HoldButtonBorderWidth = keyof typeof WIDTHS | number;

export interface HoldButtonHost {
  readonly getAttribute: (attrName: string) => string | null;
  readonly shadowRoot: ParentNode | null;
  readonly setAttribute: (attrName: string, attrValue: string) => void;
  readonly updateComplete: Promise<boolean>;
  readonly style: { readonly setProperty: (prop: string, val: string) => void };
}

export interface HoldButtonEvent {
  readonly key?: string;
  readonly repeat?: boolean;
  readonly button?: number;
  readonly currentTarget?: HoldButtonHost | null;
  readonly preventDefault?: () => void;
}

export interface HoldButtonProps {
  readonly id?: string;
  readonly variant?: 'elevated' | 'filled' | 'tonal' | 'outlined' | 'text';
  readonly size?: 'extra-small' | 'small' | 'medium' | 'large' | 'extra-large';
  readonly shape?: 'rounded' | 'square';
  readonly holdingTime?: number;
  readonly retractDuration?: number;
  readonly borderWidth?: HoldButtonBorderWidth;
  readonly disabled?: boolean;
  readonly icon?: ReactNode;
  readonly trailingIcon?: ReactNode;
  readonly children?: ReactNode;
  readonly ariaLabel?: string;
  readonly locale?: string;
  readonly dataTestId?: string;
  readonly onHoldComplete?: () => void;
  readonly onBriefPress?: () => void;
}

type MaybeHost = HoldButtonHost | null | undefined;
type HoldHandler = ((h: MaybeHost) => void) & ((e: HoldButtonEvent) => void);
type HoldButtonElement = ReactElement<Record<string, HoldHandler>>;

const SHADOW_BORDER_STYLE = `<style data-hold-border="true">:host{--m3e-filled-button-container-color:var(--theme-primary);--m3e-filled-button-label-text-color:var(--theme-on-primary);--m3e-filled-button-icon-color:var(--theme-on-primary);--m3e-tonal-button-container-color:var(--theme-secondary-container);--m3e-tonal-button-label-text-color:var(--theme-on-secondary-container);--m3e-tonal-button-icon-color:var(--theme-on-secondary-container);--m3e-elevated-button-container-color:var(--theme-surface-container-low);--m3e-elevated-button-label-text-color:var(--theme-on-surface);--m3e-elevated-button-icon-color:var(--theme-on-surface);--m3e-outlined-button-label-text-color:var(--theme-on-surface);--m3e-outlined-button-icon-color:var(--theme-on-surface);--m3e-outlined-button-outline-color:var(--theme-outline);--m3e-text-button-label-text-color:var(--theme-on-surface);--m3e-text-button-icon-color:var(--theme-on-surface)}.base{border-style:solid;border-width:0px;border-color:var(--hold-border-color,var(--theme-secondary));transition:border-width var(--hold-retract-duration,350ms) var(--motion-ease),border-color var(--hold-retract-duration,350ms) var(--motion-ease),outline-width var(--hold-retract-duration,350ms) var(--motion-ease),border-radius var(--motion-normal,250ms) var(--motion-ease)}:host([data-holding="true"]) .base{border-width:var(--hold-border-width,3px);border-color:var(--hold-border-color,var(--theme-secondary));transition:border-width var(--hold-duration,1000ms) var(--motion-ease),border-color var(--hold-duration,1000ms) var(--motion-ease),outline-width var(--hold-duration,1000ms) var(--motion-ease),border-radius var(--motion-normal,250ms) var(--motion-ease)}:host([data-completed="true"]) .base{border-width:var(--hold-border-width,3px);border-color:var(--hold-border-color,var(--theme-secondary))}</style>`;

const TIMERS = new WeakMap<HoldButtonHost, ReturnType<typeof setTimeout>>();

function borderPx(width?: HoldButtonBorderWidth): number {
  if (typeof width === 'number') return Math.max(0, width);
  return WIDTHS[width ?? 'thick'];
}

function holdMs(p: HoldButtonProps): number {
  return p.holdingTime ?? 1000;
}

function sync(base: Element | null | undefined): void {
  if (!base || base.hasAttribute('data-hold-border')) return;
  base.setAttribute('data-hold-border', 'true');
  base.insertAdjacentHTML('afterbegin', SHADOW_BORDER_STYLE);
}

function applyHoldVars(h: HoldButtonHost, p: HoldButtonProps): void {
  const r = p.retractDuration ?? 350;
  h.style.setProperty('--hold-duration', `${holdMs(p)}ms`);
  h.style.setProperty('--hold-retract-duration', `${r}ms`);
  h.style.setProperty('--hold-border-width', `${borderPx(p.borderWidth)}px`);
}

function initHoldButton(h: HoldButtonHost | null, p: HoldButtonProps): void {
  if (!h) return;
  applyHoldVars(h, p);
  sync(h.shadowRoot?.querySelector('.base'));
  void h.updateComplete.then(() => sync(h.shadowRoot?.querySelector('.base')));
}

function done(h: HoldButtonHost, p: HoldButtonProps): void {
  h.setAttribute('data-holding', 'false');
  h.setAttribute('data-completed', 'true');
  p.onHoldComplete?.();
}

function startHold(h: MaybeHost, p: HoldButtonProps): void {
  if (!h || p.disabled) return;
  clearTimeout(TIMERS.get(h));
  h.setAttribute('data-holding', 'true');
  h.setAttribute('data-completed', 'false');
  const timer = setTimeout(() => done(h, p), holdMs(p));
  TIMERS.set(h, timer);
}

function finishBrief(h: HoldButtonHost, p: HoldButtonProps, b: boolean): void {
  if (!b) return;
  h.setAttribute('data-shaking', 'true');
  setTimeout(() => h.setAttribute('data-shaking', 'false'), 400);
  p.onBriefPress?.();
}

function endHold(h: MaybeHost, p: HoldButtonProps, b: boolean): void {
  if (!h) return;
  clearTimeout(TIMERS.get(h));
  if (h.getAttribute('data-holding') !== 'true') return;
  h.setAttribute('data-holding', 'false');
  finishBrief(h, p, b);
}

function isHoldKey(e: HoldButtonEvent): boolean {
  return !e.repeat && (e.key === 'Enter' || e.key === ' ');
}

function handleKeyDown(p: HoldButtonProps, e: HoldButtonEvent): void {
  if (!isHoldKey(e)) return;
  e.preventDefault?.();
  startHold(e.currentTarget, p);
}

function handleKeyUp(p: HoldButtonProps, e: HoldButtonEvent): void {
  if (!isHoldKey(e)) return;
  e.preventDefault?.();
  endHold(e.currentTarget, p, true);
}

function handlePointerDown(p: HoldButtonProps, e: HoldButtonEvent): void {
  if (!e.button) startHold(e.currentTarget, p);
}

function renderSlot(icon: ReactNode, s: string): ReactNode {
  if (!icon) return null;
  const node = typeof icon === 'string' ? <M3eIcon name={icon} /> : icon;
  return (
    <Box slot={s} data-testid={`hold-button-${s}`}>
      {node}
    </Box>
  );
}

function resolveAriaLabel(p: HoldButtonProps): string {
  return p.ariaLabel || resolveA11yString(p.locale ?? 'en', 'holdButtonLabel');
}

export function HoldButton(props: HoldButtonProps): HoldButtonElement {
  return (
    <M3eButton
      ref={(el) => initHoldButton(el, props)}
      id={props.id}
      variant={props.variant}
      size={props.size}
      shape={props.shape}
      disabled={Boolean(props.disabled)}
      className="hold_button"
      aria-label={resolveAriaLabel(props)}
      data-holding="false"
      data-disabled={String(Boolean(props.disabled))}
      data-testid={props.dataTestId ?? 'me3-hold-button'}
      onPointerDown={(e) => handlePointerDown(props, e)}
      onPointerUp={(e) => endHold(e.currentTarget, props, true)}
      onPointerLeave={(e) => endHold(e.currentTarget, props, false)}
      onPointerCancel={(e) => endHold(e.currentTarget, props, false)}
      onKeyDown={(e) => handleKeyDown(props, e)}
      onKeyUp={(e) => handleKeyUp(props, e)}
    >
      {renderSlot(props.icon, 'icon')}
      {props.children || resolveAriaLabel(props)}
      {renderSlot(props.trailingIcon, 'trailing-icon')}
    </M3eButton>
  );
}
