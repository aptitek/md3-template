import { analogClockDrag } from './analog-clock-drag';
import { analogClockMath, type ClockTime } from './analog-clock-math';

type ClockHand = Parameters<typeof analogClockMath.buildPuckSvg>[1];
type DragTarget = ReturnType<typeof analogClockDrag.pickTarget>;
type RenderState = ReturnType<typeof analogClockMath.resolveClockState>;
type Angles = ReturnType<typeof analogClockDrag.nextAngles>;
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
  const sD = analogClockMath.timeToAngles(e.state.start).hourDeg;
  const eD = analogClockMath.timeToAngles(e.state.end).hourDeg;
  setAttr(h, '.analog_clock_sector', [
    'd',
    analogClockMath.buildPeriodSectorPath(sD, eD),
  ]);
  setAttr(h, '.analog_clock_wave_clip', [
    'd',
    analogClockMath.buildPeriodSectorPath(sD, eD, analogClockMath.WAVE_R + 10),
  ]);
  (['start', 'end'] as const).forEach((ep) => {
    const sel = `.analog_clock_period_handle_${ep}`;
    setAttr(h, sel, ['style', `transform:rotate(${e.angles[ep]}deg)`]);
    setAttr(h, sel, ['data-selected', String(e.selected === `period-${ep}`)]);
  });
}

const pairNodes = (h: AnalogClockHost, kind: ClockHand) => {
  const g = findEl(h, `.analog_clock_handle_group_${kind}`);
  const u = findEl(h, `.analog_clock_handle_upright_${kind}`);
  return g && u ? { g, u } : null;
};
const puckNodes = (h: AnalogClockHost, kind: ClockHand) => {
  const pair = pairNodes(h, kind);
  const t = findEl(h, `.analog_clock_handle_text_${kind}`);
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

const buildKey = (s: RenderState, sel: DragTarget): string =>
  `${s.mode}:${s.format}:${s.readoutMode}:${s.activeEndpoint}:${sel}:${s.start.hours}:${s.start.minutes}:${s.end.hours}:${s.end.minutes}:${String(s.hasPeriod)}`;
const keepSelected = (prev: Entry | undefined, s: RenderState): DragTarget => {
  const cur = prev ? prev.selected : 'hour';
  return analogClockDrag.availableTargets(s).includes(cur) ? cur : 'hour';
};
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

function syncStage(
  h: AnalogClockHost | null,
  s: RenderState,
  sel?: DragTarget
): void {
  if (!h) return;
  const e = resolveEntry(HOST_STATE.get(h), s, sel);
  HOST_STATE.set(h, e);
  const key = buildKey(s, e.selected);
  if (h.getAttribute('data-clock-key') === key) return;
  h.setAttribute('data-clock-key', key);
  mountSvg(h, e);
}

const emitClock = (s: RenderState, fn?: ChangeFn) =>
  fn?.(s.start, s.hasPeriod ? s.end : undefined);
const lockDrag = (h: AnalogClockHost, target: DragTarget) => {
  const u = HOST_STATE.get(h);
  if (u) HOST_STATE.set(h, { ...u, selected: target, dragging: target });
};
const selectOnly = (ctx: ActiveCtx, hit: DragTarget) => {
  const ep = analogClockDrag.nextEndpoint(hit, ctx.entry.state.activeEndpoint);
  syncStage(ctx.host, { ...ctx.entry.state, activeEndpoint: ep }, hit);
  lockDrag(ctx.host, hit);
};
const moveTarget = (
  ctx: ActiveCtx,
  target: DragTarget,
  spec: { readonly deg: number; readonly fn?: ChangeFn }
) => {
  const next = analogClockDrag.applyTarget(ctx.entry.state, spec.deg, target);
  syncStage(ctx.host, next, target);
  lockDrag(ctx.host, target);
  emitClock(next, spec.fn);
};
const toActive = (host: AnalogClockHost, entry?: Entry): ActiveCtx | null =>
  entry && entry.state.mode !== 'readonly' ? { host, entry } : null;
const getActive = (host?: AnalogClockHost): ActiveCtx | null =>
  host ? toActive(host, HOST_STATE.get(host)) : null;

function handlePointerDown(e: PointerEvt, fn?: ChangeFn): void {
  const ctx = getActive(e.currentTarget);
  if (!ctx) return;
  const off = analogClockDrag.pointerOffset(
    ctx.host.getBoundingClientRect(),
    e
  );
  const hit = analogClockDrag.hitHandle(ctx.entry.state, off);
  if (hit) {
    selectOnly(ctx, hit);
    return;
  }
  const deg = analogClockMath.pointToAngleDeg(off.dx, off.dy);
  moveTarget(ctx, ctx.entry.selected, { deg, fn });
}

function handlePointerMove(e: PointerEvt, fn?: ChangeFn): void {
  const ctx = getActive(e.currentTarget);
  if (!ctx || !ctx.entry.dragging) return;
  const off = analogClockDrag.pointerOffset(
    ctx.host.getBoundingClientRect(),
    e
  );
  const deg = analogClockMath.pointToAngleDeg(off.dx, off.dy);
  moveTarget(ctx, ctx.entry.dragging, { deg, fn });
}

function handlePointerUp(e: PointerEvt): void {
  const ctx = getActive(e.currentTarget);
  if (ctx) HOST_STATE.set(ctx.host, { ...ctx.entry, dragging: null });
}

const trySwitchKey = (e: KeyEvt, ctx: ActiveCtx): boolean => {
  const sw = analogClockDrag.resolveKeySelect(
    e.key,
    ctx.entry.selected,
    ctx.entry.state
  );
  if (!sw) return false;
  e.preventDefault();
  selectOnly(ctx, sw);
  return true;
};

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

function handleKeyDown(e: KeyEvt, s: RenderState, fn?: ChangeFn): void {
  const ctx = getActive(e.currentTarget);
  if (ctx && trySwitchKey(e, ctx)) return;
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
