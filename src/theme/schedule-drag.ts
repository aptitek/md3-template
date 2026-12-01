import { scheduleMath, type ScheduleEvent } from './schedule-math';

type DragMode = 'move' | 'resize-start' | 'resize-end';
type Bounds = { readonly startHour: number; readonly endHour: number };
type Rect = {
  readonly left: number;
  readonly right: number;
  readonly height: number;
};
type ElLike = {
  readonly getAttribute: (n: string) => string | null;
  readonly getBoundingClientRect: () => Rect;
};
type CardHost = {
  readonly style: {
    readonly setProperty: (n: string, v: string) => void;
    readonly removeProperty: (n: string) => void;
  };
  readonly setAttribute: (n: string, v: string) => void;
  readonly removeAttribute: (n: string) => void;
  readonly setPointerCapture?: (id: number) => void;
  readonly closest: (s: string) => {
    readonly querySelectorAll?: (s: string) => Iterable<ElLike>;
    readonly getBoundingClientRect?: () => Rect;
  } | null;
};
type DragPtr = {
  readonly pointerId: number;
  readonly clientX: number;
  readonly clientY: number;
  readonly target: unknown;
  readonly currentTarget: CardHost;
  readonly preventDefault: () => void;
};
type Session = {
  readonly mode: DragMode;
  readonly event: ScheduleEvent;
  readonly bounds: Bounds;
  readonly origKey: string;
  readonly origS: number;
  readonly origE: number;
  readonly ox: number;
  readonly oy: number;
  readonly colH: number;
  readonly colL: number;
  readonly dateKey: string;
  readonly sMin: number;
  readonly eMin: number;
  readonly moved: boolean;
};

const SESSIONS = new WeakMap<CardHost, Session>();
const DRAGGED = new WeakSet<CardHost>();
const SNAP = 15;

const snapDelta = (dy: number, colH: number, b: Bounds): number => {
  const span = Math.max(60, (b.endHour - b.startHour) * 60);
  return Math.round(((dy / Math.max(1, colH)) * span) / SNAP) * SNAP;
};

const clampRange = (s: Session, delta: number) => {
  const minM = s.bounds.startHour * 60;
  const maxM = s.bounds.endHour * 60;
  const dur = Math.max(SNAP, s.origE - s.origS);
  if (s.mode === 'resize-end') {
    return {
      sMin: s.origS,
      eMin: Math.max(s.origS + SNAP, Math.min(maxM, s.origE + delta)),
    };
  }
  if (s.mode === 'resize-start') {
    return {
      sMin: Math.max(minM, Math.min(s.origE - SNAP, s.origS + delta)),
      eMin: s.origE,
    };
  }
  const sMin = Math.max(minM, Math.min(maxM - dur, s.origS + delta));
  return { sMin, eMin: sMin + dur };
};

const getFn = (v: unknown, k: string): unknown =>
  typeof v === 'object' && v !== null ? Reflect.get(v, k) : null;

const readEdgeAttr = (el: unknown): string | null => {
  const fn = getFn(el, 'getAttribute');
  return typeof fn === 'function' ? String(fn.call(el, 'data-edge')) : null;
};

const closestEdge = (target: unknown): string | null => {
  const fn = getFn(target, 'closest');
  return typeof fn === 'function'
    ? readEdgeAttr(fn.call(target, '[data-edge]'))
    : null;
};

const resolveMode = (target: unknown): DragMode => {
  const edge = closestEdge(target);
  if (edge === 'start') return 'resize-start';
  if (edge === 'end') return 'resize-end';
  return 'move';
};

const hitCol = (cols: Iterable<ElLike>, x: number) =>
  Array.from(cols).find((c) => {
    const r = c.getBoundingClientRect();
    return x >= r.left && x <= r.right;
  });

const queryCols = (card: CardHost): Iterable<ElLike> | null => {
  const wrap = card.closest('.schedule_cols');
  return wrap && wrap.querySelectorAll
    ? wrap.querySelectorAll('.schedule_col')
    : null;
};

const colResult = (hit: ElLike | undefined, prev: Session) => {
  if (!hit) return { dateKey: prev.origKey, left: prev.colL };
  return {
    dateKey: hit.getAttribute('data-date') ?? prev.origKey,
    left: hit.getBoundingClientRect().left,
  };
};

const findCol = (card: CardHost, x: number, prev: Session) => {
  if (prev.mode !== 'move') return { dateKey: prev.origKey, left: prev.colL };
  const cols = queryCols(card);
  return colResult(cols ? hitCol(cols, x) : undefined, prev);
};

const applyPreview = (card: CardHost, s: Session, dx: number): void => {
  const minS = s.bounds.startHour * 60;
  const span = Math.max(60, (s.bounds.endHour - s.bounds.startHour) * 60);
  card.style.setProperty('--ev-top', `${((s.sMin - minS) / span) * 100}%`);
  card.style.setProperty(
    '--ev-height',
    `${Math.max(4, ((s.eMin - s.sMin) / span) * 100)}%`
  );
  card.style.setProperty('--ev-drag-x', `${dx}px`);
};

const resolveEnd = (k: string, sMin: number, endRaw: string) => {
  const e = scheduleMath.parseIsoParts(endRaw);
  return e && e.dateKey === k ? Math.max(sMin + SNAP, e.minutes) : sMin + 60;
};

const getColRect = (card: CardHost): Rect | null => {
  const col = card.closest('.schedule_col');
  return col && col.getBoundingClientRect ? col.getBoundingClientRect() : null;
};

const buildSession = (
  e: DragPtr,
  event: ScheduleEvent,
  bounds: Bounds
): Session | null => {
  const s = scheduleMath.parseIsoParts(event.start);
  const rect = getColRect(e.currentTarget);
  if (!s || !rect) return null;
  const origE = resolveEnd(s.dateKey, s.minutes, event.end);
  return {
    mode: resolveMode(e.target),
    event,
    bounds,
    origKey: s.dateKey,
    origS: s.minutes,
    origE,
    ox: e.clientX,
    oy: e.clientY,
    colH: rect.height,
    colL: rect.left,
    dateKey: s.dateKey,
    sMin: s.minutes,
    eMin: origE,
    moved: false,
  };
};

const capturePtr = (card: CardHost, id: number): void => {
  if (card.setPointerCapture) card.setPointerCapture(id);
};

const startDrag = (
  e: DragPtr,
  event: ScheduleEvent,
  opts: { readonly bounds: Bounds; readonly readonly?: boolean }
): void => {
  if (opts.readonly) return;
  const session = buildSession(e, event, opts.bounds);
  if (!session) return;
  e.preventDefault();
  capturePtr(e.currentTarget, e.pointerId);
  DRAGGED.delete(e.currentTarget);
  SESSIONS.set(e.currentTarget, session);
};

const hasMoved = (prev: Session, e: DragPtr): boolean =>
  prev.moved || Math.hypot(e.clientX - prev.ox, e.clientY - prev.oy) >= 4;

const moveDrag = (e: DragPtr): void => {
  const prev = SESSIONS.get(e.currentTarget);
  if (!prev || !hasMoved(prev, e)) return;
  const { sMin, eMin } = clampRange(
    prev,
    snapDelta(e.clientY - prev.oy, prev.colH, prev.bounds)
  );
  const col = findCol(e.currentTarget, e.clientX, prev);
  const next = { ...prev, dateKey: col.dateKey, sMin, eMin, moved: true };
  SESSIONS.set(e.currentTarget, next);
  e.currentTarget.setAttribute('data-dragging', 'true');
  applyPreview(e.currentTarget, next, col.left - prev.colL);
};

const emitChange = (
  s: Session,
  onChange?: (ev: ScheduleEvent) => void
): void => {
  if (!onChange) return;
  const start = `${s.dateKey}T${scheduleMath.formatTime(s.sMin)}`;
  const end = `${s.dateKey}T${scheduleMath.formatTime(s.eMin)}`;
  onChange({ ...s.event, start, end });
};

const endDrag = (
  e: DragPtr,
  onChange?: (ev: ScheduleEvent) => void
): boolean => {
  const s = SESSIONS.get(e.currentTarget);
  if (!s) return false;
  SESSIONS.delete(e.currentTarget);
  e.currentTarget.removeAttribute('data-dragging');
  e.currentTarget.style.removeProperty('--ev-drag-x');
  if (!s.moved) return false;
  DRAGGED.add(e.currentTarget);
  emitChange(s, onChange);
  return true;
};

const consumeDragged = (card: CardHost | null): boolean => {
  if (!card || !DRAGGED.has(card)) return false;
  DRAGGED.delete(card);
  return true;
};

const fireIfNotDragged = (card: CardHost | null, fn?: () => void): void => {
  if (!consumeDragged(card)) fn?.();
};

export const scheduleDrag = {
  SNAP,
  snapDelta,
  startDrag,
  moveDrag,
  endDrag,
  consumeDragged,
  fireIfNotDragged,
};
