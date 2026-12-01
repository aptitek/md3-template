import { analogClockDrag } from './analog-clock-drag';
import { analogClockMath, type ClockTime } from './analog-clock-math';
import { analogClockPeriod } from './analog-clock-period';

type ClockHand = Parameters<typeof analogClockMath.buildPuckSvg>[1];
type DragTarget = ReturnType<typeof analogClockDrag.pickTarget>;
type RenderState = ReturnType<typeof analogClockMath.resolveClockState>;
type Angles = ReturnType<typeof analogClockDrag.nextAngles>;
type ClockNode = {
  readonly setAttribute: (name: string, value: string) => void;
  readonly replaceChildren: (...nodes: readonly string[]) => void;
};
type QueryHost = { readonly querySelector?: (sel: string) => ClockNode | null };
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
type PointerEvt = Record<'clientX' | 'clientY', number> & {
  readonly currentTarget?: AnalogClockHost;
};
type KeyEvt = Parameters<typeof analogClockDrag.stepByKey>[0] & {
  readonly currentTarget?: AnalogClockHost;
};
type Entry = {
  readonly state: RenderState;
  readonly selected: DragTarget;
  readonly dragging: DragTarget | null;
  readonly angles: Angles;
  readonly clipId: string;
};
type ActiveCtx = { readonly host: AnalogClockHost; readonly entry: Entry };
type ChangeFn = (value: ClockTime, endValue?: ClockTime) => void;

const COOKIE_PATH = analogClockMath.buildCookiePath();
const TICKS_SVG = analogClockMath.buildTicksSvg();
const HOST_STATE = new WeakMap<AnalogClockHost, Entry>();
const findEl = (host: QueryHost, sel: string): ClockNode | null =>
  host.querySelector ? host.querySelector(sel) : null;
const setAttr = (h: AnalogClockHost, sel: string, kv: [string, string]) => {
  findEl(h, sel)?.setAttribute(kv[0], kv[1]);
};

function renderClockSvg(
  s: RenderState,
  clipId = 'ac-clip',
  selected: DragTarget = 'hour'
): string {
  const act = analogClockDrag.activeTime(s);
  const { hourDeg, minuteDeg } = analogClockMath.timeToAngles(act);
  const puck = (k: ClockHand, deg: number) =>
    analogClockMath.buildPuckSvg(deg, k, {
      label: analogClockMath.formatHandleLabel(act, k, s.format),
      selected: selected === k,
    });
  return `<svg class="analog_clock_svg" viewBox="0 0 240 240" aria-hidden="true"><path class="analog_clock_cookie" d="${COOKIE_PATH}" /><g class="analog_clock_ticks">${TICKS_SVG}</g>${analogClockMath.buildPeriodSvg(s, clipId, selected)}${puck('hour', hourDeg)}${puck('minute', minuteDeg)}</svg>`;
}

function patchPeriod(h: AnalogClockHost, e: Entry): void {
  if (!e.state.hasPeriod) return;
  const sA = analogClockMath.timeToAngles(e.state.start);
  const eD = analogClockMath.timeToAngles(e.state.end).hourDeg;
  setAttr(h, '.analog_clock_wave_clip', [
    'd',
    analogClockMath.buildPeriodSectorPath(
      sA.hourDeg,
      eD,
      analogClockMath.WAVE_R + 10
    ),
  ]);
  analogClockPeriod.patchPeriodHandles(h, [sA.hourDeg, sA.minuteDeg], {
    angles: e.angles,
    selected: e.selected,
  });
}

const findPuckPart = (h: AnalogClockHost, p: string, k: ClockHand) =>
  findEl(h, `.analog_clock_handle_${p}_${k}`);
const pairNodes = (h: AnalogClockHost, k: ClockHand) => {
  const g = findPuckPart(h, 'group', k);
  const u = findPuckPart(h, 'upright', k);
  return g && u ? { g, u } : null;
};
const puckNodes = (h: AnalogClockHost, k: ClockHand) => {
  const pair = pairNodes(h, k);
  const t = findPuckPart(h, 'text', k);
  return pair && t ? { ...pair, t } : null;
};

function patchPuck(h: AnalogClockHost, kind: ClockHand, e: Entry): boolean {
  const n = puckNodes(h, kind);
  if (!n) return false;
  const deg = e.angles[kind];
  const act = analogClockDrag.activeTime(e.state);
  n.g.setAttribute('style', `transform:rotate(${deg}deg)`);
  n.g.setAttribute('data-selected', String(e.selected === kind));
  n.u.setAttribute('style', `transform:rotate(${-deg}deg)`);
  n.t.replaceChildren(
    analogClockMath.formatHandleLabel(act, kind, e.state.format)
  );
  return true;
}

const patchReadout = (h: AnalogClockHost, s: RenderState) => {
  if (!h.parentElement) return;
  findEl(
    h.parentElement,
    '[data-testid="analog-clock-readout"]'
  )?.replaceChildren(analogClockMath.formatReadout(s));
};

function patchInPlace(h: AnalogClockHost, e: Entry): boolean {
  if (!patchPuck(h, 'hour', e) || !patchPuck(h, 'minute', e)) return false;
  patchPeriod(h, e);
  patchReadout(h, e.state);
  return true;
}

const keepSelected = (prev: Entry | undefined, s: RenderState): DragTarget =>
  prev && analogClockDrag.availableTargets(s).includes(prev.selected)
    ? prev.selected
    : 'hour';
const prevClip = (prev?: Entry) =>
  prev ? prev.clipId : `ac-${crypto.randomUUID().slice(0, 8)}`;
const resolveEntry = (
  prev: Entry | undefined,
  s: RenderState,
  sel?: DragTarget
): Entry => ({
  state: s,
  selected: sel ?? keepSelected(prev, s),
  dragging: null,
  angles: analogClockDrag.nextAngles(prev ? prev.angles : undefined, s),
  clipId: prevClip(prev),
});

const mountSvg = (h: AnalogClockHost, e: Entry): void => {
  h.setAttribute('data-selected-handle', e.selected);
  if (patchInPlace(h, e)) return;
  h.replaceChildren();
  h.insertAdjacentHTML(
    'afterbegin',
    renderClockSvg(e.state, e.clipId, e.selected)
  );
};

const syncEntry = (
  h: AnalogClockHost,
  s: RenderState,
  sel?: DragTarget
): Entry => {
  const e = resolveEntry(HOST_STATE.get(h), s, sel);
  HOST_STATE.set(h, e);
  const key = JSON.stringify([s, e.selected]);
  if (h.getAttribute('data-clock-key') === key) return e;
  h.setAttribute('data-clock-key', key);
  mountSvg(h, e);
  return e;
};

function syncStage(
  h: AnalogClockHost | null,
  s: RenderState,
  sel?: DragTarget
): void {
  if (h) syncEntry(h, s, sel);
}

const emitClock = (s: RenderState, fn?: ChangeFn) =>
  fn?.(s.start, s.hasPeriod ? s.end : undefined);
const lockDrag = (h: AnalogClockHost, e: Entry, target: DragTarget) => {
  HOST_STATE.set(h, { ...e, selected: target, dragging: target });
};
const selectOnly = (ctx: ActiveCtx, hit: DragTarget) => {
  lockDrag(ctx.host, syncEntry(ctx.host, ctx.entry.state, hit), hit);
};
const moveTarget = (
  ctx: ActiveCtx,
  target: DragTarget,
  spec: { readonly deg: number; readonly fn?: ChangeFn }
) => {
  const next = analogClockDrag.applyTarget(ctx.entry.state, spec.deg, target);
  lockDrag(ctx.host, syncEntry(ctx.host, next, target), target);
  emitClock(next, spec.fn);
};
const toActive = (host: AnalogClockHost, entry?: Entry): ActiveCtx | null =>
  entry && entry.state.mode !== 'readonly' ? { host, entry } : null;
const getActive = (host?: AnalogClockHost): ActiveCtx | null =>
  host ? toActive(host, HOST_STATE.get(host)) : null;

const ptrOff = (ctx: ActiveCtx, e: PointerEvt) =>
  analogClockDrag.pointerOffset(ctx.host.getBoundingClientRect(), e);

function handlePointerDown(e: PointerEvt, fn?: ChangeFn): void {
  const ctx = getActive(e.currentTarget);
  if (!ctx) return;
  const off = ptrOff(ctx, e);
  const hit = analogClockDrag.hitHandle(ctx.entry.state, off);
  if (hit) return selectOnly(ctx, hit);
  moveTarget(ctx, ctx.entry.selected, {
    deg: analogClockMath.pointToAngleDeg(off.dx, off.dy),
    fn,
  });
}

function handlePointerMove(e: PointerEvt, fn?: ChangeFn): void {
  const ctx = getActive(e.currentTarget);
  if (!ctx || !ctx.entry.dragging) return;
  const off = ptrOff(ctx, e);
  moveTarget(ctx, ctx.entry.dragging, {
    deg: analogClockMath.pointToAngleDeg(off.dx, off.dy),
    fn,
  });
}

function handlePointerUp(e: PointerEvt): void {
  const ctx = getActive(e.currentTarget);
  if (ctx) HOST_STATE.set(ctx.host, { ...ctx.entry, dragging: null });
}

const stepKeyCtx = (ctx: ActiveCtx | null, s: RenderState) => ({
  state: ctx ? ctx.entry.state : s,
  sel: ctx ? ctx.entry.selected : ('minute' as const),
});

const commitKey = (
  next: RenderState | null,
  ctx: ActiveCtx | null,
  spec: { readonly sel: DragTarget; readonly fn?: ChangeFn }
) => {
  if (!next) return;
  syncStage(ctx ? ctx.host : null, next, spec.sel);
  emitClock(next, spec.fn);
};

const resolveSwitch = (e: KeyEvt, ctx: ActiveCtx | null): DragTarget | null =>
  ctx
    ? analogClockDrag.resolveKeySelect(
        e.key,
        ctx.entry.selected,
        ctx.entry.state
      )
    : null;

function handleKeyDown(e: KeyEvt, s: RenderState, fn?: ChangeFn): void {
  const ctx = getActive(e.currentTarget);
  const sw = resolveSwitch(e, ctx);
  if (ctx && sw) {
    e.preventDefault();
    selectOnly(ctx, sw);
    return;
  }
  const { state, sel } = stepKeyCtx(ctx, s);
  commitKey(analogClockDrag.stepByKey(e, state, sel), ctx, { sel, fn });
}

const createClockHandlers = (s: RenderState, fn?: ChangeFn) => ({
  onPointerDown: (e: PointerEvt) => handlePointerDown(e, fn),
  onPointerMove: (e: PointerEvt) => handlePointerMove(e, fn),
  onPointerUp: handlePointerUp,
  onKeyDown: (e: KeyEvt) => handleKeyDown(e, s, fn),
});

export { analogClockDrag, analogClockMath, type ClockTime };
export const analogClockRuntime = {
  renderClockSvg,
  syncStage,
  handlePointerDown,
  handlePointerMove,
  handlePointerUp,
  handleKeyDown,
  createClockHandlers,
};
