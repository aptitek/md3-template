import type { ReactNode } from 'react';

export type FlipCardElevation = 0 | 1 | 2 | 3 | 4 | 5;
export type FlipCardRect = Readonly<
  Record<'left' | 'top' | 'width' | 'height', number>
>;
export type FlipCardHost = Readonly<{
  getBoundingClientRect?: () => FlipCardRect;
  getAttribute?: (name: string) => string | null;
  setAttribute?: (name: string, value: string) => void;
  querySelector?: (sel: string) => Readonly<{
    classList?: Readonly<{ toggle: (t: string, f?: boolean) => boolean }>;
  }> | null;
  style?: Readonly<{
    setProperty: (name: string, value: string) => void;
    removeProperty?: (name: string) => string;
  }>;
}>;
export type FlipCardPointerEvent = Readonly<{
  clientX: number;
  clientY: number;
  currentTarget?: FlipCardHost | null;
}>;
export type FlipCardClickEvent = Readonly<{
  target?: unknown;
  currentTarget?: FlipCardHost | null;
}>;
export type FlipCardKeyEvent = Readonly<{
  key: string;
  preventDefault?: () => void;
  currentTarget?: FlipCardHost | null;
}>;

export interface FlipCardProps {
  readonly frontContent: ReactNode;
  readonly backContent?: ReactNode;
  readonly isFlipped?: boolean;
  readonly defaultFlipped?: boolean;
  readonly onFlip?: (isFlipped: boolean) => void;
  readonly ratio?: string | number;
  readonly tiltStrength?: number;
  readonly interactive?: boolean;
  readonly showHolo?: boolean;
  readonly holoMaskImage?: string;
  readonly showHoloBack?: boolean;
  readonly holoMaskImageBack?: string;
  readonly showSheen?: boolean;
  readonly isTransparent?: boolean;
  readonly elevation?: FlipCardElevation;
  readonly ariaLabel?: string;
  readonly locale?: string;
  readonly id?: string;
  readonly className?: string;
  readonly dataTestId?: string;
}

const INTERACTIVE_SEL =
  "input, textarea, select, button, a, [role='button'], [data-no-flip]";
const clampHalf = (v: number): number => Math.max(-0.5, Math.min(0.5, v));
const round1 = (v: number): number => Math.round(v * 10) / 10;
const round2 = (v: number): number => Math.round(v * 100) / 100;
const resolveTilt = (v?: number): number => Math.max(0, v ?? 1);
const isEnabled = (v?: boolean): boolean => v !== false;
const both = (a: boolean, b: boolean): boolean => a && b;

function resolveCardFlags(p: FlipCardProps) {
  const isInteractive = isEnabled(p.interactive);
  const tiltStrength = resolveTilt(p.tiltStrength);
  const canTilt = both(isInteractive, tiltStrength > 0);
  return {
    isInteractive,
    canFlip: both(isInteractive, Boolean(p.backContent)),
    canTilt,
    tiltStrength,
    showSheen: both(isEnabled(p.showSheen), canTilt),
  };
}

const formatMaskValue = (raw: string): string =>
  raw.includes('url(') || raw.includes('-gradient') ? raw : `url("${raw}")`;

function calculateOpticalState(
  point: readonly [number, number],
  rect: FlipCardRect,
  tiltStrength: number
) {
  const normX = clampHalf(
    (point[0] - rect.left) / Math.max(1, rect.width) - 0.5
  );
  const normY = clampHalf(
    (point[1] - rect.top) / Math.max(1, rect.height) - 0.5
  );
  const maxAngle = 15 * tiltStrength;
  return {
    rotateX: round2(-normY * 2 * maxAngle),
    rotateY: round2(normX * 2 * maxAngle),
    mouseX: round1((normX + 0.5) * 100),
    mouseY: round1((normY + 0.5) * 100),
    sheenX: round1((0.5 - normX) * 100),
    sheenY: round1((0.5 - normY) * 100),
    foilX: round1(50 + normX * 76),
    foilY: round1(50 + normY * 76),
    intensity: round2(Math.min(1, Math.hypot(normX, normY) * 2)),
  };
}

export type FlipCardOpticalState = ReturnType<typeof calculateOpticalState>;

const REST_OPTICAL = calculateOpticalState(
  [50, 50],
  { left: 0, top: 0, width: 100, height: 100 },
  1
);

const setAttr = (h: FlipCardHost | null | undefined, k: string, v: string) =>
  h?.setAttribute?.(k, v);
const setVar = (h: FlipCardHost | null | undefined, k: string, v: string) =>
  h?.style?.setProperty(k, v);
const findFace = (h: FlipCardHost, sel: string) =>
  h.querySelector ? h.querySelector(sel) : null;
const flipAngleOf = (flipped: boolean): string => (flipped ? '180deg' : '0deg');
const toDomEl = (t: unknown): Element | null =>
  typeof globalThis.Element !== 'undefined' && t instanceof globalThis.Element
    ? t
    : null;
const isActivationKey = (k: string): boolean => k === 'Enter' || k === ' ';
const readRect = (ev: FlipCardPointerEvent): FlipCardRect | undefined =>
  ev.currentTarget?.getBoundingClientRect?.();

function applyOpticalVars(
  host: FlipCardHost | null | undefined,
  opt: FlipCardOpticalState,
  hovering: boolean
): void {
  if (!host?.style) return;
  const pairs: ReadonlyArray<readonly [string, string]> = [
    ['--flip-card-rotate-x', `${opt.rotateX.toFixed(2)}deg`],
    ['--flip-card-rotate-y', `${opt.rotateY.toFixed(2)}deg`],
    ['--mouse-x', `${opt.mouseX}%`],
    ['--mouse-y', `${opt.mouseY}%`],
    ['--sheen-x', `${opt.sheenX}%`],
    ['--sheen-y', `${opt.sheenY}%`],
    ['--holo-foil-x', `${opt.foilX}%`],
    ['--holo-foil-y', `${opt.foilY}%`],
    ['--holo-intensity', String(opt.intensity)],
  ];
  pairs.forEach(([k, v]) => setVar(host, k, v));
  setAttr(host, 'data-hovering', String(hovering));
}

function syncMaskVar(
  st: NonNullable<FlipCardHost['style']>,
  prop: string,
  value?: string
): void {
  if (value) return st.setProperty(prop, formatMaskValue(value));
  st.removeProperty?.(prop);
}

function toggleFace(h: FlipCardHost, sel: string, away: boolean): void {
  const face = findFace(h, sel);
  if (face?.classList) face.classList.toggle('is-facing-away', away);
}

function applyFlipDom(host: FlipCardHost, flipped: boolean, canFlip: boolean) {
  setAttr(host, 'data-flipped', String(flipped));
  if (canFlip) setAttr(host, 'aria-expanded', String(flipped));
  setVar(host, '--flip-card-flip-angle', flipAngleOf(flipped));
  toggleFace(host, '.flip_card_front', flipped);
  toggleFace(host, '.flip_card_back', !flipped);
}

const syncRatio = (
  st: NonNullable<FlipCardHost['style']>,
  r?: string | number
): void => {
  if (r !== undefined) st.setProperty('--flip-card-ratio', String(r));
};

function syncCardHost(
  host: FlipCardHost | null,
  props: FlipCardProps,
  flipped: boolean
): void {
  if (!host?.style) return;
  applyFlipDom(host, flipped, resolveCardFlags(props).canFlip);
  syncRatio(host.style, props.ratio);
  syncMaskVar(host.style, '--holo-mask-image', props.holoMaskImage);
  syncMaskVar(host.style, '--holo-mask-image-back', props.holoMaskImageBack);
}

function isInteractiveTarget(
  target: unknown,
  host: FlipCardHost | null | undefined
): boolean {
  const el = toDomEl(target);
  if (!el) return false;
  const matched = el.closest(INTERACTIVE_SEL);
  return Boolean(matched && matched !== host);
}

const readAttr = (h: FlipCardHost | null | undefined): string | null =>
  h?.getAttribute ? h.getAttribute('data-flipped') : null;

function readCurrentFlipped(
  props: FlipCardProps,
  host: FlipCardHost | null | undefined
): boolean {
  if (props.isFlipped !== undefined) return props.isFlipped;
  const attr = readAttr(host);
  return attr === null ? Boolean(props.defaultFlipped) : attr === 'true';
}

const syncUncontrolled = (
  props: FlipCardProps,
  host: FlipCardHost | null | undefined,
  next: boolean
) => {
  if (props.isFlipped === undefined && host) applyFlipDom(host, next, true);
};

function toggleFlip(p: FlipCardProps, host: FlipCardHost | null | undefined) {
  if (!resolveCardFlags(p).canFlip) return;
  const next = !readCurrentFlipped(p, host);
  syncUncontrolled(p, host, next);
  p.onFlip?.(next);
}

function handleClick(props: FlipCardProps, ev: FlipCardClickEvent): void {
  if (!isInteractiveTarget(ev.target, ev.currentTarget)) {
    toggleFlip(props, ev.currentTarget);
  }
}

function handleKeyDown(props: FlipCardProps, ev: FlipCardKeyEvent): void {
  if (!isActivationKey(ev.key)) return;
  ev.preventDefault?.();
  toggleFlip(props, ev.currentTarget);
}

function handlePointerMove(props: FlipCardProps, ev: FlipCardPointerEvent) {
  const flags = resolveCardFlags(props);
  const rect = readRect(ev);
  if (!flags.canTilt || !rect) return;
  applyOpticalVars(
    ev.currentTarget,
    calculateOpticalState([ev.clientX, ev.clientY], rect, flags.tiltStrength),
    true
  );
}

function handlePointerLeave(
  props: FlipCardProps,
  host: FlipCardHost | null | undefined
): void {
  if (resolveCardFlags(props).canTilt)
    applyOpticalVars(host, REST_OPTICAL, false);
}

export const flipCardMotion = {
  resolveCardFlags,
  formatMaskValue,
  calculateOpticalState,
  isInteractiveTarget,
  syncCardHost,
  toggleFlip,
  handleClick,
  handleKeyDown,
  handlePointerMove,
  handlePointerLeave,
} as const;
