type CalendarDate = {
  readonly year: number;
  readonly month: number;
  readonly day: number;
};

export type CalendarProps = {
  readonly id?: string;
  readonly view?: 'simple' | 'complete' | 'week' | 'month';
  readonly mode?: 'edit' | 'readonly';
  readonly value?: CalendarDate;
  readonly locale?: string;
  readonly ariaLabel?: string;
  readonly className?: string;
  readonly dataTestId?: string;
  readonly onChange?: (date: CalendarDate) => void;
};

type CalendarView = NonNullable<CalendarProps['view']>;
type CalendarMode = NonNullable<CalendarProps['mode']>;

type CalendarResolved = {
  readonly view: CalendarView;
  readonly mode: CalendarMode;
  readonly date: CalendarDate;
  readonly locale: 'en' | 'fr';
  readonly isReadonly: boolean;
};

type CalendarCell = {
  readonly date: CalendarDate;
  readonly key: string;
  readonly day: number;
  readonly weekdayShort: string;
  readonly isSelected: boolean;
  readonly isCurrentMonth: boolean;
};

const DEFAULT_DATE: CalendarDate = { year: 2026, month: 12, day: 1 };

const MONTHS: Readonly<Record<'en' | 'fr', readonly string[]>> = {
  en: 'January February March April May June July August September October November December'.split(
    ' '
  ),
  fr: 'Janvier Février Mars Avril Mai Juin Juillet Août Septembre Octobre Novembre Décembre'.split(
    ' '
  ),
};

const WEEKDAYS_LONG: Readonly<Record<'en' | 'fr', readonly string[]>> = {
  en: 'Monday Tuesday Wednesday Thursday Friday Saturday Sunday'.split(' '),
  fr: 'Lundi Mardi Mercredi Jeudi Vendredi Samedi Dimanche'.split(' '),
};

const WEEKDAYS_SHORT: Readonly<Record<'en' | 'fr', readonly string[]>> = {
  en: 'Mon Tue Wed Thu Fri Sat Sun'.split(' '),
  fr: 'Lun Mar Mer Jeu Ven Sam Dim'.split(' '),
};

const toUtcDate = (d: CalendarDate): Date =>
  new Date(Date.UTC(d.year, d.month - 1, d.day));

const fromUtcDate = (dt: Date): CalendarDate => ({
  year: dt.getUTCFullYear(),
  month: dt.getUTCMonth() + 1,
  day: dt.getUTCDate(),
});

const normalizeDate = (d: CalendarDate): CalendarDate =>
  fromUtcDate(toUtcDate(d));
const daysInMonth = (year: number, month: number): number =>
  new Date(Date.UTC(year, month, 0)).getUTCDate();
const getWeekdayIndex = (d: CalendarDate): number =>
  (toUtcDate(d).getUTCDay() + 6) % 7;
const isSameDate = (a: CalendarDate, b: CalendarDate): boolean =>
  a.year === b.year && a.month === b.month && a.day === b.day;

function addDays(d: CalendarDate, delta: number): CalendarDate {
  const dt = toUtcDate(d);
  return fromUtcDate(
    new Date(
      Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate() + delta)
    )
  );
}

function addMonths(d: CalendarDate, delta: number): CalendarDate {
  const totalMonths = d.year * 12 + (d.month - 1) + delta;
  const year = Math.floor(totalMonths / 12);
  const month = (((totalMonths % 12) + 12) % 12) + 1;
  const day = Math.min(d.day, daysInMonth(year, month));
  return { year, month, day };
}

function getIsoWeek(d: CalendarDate): number {
  const dt = toUtcDate(d);
  const dayNum = (dt.getUTCDay() + 6) % 7;
  const thursday = new Date(
    Date.UTC(
      dt.getUTCFullYear(),
      dt.getUTCMonth(),
      dt.getUTCDate() - dayNum + 3
    )
  );
  const jan4 = new Date(Date.UTC(thursday.getUTCFullYear(), 0, 4));
  const diffDays = Math.round((thursday.getTime() - jan4.getTime()) / 86400000);
  return 1 + Math.floor((diffDays + ((jan4.getUTCDay() + 6) % 7)) / 7);
}

function formatDateKey(d: CalendarDate): string {
  return `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
}

const NAV_META = {
  prev: {
    key: 'calendarPrev' as const,
    testId: 'calendar-prev',
    icon: 'chevron_left',
  },
  next: {
    key: 'calendarNext' as const,
    testId: 'calendar-next',
    icon: 'chevron_right',
  },
};

function parseDateKey(raw: string): CalendarDate | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (!m) return null;
  return normalizeDate({
    year: Number(m[1]),
    month: Number(m[2]),
    day: Number(m[3]),
  });
}

const resolveLang = (locale?: string): 'en' | 'fr' =>
  locale?.toLowerCase().startsWith('fr') ? 'fr' : 'en';
const formatMonth = (month: number, locale: 'en' | 'fr'): string =>
  String(MONTHS[locale][(((month - 1) % 12) + 12) % 12]);
const formatWeekday = (d: CalendarDate, locale: 'en' | 'fr'): string =>
  String(WEEKDAYS_LONG[locale][getWeekdayIndex(d)]);
const getWeekdayHeaders = (locale: 'en' | 'fr'): readonly string[] =>
  WEEKDAYS_SHORT[locale];
const formatWeekBadge = (d: CalendarDate, locale: 'en' | 'fr'): string =>
  `${locale === 'fr' ? 'S' : 'W'}${String(getIsoWeek(d)).padStart(2, '0')}`;

function makeCell(
  date: CalendarDate,
  selected: CalendarDate,
  locale: 'en' | 'fr'
): CalendarCell {
  return {
    date,
    key: formatDateKey(date),
    day: date.day,
    weekdayShort: String(WEEKDAYS_SHORT[locale][getWeekdayIndex(date)]),
    isSelected: isSameDate(date, selected),
    isCurrentMonth:
      date.month === selected.month && date.year === selected.year,
  };
}

function buildWeekCells(
  selected: CalendarDate,
  locale: 'en' | 'fr'
): readonly CalendarCell[] {
  const monday = addDays(selected, -getWeekdayIndex(selected));
  return Array.from({ length: 7 }, (_, i) =>
    makeCell(addDays(monday, i), selected, locale)
  );
}

function buildMonthCells(
  selected: CalendarDate,
  locale: 'en' | 'fr'
): readonly CalendarCell[] {
  const first: CalendarDate = {
    year: selected.year,
    month: selected.month,
    day: 1,
  };
  const lead = getWeekdayIndex(first);
  return Array.from({ length: 42 }, (_, i) =>
    makeCell(addDays(first, i - lead), selected, locale)
  );
}

const weekStartKey = (d: CalendarDate): string =>
  formatDateKey(addDays(d, -getWeekdayIndex(d)));

const isSameMonth = (a: CalendarDate, b: CalendarDate): boolean =>
  a.year === b.year && a.month === b.month;

function shouldTearSheet(
  view: CalendarView,
  prev: CalendarDate,
  next: CalendarDate
): boolean {
  if (view === 'month') return !isSameMonth(prev, next);
  if (view === 'week') return weekStartKey(prev) !== weekStartKey(next);
  return !isSameDate(prev, next);
}

function getSelectedGridPos(cells: readonly CalendarCell[]): {
  readonly col: number;
  readonly row: number;
} {
  const idx = Math.max(
    0,
    cells.findIndex((c) => c.isSelected)
  );
  return { col: idx % 7, row: Math.floor(idx / 7) };
}

function stepByView(
  date: CalendarDate,
  view: CalendarView,
  dir: 1 | -1
): CalendarDate {
  if (view === 'month') return addMonths(date, dir);
  if (view === 'week') return addDays(date, dir * 7);
  return addDays(date, dir);
}

function resolveMode(mode?: CalendarMode) {
  const m = mode ?? 'edit';
  return { mode: m, isReadonly: m === 'readonly' };
}

function resolveState(props: CalendarProps): CalendarResolved {
  return {
    ...resolveMode(props.mode),
    view: props.view ?? 'simple',
    date: normalizeDate(props.value ?? DEFAULT_DATE),
    locale: resolveLang(props.locale),
  };
}

function getNavMeta(dir: 1 | -1) {
  return dir === -1 ? NAV_META.prev : NAV_META.next;
}

function buildGridCells(s: CalendarResolved): readonly CalendarCell[] {
  return s.view === 'month'
    ? buildMonthCells(s.date, s.locale)
    : buildWeekCells(s.date, s.locale);
}

function buildSheetModel(s: CalendarResolved) {
  return {
    day: s.date.day,
    weekday: formatWeekday(s.date, s.locale),
    weekBadge:
      s.view === 'complete' ? formatWeekBadge(s.date, s.locale) : undefined,
  };
}

export const calendarMath = {
  normalizeDate,
  addDays,
  addMonths,
  getWeekdayIndex,
  getIsoWeek,
  isSameDate,
  formatDateKey,
  parseDateKey,
  formatMonth,
  formatWeekday,
  getWeekdayHeaders,
  formatWeekBadge,
  buildWeekCells,
  buildMonthCells,
  buildGridCells,
  buildSheetModel,
  shouldTearSheet,
  getSelectedGridPos,
  stepByView,
  getNavMeta,
  resolveState,
};
