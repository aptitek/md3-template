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

const KEY_SIGN: Readonly<Record<string, number>> = {
  ArrowRight: 1,
  ArrowUp: 1,
  ArrowLeft: -1,
  ArrowDown: -1,
};

const isEnd = (s: RenderState): boolean =>
  s.mode === 'period' && s.activeEndpoint === 'end';
const activeTime = (s: RenderState): ClockTime => (isEnd(s) ? s.end : s.start);

function markerDist(off: Offset, time: ClockTime): number {
  const px = 120 + (off.dx / off.half) * 120;
  const py = 120 + (off.dy / off.half) * 120;
  const deg = analogClockMath.timeToAngles(time).hourDeg;
  const pt = analogClockMath.polarPoint(deg, analogClockMath.WAVE_R);
  return Math.hypot(px - pt.x, py - pt.y);
}

function closestMarker(dS: number, dE: number): DragTarget | null {
  const best = Math.min(dS, dE);
  if (best > 18) return null;
  return dE <= dS ? 'period-end' : 'period-start';
}

const hitPeriod = (s: RenderState, off: Offset): DragTarget | null =>
  s.mode === 'period'
    ? closestMarker(markerDist(off, s.start), markerDist(off, s.end))
    : null;

const pickRing = (off: Offset): ClockHand =>
  Math.hypot(off.dx, off.dy) / off.half < 0.62 ? 'hour' : 'minute';

function pickTarget(
  locked: DragTarget | null,
  s: RenderState,
  off: Offset
): DragTarget {
  if (locked) return locked;
  return hitPeriod(s, off) ?? pickRing(off);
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
      activeEndpoint: 'start',
      start: analogClockMath.applyHourFromAngle(deg, s.start),
    };
  }
  if (target === 'period-end') {
    return {
      ...s,
      activeEndpoint: 'end',
      end: analogClockMath.applyHourFromAngle(deg, s.end),
    };
  }
  return applyHand(s, deg, target);
}

const keyDelta = (event: KeyEvt, step: number): number =>
  (KEY_SIGN[event.key] ?? 0) * (event.shiftKey ? 60 : step);

const withActiveTime = (s: RenderState, next: ClockTime): RenderState =>
  isEnd(s) ? { ...s, end: next } : { ...s, start: next };

function stepByKey(event: KeyEvt, s: RenderState): RenderState | null {
  const delta = keyDelta(event, s.minuteStep);
  if (s.mode === 'readonly' || delta === 0) return null;
  event.preventDefault();
  return withActiveTime(s, analogClockMath.stepTime(activeTime(s), delta));
}

export const analogClockDrag = {
  isEnd,
  activeTime,
  pickTarget,
  applyTarget,
  stepByKey,
};
