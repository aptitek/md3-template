import { calendarMath, type CalendarProps } from './calendar-math';

type CalendarDate = NonNullable<CalendarProps['value']>;
type CalendarResolved = ReturnType<typeof calendarMath.resolveState>;

type CalNode = {
  readonly getAttribute?: (name: string) => string | null;
  readonly setAttribute: (name: string, value: string) => void;
  readonly replaceChildren: (...nodes: readonly string[]) => void;
  readonly querySelector?: (sel: string) => CalNode | null;
  readonly style?: { readonly setProperty: (k: string, v: string) => void };
};

type CalHost = {
  readonly setAttribute: (name: string, value: string) => void;
  readonly querySelector?: (sel: string) => CalNode | null;
  readonly querySelectorAll?: (sel: string) => Iterable<CalNode>;
};

type CalKeyEvent = {
  readonly key: string;
  readonly currentTarget?: EventTarget | null;
  readonly preventDefault: () => void;
};

const HOST_STATE = new WeakMap<CalHost, CalendarResolved>();
const PROP_KEY = new WeakMap<CalHost, string>();
const DAY_KEYS: Readonly<Record<string, number>> = {
  ArrowRight: 1,
  ArrowLeft: -1,
  ArrowDown: 7,
  ArrowUp: -7,
};
const MONTH_KEYS: Readonly<Record<string, number>> = {
  PageDown: 1,
  PageUp: -1,
};

const q = (root: CalHost, sel: string): CalNode | null =>
  root.querySelector ? root.querySelector(sel) : null;

const setText = (root: CalHost, sel: string, text: string): void => {
  q(root, sel)?.replaceChildren(text);
};

const isObj = (v: unknown): boolean => Boolean(v && typeof v === 'object');

function findHost(target: EventTarget | null | undefined): CalHost | null {
  if (!isObj(target)) return null;
  const closest = Reflect.get(Object(target), 'closest');
  return typeof closest === 'function'
    ? closest.call(target, '.calendar')
    : null;
}

const getTearAttr = (ghost: CalNode): string =>
  ghost.getAttribute ? (ghost.getAttribute('data-tear') ?? '') : '';

function nextTearToken(ghost: CalNode, dir: 1 | -1): string {
  const p = dir === 1 ? 'next' : 'prev';
  return getTearAttr(ghost) === `${p}-a` ? `${p}-b` : `${p}-a`;
}

function triggerTearGhost(
  host: CalHost,
  prev: CalendarResolved,
  dir: 1 | -1
): void {
  const ghost = q(host, '.calendar_tear_ghost');
  if (!ghost) return;
  ghost.replaceChildren(String(prev.date.day));
  ghost.setAttribute('data-tear', nextTearToken(ghost, dir));
}

function syncSelectorPill(
  host: CalHost,
  pos: { readonly col: number; readonly row: number }
): void {
  const style = q(host, '.calendar_grid')?.style;
  if (!style) return;
  style.setProperty('--cal-sel-col', String(pos.col));
  style.setProperty('--cal-sel-row', String(pos.row));
}

function patchGridCells(host: CalHost, next: CalendarResolved): void {
  const cells = calendarMath.buildGridCells(next);
  syncSelectorPill(host, calendarMath.getSelectedGridPos(cells));
  const nodes = host.querySelectorAll
    ? Array.from(host.querySelectorAll('[data-cal-cell]'))
    : [];
  nodes.forEach((node, idx) => {
    const cell = cells[idx];
    if (!cell) return;
    node.setAttribute('data-date', cell.key);
    node.setAttribute('data-selected', String(cell.isSelected));
    node.setAttribute('data-outside', String(!cell.isCurrentMonth));
    node.setAttribute('aria-selected', String(cell.isSelected));
    node.replaceChildren(String(cell.day));
  });
}

function patchHeaderAndSheet(host: CalHost, next: CalendarResolved): void {
  setText(
    host,
    '.calendar_month',
    calendarMath.formatMonth(next.date.month, next.locale)
  );
  setText(host, '.calendar_year', String(next.date.year));
  setText(host, '.calendar_day_num', String(next.date.day));
  setText(
    host,
    '.calendar_weekday',
    calendarMath.formatWeekday(next.date, next.locale)
  );
  setText(
    host,
    '.calendar_week_badge',
    calendarMath.formatWeekBadge(next.date, next.locale)
  );
}

const isGridView = (view: CalendarResolved['view']): boolean =>
  view === 'week' || view === 'month';

const resolveDir = (prev: CalendarDate, next: CalendarDate): 1 | -1 =>
  calendarMath.formatDateKey(next) >= calendarMath.formatDateKey(prev) ? 1 : -1;

function maybeTear(
  host: CalHost,
  prev: CalendarResolved,
  next: CalendarResolved
): void {
  if (!calendarMath.shouldTearSheet(next.view, prev.date, next.date)) return;
  triggerTearGhost(host, prev, resolveDir(prev.date, next.date));
}

function syncDom(
  host: CalHost | null,
  prev: CalendarResolved,
  next: CalendarResolved
): void {
  if (!host) return;
  maybeTear(host, prev, next);
  HOST_STATE.set(host, next);
  host.setAttribute('data-date', calendarMath.formatDateKey(next.date));
  patchHeaderAndSheet(host, next);
  if (isGridView(next.view)) patchGridCells(host, next);
}

const buildPropKey = (s: CalendarResolved): string =>
  `${calendarMath.formatDateKey(s.date)}:${s.view}:${s.mode}:${s.locale}`;

const isUnchangedHost = (host: CalHost, key: string): boolean =>
  PROP_KEY.get(host) === key && HOST_STATE.has(host);

const syncGridOnBind = (host: CalHost, state: CalendarResolved): void => {
  if (!isGridView(state.view)) return;
  syncSelectorPill(
    host,
    calendarMath.getSelectedGridPos(calendarMath.buildGridCells(state))
  );
};

function bindHost(host: CalHost | null, state: CalendarResolved): void {
  if (!host || isUnchangedHost(host, buildPropKey(state))) return;
  PROP_KEY.set(host, buildPropKey(state));
  HOST_STATE.set(host, state);
  syncGridOnBind(host, state);
}

function resolveLive(
  target: EventTarget | null | undefined,
  fallback: CalendarResolved
) {
  const host = findHost(target);
  const live = host ? HOST_STATE.get(host) : undefined;
  return { host, state: live ?? fallback };
}

function applyDate(
  live: { readonly host: CalHost | null; readonly state: CalendarResolved },
  nextDate: CalendarDate,
  onChange?: CalendarProps['onChange']
): void {
  syncDom(live.host, live.state, { ...live.state, date: nextDate });
  onChange?.(nextDate);
}

function stepFromTarget(
  target: EventTarget | null | undefined,
  ctx: {
    readonly state: CalendarResolved;
    readonly dir: 1 | -1;
    readonly onChange?: CalendarProps['onChange'];
  }
): void {
  const live = resolveLive(target, ctx.state);
  if (live.state.isReadonly) return;
  const nextDate = calendarMath.stepByView(
    live.state.date,
    live.state.view,
    ctx.dir
  );
  applyDate(live, nextDate, ctx.onChange);
}

const queryChildCell = (target: unknown): CalNode | null => {
  const qs = Reflect.get(Object(target), 'querySelector');
  return typeof qs === 'function' ? qs.call(target, '[data-cal-cell]') : null;
};
const readAttrDate = (node: CalNode | null): string | null =>
  node?.getAttribute ? node.getAttribute('data-date') : null;

function readLiveCellKey(
  target: EventTarget | null | undefined,
  fallback: string
): string {
  if (!isObj(target)) return fallback;
  return readAttrDate(queryChildCell(target)) ?? fallback;
}

function selectDateKey(
  target: EventTarget | null | undefined,
  ctx: {
    readonly state: CalendarResolved;
    readonly key: string;
    readonly onChange?: CalendarProps['onChange'];
  }
): void {
  const live = resolveLive(target, ctx.state);
  const parsed = calendarMath.parseDateKey(readLiveCellKey(target, ctx.key));
  if (live.state.isReadonly || !parsed) return;
  applyDate(live, parsed, ctx.onChange);
}

function resolveKeyNext(key: string, date: CalendarDate): CalendarDate | null {
  const dayDelta = DAY_KEYS[key];
  if (dayDelta) return calendarMath.addDays(date, dayDelta);
  const monthDelta = MONTH_KEYS[key];
  if (monthDelta) return calendarMath.addMonths(date, monthDelta);
  return null;
}

function handleKeyDown(
  event: CalKeyEvent,
  fallback: CalendarResolved,
  onChange?: CalendarProps['onChange']
): void {
  const live = resolveLive(event.currentTarget, fallback);
  if (live.state.isReadonly) return;
  const nextDate = resolveKeyNext(event.key, live.state.date);
  if (!nextDate) return;
  event.preventDefault();
  applyDate(live, nextDate, onChange);
}

function makeStep(
  state: CalendarResolved,
  dir: 1 | -1,
  onChange?: CalendarProps['onChange']
) {
  return (e?: { readonly currentTarget?: EventTarget | null }) =>
    stepFromTarget(e?.currentTarget, { state, dir, onChange });
}

function makeSelectCell(
  state: CalendarResolved,
  key: string,
  onChange?: CalendarProps['onChange']
) {
  return (e?: { readonly currentTarget?: EventTarget | null }) =>
    selectDateKey(e?.currentTarget, { state, key, onChange });
}

export { calendarMath };
export const calendarDom = {
  bindHost,
  stepFromTarget,
  selectDateKey,
  handleKeyDown,
  makeStep,
  makeSelectCell,
};
