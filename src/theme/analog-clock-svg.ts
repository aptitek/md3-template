import { analogClockDrag } from './analog-clock-drag';
import { analogClockMath, type ClockTime } from './analog-clock-math';

type ClockHand = Parameters<typeof analogClockMath.buildPuckSvg>[1];
type DragTarget = ReturnType<typeof analogClockDrag.pickTarget>;
type RenderState = ReturnType<typeof analogClockMath.resolveClockState>;
type ClockNode = {
  readonly setAttribute: (name: string, value: string) => void;
  readonly replaceChildren: (...nodes: readonly string[]) => void;
};
type QueryHost = {
  readonly querySelector?: (sel: string) => ClockNode | null;
};
type AnalogClockHost = QueryHost & {
  readonly getAttribute: (name: string) => string | null;
  readonly setAttribute: (name: string, value: string) => void;
  readonly replaceChildren: () => void;
  readonly insertAdjacentHTML: (pos: InsertPosition, html: string) => void;
  readonly getBoundingClientRect: () => Record<
    'left' | 'top' | 'width' | 'height',
    number
  >;
  readonly parentElement?: QueryHost | null;
};
type PointerEvt = {
  readonly clientX: number;
  readonly clientY: number;
  readonly currentTarget?: AnalogClockHost;
};
type KeyEvt = Parameters<typeof analogClockDrag.stepByKey>[0];
type Angles = Record<'hour' | 'minute' | 'start' | 'end', number>;
type Entry = {
  readonly state: RenderState;
  readonly dragging: DragTarget | null;
  readonly angles: Angles;
  readonly clipId: string;
};
type ChangeFn = (value: ClockTime, endValue?: ClockTime) => void;

const COOKIE_PATH = analogClockMath.buildCookiePath();
const TICKS_SVG = analogClockMath.buildTicksSvg();
const HOST_STATE = new WeakMap<AnalogClockHost, Entry>();

const findEl = (host: QueryHost, sel: string): ClockNode | null =>
  host.querySelector ? host.querySelector(sel) : null;
const setAttr = (
  host: AnalogClockHost,
  sel: string,
  kv: readonly [string, string]
): void => {
  findEl(host, sel)?.setAttribute(kv[0], kv[1]);
};

function initialAngles(s: RenderState): Angles {
  const a = analogClockMath.timeToAngles(analogClockDrag.activeTime(s));
  return {
    hour: a.hourDeg,
    minute: a.minuteDeg,
    start: analogClockMath.timeToAngles(s.start).hourDeg,
    end: analogClockMath.timeToAngles(s.end).hourDeg,
  };
}

const nextAngles = (prev: Angles | undefined, s: RenderState): Angles => {
  const c = initialAngles(s);
  if (!prev) return c;
  return {
    hour: analogClockMath.shortestAngle(prev.hour, c.hour),
    minute: analogClockMath.shortestAngle(prev.minute, c.minute),
    start: analogClockMath.shortestAngle(prev.start, c.start),
    end: analogClockMath.shortestAngle(prev.end, c.end),
  };
};

function renderClockSvg(s: RenderState, clipId = 'ac-clip'): string {
  const act = analogClockDrag.activeTime(s);
  const { hourDeg, minuteDeg } = analogClockMath.timeToAngles(act);
  const h = analogClockMath.buildPuckSvg(
    hourDeg,
    'hour',
    analogClockMath.formatHandleLabel(act, 'hour', s.format)
  );
  const m = analogClockMath.buildPuckSvg(
    minuteDeg,
    'minute',
    analogClockMath.formatHandleLabel(act, 'minute', s.format)
  );
  return `<svg class="analog_clock_svg" viewBox="0 0 240 240" aria-hidden="true"><path class="analog_clock_cookie" d="${COOKIE_PATH}" /><g class="analog_clock_ticks">${TICKS_SVG}</g>${analogClockMath.buildPeriodSvg(s, clipId)}${h}${m}</svg>`;
}

function patchPeriodHandle(
  host: AnalogClockHost,
  ep: 'start' | 'end',
  spec: { readonly deg: number; readonly active: boolean }
): void {
  const sel = `.analog_clock_period_handle_${ep}`;
  setAttr(host, sel, ['style', `transform:rotate(${spec.deg}deg)`]);
  setAttr(host, sel, ['data-active', String(spec.active)]);
}

function patchPeriod(
  host: AnalogClockHost,
  s: RenderState,
  angles: Angles
): void {
  if (!s.hasPeriod) return;
  const sD = analogClockMath.timeToAngles(s.start).hourDeg;
  const eD = analogClockMath.timeToAngles(s.end).hourDeg;
  setAttr(host, '.analog_clock_sector', [
    'd',
    analogClockMath.buildPeriodSectorPath(sD, eD),
  ]);
  setAttr(host, '.analog_clock_wave_clip', [
    'd',
    analogClockMath.buildPeriodSectorPath(sD, eD, analogClockMath.WAVE_R + 10),
  ]);
  patchPeriodHandle(host, 'start', {
    deg: angles.start,
    active: s.activeEndpoint === 'start',
  });
  patchPeriodHandle(host, 'end', {
    deg: angles.end,
    active: s.activeEndpoint === 'end',
  });
}

function findPuckPair(
  host: AnalogClockHost,
  kind: ClockHand
): readonly [ClockNode, ClockNode] | null {
  const g = findEl(host, `.analog_clock_handle_group_${kind}`);
  if (!g) return null;
  const u = findEl(host, `.analog_clock_handle_upright_${kind}`);
  return u ? [g, u] : null;
}

function patchPuck(
  host: AnalogClockHost,
  kind: ClockHand,
  spec: { readonly deg: number; readonly label: string }
): boolean {
  const pair = findPuckPair(host, kind);
  if (!pair) return false;
  const t = findEl(host, `.analog_clock_handle_text_${kind}`);
  if (!t) return false;
  pair[0].setAttribute('style', `transform:rotate(${spec.deg}deg)`);
  pair[1].setAttribute('style', `transform:rotate(${-spec.deg}deg)`);
  t.replaceChildren(spec.label);
  return true;
}

function patchReadout(host: AnalogClockHost, s: RenderState): void {
  if (!host.parentElement) return;
  findEl(
    host.parentElement,
    '[data-testid="analog-clock-readout"]'
  )?.replaceChildren(analogClockMath.formatReadout(s));
}

function patchInPlace(
  host: AnalogClockHost,
  s: RenderState,
  angles: Angles
): boolean {
  const act = analogClockDrag.activeTime(s);
  const okH = patchPuck(host, 'hour', {
    deg: angles.hour,
    label: analogClockMath.formatHandleLabel(act, 'hour', s.format),
  });
  const okM = patchPuck(host, 'minute', {
    deg: angles.minute,
    label: analogClockMath.formatHandleLabel(act, 'minute', s.format),
  });
  if (!okH || !okM) return false;
  patchPeriod(host, s, angles);
  patchReadout(host, s);
  return true;
}

const buildKey = (s: RenderState): string =>
  `${s.mode}:${s.format}:${s.readoutMode}:${s.activeEndpoint}:${s.start.hours}:${s.start.minutes}:${s.end.hours}:${s.end.minutes}:${String(s.hasPeriod)}`;

const resolveEntry = (prev: Entry | undefined, s: RenderState): Entry => ({
  state: s,
  dragging: null,
  angles: nextAngles(prev?.angles, s),
  clipId: prev ? prev.clipId : `ac-${crypto.randomUUID().slice(0, 8)}`,
});

const mountStage = (host: AnalogClockHost, s: RenderState, e: Entry): void => {
  if (patchInPlace(host, s, e.angles)) return;
  host.replaceChildren();
  host.insertAdjacentHTML('afterbegin', renderClockSvg(s, e.clipId));
};

function syncStage(host: AnalogClockHost | null, s: RenderState): void {
  if (!host) return;
  const entry = resolveEntry(HOST_STATE.get(host), s);
  HOST_STATE.set(host, entry);
  const key = buildKey(s);
  if (host.getAttribute('data-clock-key') === key) return;
  host.setAttribute('data-clock-key', key);
  mountStage(host, s, entry);
}

const emitClock = (s: RenderState, onChange?: ChangeFn): void => {
  onChange?.(s.start, s.hasPeriod ? s.end : undefined);
};

const lockDrag = (host: AnalogClockHost, target: DragTarget): void => {
  const u = HOST_STATE.get(host);
  if (u) HOST_STATE.set(host, { ...u, dragging: target });
};

function applyDrag(
  host: AnalogClockHost,
  event: PointerEvt,
  onChange?: ChangeFn
): void {
  const entry = HOST_STATE.get(host);
  if (!entry || entry.state.mode === 'readonly') return;
  const r = host.getBoundingClientRect();
  const off = {
    dx: event.clientX - (r.left + r.width / 2),
    dy: event.clientY - (r.top + r.height / 2),
    half: Math.max(1, r.width / 2),
  };
  const target = analogClockDrag.pickTarget(entry.dragging, entry.state, off);
  const deg = analogClockMath.pointToAngleDeg(off.dx, off.dy);
  const next = analogClockDrag.applyTarget(entry.state, deg, target);
  syncStage(host, next);
  lockDrag(host, target);
  emitClock(next, onChange);
}

const handlePointerDown = (e: PointerEvt, onChange?: ChangeFn): void => {
  if (e.currentTarget) applyDrag(e.currentTarget, e, onChange);
};
const applyMove = (h: AnalogClockHost, e: PointerEvt, fn?: ChangeFn): void => {
  if (HOST_STATE.get(h)?.dragging) applyDrag(h, e, fn);
};
const handlePointerMove = (e: PointerEvt, onChange?: ChangeFn): void => {
  if (e.currentTarget) applyMove(e.currentTarget, e, onChange);
};
const clearDrag = (h: AnalogClockHost): void => {
  const entry = HOST_STATE.get(h);
  if (entry) HOST_STATE.set(h, { ...entry, dragging: null });
};
const handlePointerUp = (e: PointerEvt): void => {
  if (e.currentTarget) clearDrag(e.currentTarget);
};
const handleKeyDown = (e: KeyEvt, s: RenderState, fn?: ChangeFn): void => {
  const next = analogClockDrag.stepByKey(e, s);
  if (next) emitClock(next, fn);
};

const createClockHandlers = (s: RenderState, onChange?: ChangeFn) => ({
  onPointerDown: (e: PointerEvt) => handlePointerDown(e, onChange),
  onPointerMove: (e: PointerEvt) => handlePointerMove(e, onChange),
  onPointerUp: (e: PointerEvt) => handlePointerUp(e),
  onKeyDown: (e: KeyEvt) => handleKeyDown(e, s, onChange),
});

export const analogClockRuntime = {
  renderClockSvg,
  syncStage,
  handlePointerDown,
  handlePointerMove,
  handlePointerUp,
  handleKeyDown,
  createClockHandlers,
};
