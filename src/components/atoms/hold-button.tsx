import { M3eButton } from '@m3e/react/button';
import { M3eIcon } from '@m3e/react/icon';
import '@m3e/react/shape';
import type { ShapeName } from '@m3e/react/shape';
import type { ReactElement, ReactNode } from 'react';
import { Box } from 'styled-system/jsx';
import { resolveA11yString } from '../../i18n/strings';

const WIDTHS = { none: 0, thin: 1, medium: 2, thick: 3, heavy: 4 } as const;
const S = ':host([data-shape="$1"]) .base,:host([data-shape="$1"]) .wrapper';
const PROP_CSS = `<style data-hold-property="true">@property --hold-angle{syntax:"<angle>";initial-value:0deg;inherits:true}</style>`;
const SHADOW_BORDER_CSS = `@property --hold-angle{syntax:"<angle>";initial-value:0deg;inherits:true}:host{--m3e-filled-button-container-color:var(--theme-primary);--m3e-filled-button-label-text-color:var(--theme-on-primary);--m3e-filled-button-icon-color:var(--theme-on-primary);--m3e-tonal-button-container-color:var(--theme-secondary-container);--m3e-tonal-button-label-text-color:var(--theme-on-secondary-container);--m3e-tonal-button-icon-color:var(--theme-on-secondary-container);--m3e-elevated-button-container-color:var(--theme-surface-container-low);--m3e-elevated-button-label-text-color:var(--theme-on-surface);--m3e-elevated-button-icon-color:var(--theme-on-surface);--m3e-outlined-button-label-text-color:var(--theme-on-surface);--m3e-outlined-button-icon-color:var(--theme-on-surface);--m3e-outlined-button-outline-color:var(--theme-outline);--m3e-text-button-label-text-color:var(--theme-on-surface);--m3e-text-button-icon-color:var(--theme-on-surface);--m3e-button-disabled-container-color:var(--theme-surface-variant);--m3e-button-disabled-label-text-color:var(--theme-on-surface);--m3e-button-disabled-icon-color:var(--theme-on-surface);--_hold-bg:var(--theme-primary);--_hold-rest:color-mix(in srgb,var(--theme-outline) 28%,transparent)}:host([variant="tonal"]){--_hold-bg:var(--theme-secondary-container)}:host([variant="elevated"]){--_hold-bg:var(--theme-surface-container-low)}:host([variant="outlined"]){--_hold-bg:var(--hold-surface-color,var(--theme-surface));--_hold-rest:var(--theme-outline)}:host([variant="text"]){--_hold-bg:var(--hold-surface-color,var(--theme-surface))}.elevation,.state-layer,.ripple{display:none!important}.base{position:relative;overflow:hidden!important;box-sizing:border-box!important;padding:var(--hold-border-width,3px)!important;outline:none!important;border-radius:9999px!important;background:transparent!important;transition:clip-path 350ms var(--motion-ease),border-radius 350ms var(--motion-ease)!important}.base::before{--hold-angle:0deg;content:"";position:absolute;top:50%;left:50%;width:500%;aspect-ratio:1/1;transform:translate(-50%,-50%) scaleY(0.22);pointer-events:none;background-image:conic-gradient(from 0deg,var(--hold-border-color,var(--theme-secondary)) var(--hold-angle,0deg),var(--_hold-rest,transparent) 0deg);transition:--hold-angle var(--hold-retract-duration,350ms) cubic-bezier(0.34,1.3,0.64,1)!important}:host(:not([data-shape="rounded"])) .base{padding:calc(var(--hold-border-width,3px) * 1.5) calc(var(--hold-border-width,3px) * 2.5)!important;border-radius:0px!important}:host([data-holding="true"]) .base::before{--hold-angle:360deg;transition:--hold-angle var(--hold-duration,1000ms) linear!important}:host([data-completed="true"]) .base::before{--hold-angle:360deg}.wrapper{position:relative;z-index:1;box-sizing:border-box;width:100%;height:100%;border-radius:inherit;background-color:var(--_hold-bg,var(--theme-primary));transition:clip-path 350ms var(--motion-ease),border-radius 350ms var(--motion-ease),background-color var(--motion-fast,150ms) var(--motion-ease)!important}`;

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
}

type MaybeHost = HoldButtonHost | null | undefined;
type HoldFn = ((h: MaybeHost) => void) & ((e: HoldButtonEvent) => void);
type HoldElement = ReactElement<Record<string, HoldFn>>;

const TIMERS = new WeakMap<HoldButtonHost, ReturnType<typeof setTimeout>>();
const shapeOf = (s?: string, fb = 'rounded') => s ?? fb;
const holdMs = (p: HoldButtonProps) => p.holdingTime ?? 1000;
const retractMs = (p: HoldButtonProps) => p.retractDuration ?? 350;
const baseOf = (h: HoldButtonHost) => h.shadowRoot?.querySelector('.base');
const borderPx = (w?: HoldButtonBorderWidth) =>
  typeof w === 'number' ? Math.max(0, w) : WIDTHS[w ?? 'thick'];
const isHoldKey = (e: HoldButtonEvent) =>
  !e.repeat && (e.key === 'Enter' || e.key === ' ');
const resolveAriaLabel = (p: HoldButtonProps) =>
  p.ariaLabel || resolveA11yString(p.locale ?? 'en', 'holdButtonLabel');

function shapeStyleTag(): string {
  globalThis.document?.head.insertAdjacentHTML('beforeend', PROP_CSS);
  const c = globalThis.customElements?.get('m3e-shape');
  const s = [Reflect.get(Object(Reflect.get(Object(c), 'styles')), 1)].flat();
  return `<style data-hold-border="true">${SHADOW_BORDER_CSS}${s.join('').replaceAll(/:host\(\[name="([^"]+)"\]\) \.wrapper/g, S)}</style>`;
}

function sync(base: Element | null | undefined): void {
  if (!base || base.hasAttribute('data-hold-border')) return;
  base.setAttribute('data-hold-border', 'true');
  base.insertAdjacentHTML('afterbegin', shapeStyleTag());
}

function initHoldButton(h: HoldButtonHost | null, p: HoldButtonProps): void {
  if (!h) return;
  const c = p.borderColor ?? 'var(--theme-secondary)';
  h.style.setProperty('--hold-duration', `${holdMs(p)}ms`);
  h.style.setProperty('--hold-retract-duration', `${retractMs(p)}ms`);
  h.style.setProperty('--hold-border-width', `${borderPx(p.borderWidth)}px`);
  h.style.setProperty('--hold-border-color', c);
  sync(baseOf(h));
  void h.updateComplete.then(() => sync(baseOf(h)));
}

function done(h: HoldButtonHost, p: HoldButtonProps): void {
  h.setAttribute('data-holding', 'false');
  h.setAttribute('data-completed', 'true');
  p.onHoldComplete?.();
}

function hold(h: MaybeHost, p: HoldButtonProps): void {
  if (!h || p.disabled) return;
  clearTimeout(TIMERS.get(h));
  h.setAttribute('data-shape', shapeOf(p.targetShape, p.shape));
  h.setAttribute('data-holding', 'true');
  h.setAttribute('data-completed', 'false');
  const t = setTimeout(() => done(h, p), holdMs(p));
  TIMERS.set(h, t);
}

function cancelHold(h: MaybeHost, p: HoldButtonProps): MaybeHost {
  if (h?.getAttribute('data-holding') !== 'true') return null;
  clearTimeout(TIMERS.get(h));
  h.setAttribute('data-holding', 'false');
  h.setAttribute('data-shape', shapeOf(p.shape));
  return h;
}

function releaseHold(h: MaybeHost, p: HoldButtonProps): void {
  const a = cancelHold(h, p);
  if (!a) return;
  a.setAttribute('data-shaking', 'true');
  setTimeout(() => a.setAttribute('data-shaking', 'false'), 400);
  p.onBriefPress?.();
}

function onKey(p: HoldButtonProps, e: HoldButtonEvent, fn: typeof hold): void {
  if (!isHoldKey(e)) return;
  e.preventDefault?.();
  fn(e.currentTarget, p);
}

const toIcon = (i: ReactNode) =>
  typeof i === 'string' ? <M3eIcon name={i} /> : i;
const renderSlot = (i: ReactNode, s: string) =>
  i ? (
    <Box slot={s} data-testid={`hold-button-${s}`}>
      {toIcon(i)}
    </Box>
  ) : null;

export function HoldButton(p: HoldButtonProps): HoldElement {
  return (
    <M3eButton
      ref={(el) => initHoldButton(el, p)}
      id={p.id}
      variant={p.variant}
      size={p.size}
      disabled={Boolean(p.disabled)}
      className="hold_button"
      aria-label={resolveAriaLabel(p)}
      data-shape={shapeOf(p.shape)}
      data-holding="false"
      data-disabled={String(Boolean(p.disabled))}
      data-testid={p.dataTestId ?? 'me3-hold-button'}
      onPointerDown={(e) => void (!e.button && hold(e.currentTarget, p))}
      onPointerUp={(e) => releaseHold(e.currentTarget, p)}
      onPointerLeave={(e) => cancelHold(e.currentTarget, p)}
      onPointerCancel={(e) => cancelHold(e.currentTarget, p)}
      onKeyDown={(e) => onKey(p, e, hold)}
      onKeyUp={(e) => onKey(p, e, releaseHold)}
    >
      {renderSlot(p.icon, 'icon')}
      {p.children || resolveAriaLabel(p)}
      {renderSlot(p.trailingIcon, 'trailing-icon')}
    </M3eButton>
  );
}
