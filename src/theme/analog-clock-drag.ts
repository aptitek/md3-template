import { analogClockMath, type ClockTime } from './analog-clock-math';

type ClockHand = Parameters<typeof analogClockMath.buildPuckSvg>[1];
type DragTarget = ClockHand | 'period-start' | 'period-end';
type RenderState = ReturnType<typeof analogClockMath.resolveClockState>;
type Offset = Record<'dx' | 'dy' | 'half', number>;
type KeyEvt = {
  readonly key: string;
  readonly shiftKey?: boolean;
  readonly preventDefault: () => void;
};
type HitCandidate = { readonly target: DragTarget; readonly dist: number };

const KEY_SIGN: Readonly<Record<string, number>> = {
  ArrowRight: 1,
  ArrowUp: 1,
  ArrowLeft: -1,
  ArrowDown: -1,
};

const SELECT_KEYS: Readonly<Record<string, DragTarget>> = {
  h: 'hour',
  H: 'hour',
  m: 'minute',
  M: 'minute',
  s: 'period-start',
  S: 'period-start',
  e: 'period-end',
  E: 'period-end',
};

const isEnd = (s: RenderState): boolean => s.hasPeriod;
const activeTime = (s: RenderState): ClockTime => (isEnd(s) ? s.end : s.start);

const availableTargets = (s: RenderState): readonly DragTarget[] =>
  s.mode === 'period'
    ? ['hour', 'minute', 'period-start', 'period-end']
    : ['hour', 'minute'];

const NEXT_PERIOD: Readonly<Record<DragTarget, DragTarget>> = {
  hour: 'minute',
  minute: 'period-start',
  'period-start': 'period-end',
  'period-end': 'hour',
};

function cycleTarget(cur: DragTarget, s: RenderState): DragTarget {
  if (s.mode === 'period') return NEXT_PERIOD[cur];
  return cur === 'hour' ? 'minute' : 'hour';
}

function handleDist(off: Offset, deg: number, radius: number): number {
  const px = 120 + (off.dx / off.half) * 120;
  const py = 120 + (off.dy / off.half) * 120;
  const pt = analogClockMath.polarPoint(deg, radius);
  return Math.hypot(px - pt.x, py - pt.y);
}

const periodHit = (
  ep: 'start' | 'end',
  off: Offset,
  degs: readonly [number, number]
): HitCandidate => {
  const pos = analogClockMath.periodHandlePos(ep, degs[0], degs[1]);
  return { target: `period-${ep}`, dist: handleDist(off, pos.deg, pos.r) - 13 };
};

function hitCandidates(s: RenderState, off: Offset): readonly HitCandidate[] {
  const a = analogClockMath.timeToAngles(activeTime(s));
  const base: readonly HitCandidate[] = [
    {
      target: 'hour',
      dist: handleDist(off, a.hourDeg, analogClockMath.R_HOUR) - 21,
    },
    {
      target: 'minute',
      dist: handleDist(off, a.minuteDeg, analogClockMath.R_MINUTE) - 16,
    },
  ];
  if (s.mode !== 'period') return base;
  const st = analogClockMath.timeToAngles(s.start);
  const degs: readonly [number, number] = [st.hourDeg, st.minuteDeg];
  return [...base, periodHit('start', off, degs), periodHit('end', off, degs)];
}

function hitHandle(s: RenderState, off: Offset): DragTarget | null {
  const hits = hitCandidates(s, off)
    .filter((c) => c.dist <= 0)
    .toSorted((a, b) => a.dist - b.dist);
  return hits[0]?.target ?? null;
}

const pickRing = (off: Offset): ClockHand =>
  Math.hypot(off.dx, off.dy) / off.half < 0.62 ? 'hour' : 'minute';

function pickTarget(
  locked: DragTarget | null,
  s: RenderState,
  off: Offset
): DragTarget {
  if (locked) return locked;
  return hitHandle(s, off) ?? pickRing(off);
}

function applyHand(
  s: RenderState,
  deg: number,
  target: DragTarget
): RenderState {
  const cur = activeTime(s);
  const next =
    target === 'hour'
      ? analogClockMath.applyHourFromAngle(deg, cur)
      : analogClockMath.applyMinuteFromAngle(deg, cur, s.minuteStep);
  return isEnd(s) ? { ...s, end: next } : { ...s, start: next };
}

function applyTarget(
  s: RenderState,
  deg: number,
  target: DragTarget
): RenderState {
  if (target === 'period-start') {
    return {
      ...s,
      start: analogClockMath.applyHourFromAngle(deg, s.start),
    };
  }
  if (target === 'period-end') {
    return {
      ...s,
      start: analogClockMath.applyMinuteFromAngle(deg, s.start, s.minuteStep),
    };
  }
  return applyHand(s, deg, target);
}

const isCycleKey = (k: string): boolean => k === 'Enter' || k === ' ';
const matchDirect = (k: string, s: RenderState): DragTarget | null => {
  const direct = SELECT_KEYS[k];
  return direct && availableTargets(s).includes(direct) ? direct : null;
};

function resolveKeySelect(
  key: string,
  cur: DragTarget,
  s: RenderState
): DragTarget | null {
  if (isCycleKey(key)) return cycleTarget(cur, s);
  return matchDirect(key, s);
}

const isMinuteTarget = (t: DragTarget): boolean =>
  t === 'minute' || t === 'period-end';

const stepAmount = (
  target: DragTarget,
  step: number,
  shift?: boolean
): number => (shift || !isMinuteTarget(target) ? 60 : step);

const stepActive = (s: RenderState, delta: number): RenderState =>
  isEnd(s)
    ? { ...s, end: analogClockMath.stepTime(s.end, delta) }
    : { ...s, start: analogClockMath.stepTime(s.start, delta) };

function stepEndpoint(
  s: RenderState,
  target: DragTarget,
  delta: number
): RenderState {
  if (target === 'period-start' || target === 'period-end') {
    return {
      ...s,
      start: analogClockMath.stepTime(s.start, delta),
    };
  }
  return stepActive(s, delta);
}

const keyDelta = (
  event: KeyEvt,
  s: RenderState,
  selected: DragTarget
): number => {
  const sign = KEY_SIGN[event.key];
  return sign ? sign * stepAmount(selected, s.minuteStep, event.shiftKey) : 0;
};

const resolveStepDelta = (
  event: KeyEvt,
  s: RenderState,
  target: DragTarget
): number => (s.mode === 'readonly' ? 0 : keyDelta(event, s, target));

const stepByKey = (
  event: KeyEvt,
  s: RenderState,
  selected?: DragTarget
): RenderState | null => {
  const target = selected ?? 'minute';
  const delta = resolveStepDelta(event, s, target);
  if (delta === 0) return null;
  event.preventDefault();
  return stepEndpoint(s, target, delta);
};

type Angles = Record<'hour' | 'minute' | 'start' | 'end', number>;

function initialAngles(s: RenderState): Angles {
  const a = analogClockMath.timeToAngles(activeTime(s));
  const st = analogClockMath.timeToAngles(s.start);
  return {
    hour: a.hourDeg,
    minute: a.minuteDeg,
    start: st.hourDeg,
    end: st.minuteDeg,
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

const pointerOffset = (
  r: Record<'left' | 'top' | 'width' | 'height', number>,
  pt: Record<'clientX' | 'clientY', number>
): Offset => ({
  dx: pt.clientX - (r.left + r.width / 2),
  dy: pt.clientY - (r.top + r.height / 2),
  half: Math.max(1, r.width / 2),
});

export const analogClockDrag = {
  isEnd,
  activeTime,
  availableTargets,
  cycleTarget,
  hitHandle,
  pickTarget,
  applyTarget,
  resolveKeySelect,
  stepByKey,
  nextAngles,
  pointerOffset,
};
