import { calendarMath } from './calendar-math';
import { domUtils } from './dom-utils';

type ScheduleView = 'day' | 'week' | 'month' | 'agenda';
type ScheduleEventTone =
  'primary' | 'secondary' | 'tertiary' | 'info' | 'warning' | 'error';

export type ScheduleEvent = {
  readonly id: string;
  readonly title: string;
  readonly start: string;
  readonly end: string;
  readonly tone?: ScheduleEventTone;
  readonly badge?: string;
  readonly subtitle?: string;
};

type CalDate = ReturnType<typeof calendarMath.normalizeDate>;

export type ScheduleCalendarProps = {
  readonly id?: string;
  readonly events?: readonly ScheduleEvent[];
  readonly initialDate?: CalDate;
  readonly initialView?: ScheduleView;
  readonly startHour?: number;
  readonly endHour?: number;
  readonly readonly?: boolean;
  readonly locale?: string;
  readonly ariaLabel?: string;
  readonly className?: string;
  readonly dataTestId?: string;
  readonly onEventClick?: (event: ScheduleEvent) => void;
  readonly onEventChange?: (event: ScheduleEvent) => void;
  readonly onSlotClick?: (isoDateTime: string) => void;
};

type ParsedIso = {
  readonly dateKey: string;
  readonly date: CalDate;
  readonly minutes: number;
};
type PositionedEvent = Pick<
  RawSlot,
  'event' | 'tone' | 'timeRange' | 'duration'
> &
  Record<'topPct' | 'heightPct' | 'col' | 'cols', number>;

const DEFAULT_DATE: CalDate = { year: 2026, month: 12, day: 1 };
const VIEW_ORDER: readonly ScheduleView[] = ['day', 'week', 'month', 'agenda'];
const VIEW_LABELS: Readonly<
  Record<'en' | 'fr', Readonly<Record<ScheduleView, string>>>
> = {
  en: { day: 'Day', week: 'Week', month: 'Month', agenda: 'Agenda' },
  fr: { day: 'Jour', week: 'Semaine', month: 'Mois', agenda: 'Agenda' },
};

const resolveLang = (locale?: string): 'en' | 'fr' =>
  locale?.toLowerCase().startsWith('fr') ? 'fr' : 'en';

const pad2 = domUtils.pad2;
const formatTime = (mins: number): string =>
  `${pad2(Math.floor(mins / 60))}:${pad2(mins % 60)}`;

function formatDuration(startMin: number, endMin: number): string {
  const diff = Math.max(0, Math.round(endMin - startMin));
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return h === 0 ? `${m}m` : m === 0 ? `${h}h` : `${h}h ${m}m`;
}

const parseClockMins = (timePart?: string): number => {
  if (!timePart) return 0;
  const [hStr, mStr] = timePart.split(':');
  const mins = Number(hStr) * 60 + Number(mStr);
  return Number.isFinite(mins) ? mins : 0;
};

function parseIsoParts(raw: string): ParsedIso | null {
  const [datePart, timePart] = raw.split('T');
  const date = calendarMath.parseDateKey(String(datePart));
  if (!date) return null;
  return {
    dateKey: calendarMath.formatDateKey(date),
    date,
    minutes: parseClockMins(timePart),
  };
}

const buildHours = (startHour: number, endHour: number): readonly number[] => {
  const s = Math.max(0, Math.min(22, Math.floor(startHour)));
  const e = Math.max(s + 1, Math.min(24, Math.ceil(endHour)));
  return Array.from({ length: e - s }, (_, i) => s + i);
};

type RawSlot = {
  readonly dateKey: string;
  readonly date: CalDate;
  readonly event: ScheduleEvent;
  readonly startMin: number;
  readonly endMin: number;
  readonly tone: ScheduleEventTone;
  readonly timeRange: string;
  readonly duration: string;
};

const resolveEndMin = (s: ParsedIso, e: ParsedIso | null): number =>
  e && e.dateKey === s.dateKey
    ? Math.max(s.minutes + 15, e.minutes)
    : s.minutes + 60;

const toSlot = (ev: ScheduleEvent): readonly RawSlot[] => {
  const s = parseIsoParts(ev.start);
  if (!s) return [];
  const endMin = resolveEndMin(s, parseIsoParts(ev.end));
  return [
    {
      dateKey: s.dateKey,
      date: s.date,
      event: ev,
      startMin: s.minutes,
      endMin,
      tone: ev.tone ?? 'primary',
      timeRange: `${formatTime(s.minutes)} – ${formatTime(endMin)}`,
      duration: formatDuration(s.minutes, endMin),
    },
  ];
};

const assignLane = (ends: readonly number[], startMin: number): number => {
  const free = ends.findIndex((end) => end <= startMin);
  return free === -1 ? ends.length : free;
};

const placeInLanes = (slots: readonly RawSlot[]) =>
  slots.reduce<{
    readonly ends: readonly number[];
    readonly items: readonly (RawSlot & { readonly col: number })[];
  }>(
    (acc, slot) => {
      const col = assignLane(acc.ends, slot.startMin);
      const nextEnds =
        col < acc.ends.length
          ? acc.ends.with(col, slot.endMin)
          : [...acc.ends, slot.endMin];
      return { ends: nextEnds, items: [...acc.items, { ...slot, col }] };
    },
    { ends: [], items: [] }
  );

function layoutDayEvents(
  events: readonly ScheduleEvent[],
  dateKey: string,
  bounds: { readonly startHour: number; readonly endHour: number }
): readonly PositionedEvent[] {
  const sorted = events
    .flatMap(toSlot)
    .filter((s) => s.dateKey === dateKey)
    .toSorted((a, b) => a.startMin - b.startMin);
  const { ends, items } = placeInLanes(sorted);
  const cols = Math.max(1, ends.length);
  const minStart = bounds.startHour * 60;
  const span = Math.max(60, (bounds.endHour - bounds.startHour) * 60);
  return items.map((it) => ({
    ...it,
    cols,
    topPct: domUtils.clamp(((it.startMin - minStart) / span) * 100, 0, 100),
    heightPct: domUtils.clamp(((it.endMin - it.startMin) / span) * 100, 4, 100),
  }));
}

function stepScheduleDate(
  date: CalDate,
  view: ScheduleView,
  dir: 1 | -1
): CalDate {
  if (view === 'month') return calendarMath.addMonths(date, dir);
  if (view === 'day') return calendarMath.addDays(date, dir);
  return calendarMath.addDays(date, dir * 7);
}

function buildDayList(date: CalDate, view: ScheduleView, locale: 'en' | 'fr') {
  if (view === 'month') return calendarMath.buildMonthCells(date, locale);
  const week = calendarMath.buildWeekCells(date, locale);
  return view === 'day' ? week.filter((c) => c.isSelected) : week;
}

type AgendaBucket = Pick<RawSlot, 'dateKey' | 'date'> & {
  readonly items: readonly RawSlot[];
};

const addBucket = (acc: readonly AgendaBucket[], row: RawSlot) => {
  const prev = acc.at(-1);
  if (prev && prev.dateKey === row.dateKey) {
    return acc.with(-1, { ...prev, items: [...prev.items, row] });
  }
  return [...acc, { dateKey: row.dateKey, date: row.date, items: [row] }];
};

const groupAgenda = (events: readonly ScheduleEvent[], locale: 'en' | 'fr') =>
  events
    .flatMap(toSlot)
    .toSorted((a, b) => a.event.start.localeCompare(b.event.start))
    .reduce<readonly AgendaBucket[]>(addBucket, [])
    .map(({ dateKey, date, items }) => ({
      dateKey,
      heading: `${calendarMath.formatWeekday(date, locale)} ${date.day} ${calendarMath.formatMonth(date.month, locale)}`,
      items,
    }));

const formatHeading = (
  date: CalDate,
  view: ScheduleView,
  locale: 'en' | 'fr'
): string => {
  const base = `${calendarMath.formatMonth(date.month, locale)} ${date.year}`;
  if (view === 'day')
    return `${calendarMath.formatWeekday(date, locale)} ${date.day} ${base}`;
  if (view === 'week')
    return `${base} · ${calendarMath.formatWeekBadge(date, locale)}`;
  return base;
};

const buildSlotIso = (dateKey: string, hour: number): string =>
  `${dateKey}T${pad2(hour)}:00`;

const applyEventVars = (el: HTMLElement | null, it: PositionedEvent): void => {
  if (!el) return;
  el.style.setProperty('--ev-top', `${it.topPct}%`);
  el.style.setProperty('--ev-height', `${it.heightPct}%`);
  el.style.setProperty('--ev-col', String(it.col));
  el.style.setProperty('--ev-cols', String(it.cols));
};

const resolveDates = (p: ScheduleCalendarProps) => ({
  initDate: p.initialDate ?? DEFAULT_DATE,
  initView: p.initialView ?? 'week',
  lang: resolveLang(p.locale),
});

const resolveHours = (p: ScheduleCalendarProps) =>
  buildHours(p.startHour ?? 8, p.endHour ?? 19);

const resolveConfig = (p: ScheduleCalendarProps) => ({
  ...resolveDates(p),
  hours: resolveHours(p),
  events: p.events ?? [],
});

const onKeyActivate =
  (fn: () => void) =>
  (e: { readonly key: string; readonly preventDefault: () => void }): void => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    fn();
  };

const isSlotBusy = (
  evs: readonly PositionedEvent[],
  hour: number,
  b: { readonly startHour: number; readonly endHour: number }
): boolean => {
  const span = b.endHour - b.startHour;
  const top = ((hour - b.startHour) / span) * 100;
  const bot = ((hour + 1 - b.startHour) / span) * 100;
  return evs.some((it) => it.topPct < bot && it.topPct + it.heightPct > top);
};

export const scheduleMath = {
  DEFAULT_DATE,
  VIEW_ORDER,
  isSlotBusy,
  resolveLang,
  resolveConfig,
  applyEventVars,
  onKeyActivate,
  viewLabel: (view: ScheduleView, locale: 'en' | 'fr'): string =>
    VIEW_LABELS[locale][view],
  parseIsoParts,
  formatTime,
  formatDuration,
  buildHours,
  layoutDayEvents,
  stepScheduleDate,
  buildDayList,
  groupAgenda,
  formatHeading,
  buildSlotIso,
};
