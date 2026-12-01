import { describe, expect, it } from 'vitest';
import { calendarMath } from '../../src/theme/calendar-math.ts';

describe('calendar-math domain module', () => {
  it('normalizes dates, steps days/months safely across leap years, and parses keys', () => {
    expect(
      calendarMath.normalizeDate({ year: 2026, month: 2, day: 29 })
    ).toEqual({
      year: 2026,
      month: 3,
      day: 1,
    });
    expect(calendarMath.addDays({ year: 2026, month: 12, day: 31 }, 1)).toEqual(
      {
        year: 2027,
        month: 1,
        day: 1,
      }
    );
    expect(
      calendarMath.addMonths({ year: 2026, month: 1, day: 31 }, 1)
    ).toEqual({
      year: 2026,
      month: 2,
      day: 28,
    });
    expect(
      calendarMath.addMonths({ year: 2026, month: 1, day: 15 }, -1)
    ).toEqual({
      year: 2025,
      month: 12,
      day: 15,
    });
    expect(calendarMath.formatDateKey({ year: 2026, month: 3, day: 5 })).toBe(
      '2026-03-05'
    );
    expect(calendarMath.parseDateKey('2026-03-05')).toEqual({
      year: 2026,
      month: 3,
      day: 5,
    });
    expect(calendarMath.parseDateKey('invalid')).toBe(null);
    expect(calendarMath.parseDateKey('2026-xx-01')).toBe(null);
  });

  it('computes ISO week numbers, localized en/fr labels, and week/month grids', () => {
    const dec1 = { year: 2026, month: 12, day: 1 };
    expect(calendarMath.getWeekdayIndex(dec1)).toBe(1); // Tuesday
    expect(calendarMath.getIsoWeek(dec1)).toBe(49);
    expect(calendarMath.getIsoWeek({ year: 2026, month: 12, day: 6 })).toBe(49);
    expect(calendarMath.formatWeekBadge(dec1, 'en')).toBe('W49');
    expect(calendarMath.formatWeekBadge(dec1, 'fr')).toBe('S49');
    expect(
      calendarMath.formatWeekBadge({ year: 2026, month: 1, day: 5 }, 'en')
    ).toBe('W02');
    expect(
      calendarMath.buildSheetModel(
        calendarMath.resolveState({ view: 'simple', value: dec1 })
      ).weekBadge
    ).toBeUndefined();
    expect(
      calendarMath.buildSheetModel(
        calendarMath.resolveState({ view: 'complete', value: dec1 })
      ).weekBadge
    ).toBe('W49');
    expect(calendarMath.formatMonth(12, 'en')).toBe('December');
    expect(calendarMath.formatMonth(12, 'fr')).toBe('Décembre');
    expect(calendarMath.formatWeekday(dec1, 'en')).toBe('Tuesday');
    expect(calendarMath.formatWeekday(dec1, 'fr')).toBe('Mardi');
    expect(calendarMath.getWeekdayHeaders('fr')[0]).toBe('Lun');

    const week = calendarMath.buildWeekCells(dec1, 'en');
    expect(week).toHaveLength(7);
    expect(week[0]?.date).toEqual({ year: 2026, month: 11, day: 30 });
    expect(week[1]?.isSelected).toBe(true);

    const monthDec = calendarMath.buildMonthCells(dec1, 'en');
    expect(monthDec).toHaveLength(42);
    expect(calendarMath.getSelectedGridPos(monthDec)).toEqual({
      col: 1,
      row: 0,
    });
    expect(
      calendarMath.shouldTearSheet('week', dec1, {
        year: 2026,
        month: 12,
        day: 4,
      })
    ).toBe(false);
    expect(
      calendarMath.shouldTearSheet('week', dec1, {
        year: 2026,
        month: 12,
        day: 8,
      })
    ).toBe(true);
    expect(
      calendarMath.shouldTearSheet('month', dec1, {
        year: 2026,
        month: 12,
        day: 20,
      })
    ).toBe(false);
    expect(
      calendarMath.shouldTearSheet('month', dec1, {
        year: 2027,
        month: 1,
        day: 1,
      })
    ).toBe(true);
    const monthAug = calendarMath.buildMonthCells(
      { year: 2026, month: 8, day: 1 },
      'en'
    );
    expect(monthAug).toHaveLength(42);
  });

  it('steps dates by active view mode and resolves defaults', () => {
    const d = { year: 2026, month: 12, day: 1 };
    expect(calendarMath.stepByView(d, 'simple', 1)).toEqual({
      year: 2026,
      month: 12,
      day: 2,
    });
    expect(calendarMath.stepByView(d, 'week', 1)).toEqual({
      year: 2026,
      month: 12,
      day: 8,
    });
    expect(calendarMath.stepByView(d, 'month', -1)).toEqual({
      year: 2026,
      month: 11,
      day: 1,
    });

    const def = calendarMath.resolveState({});
    expect(def.view).toBe('simple');
    expect(def.mode).toBe('edit');
    expect(def.locale).toBe('en');
    expect(def.isReadonly).toBe(false);

    const ro = calendarMath.resolveState({ mode: 'readonly', locale: 'fr-FR' });
    expect(ro.isReadonly).toBe(true);
    expect(ro.locale).toBe('fr');
    expect(calendarMath.resolveState({ locale: 'en-fr' }).locale).toBe('en');
    expect(calendarMath.parseDateKey('x2026-12-01')).toBe(null);
    expect(calendarMath.parseDateKey('2026-12-01x')).toBe(null);
    expect(calendarMath.getNavMeta(1)).toEqual({
      icon: 'chevron_right',
      key: 'calendarNext',
      testId: 'calendar-next',
    });
    expect(calendarMath.getNavMeta(-1)).toEqual({
      icon: 'chevron_left',
      key: 'calendarPrev',
      testId: 'calendar-prev',
    });
    expect(
      calendarMath.shouldTearSheet(
        'month',
        { year: 2026, month: 12, day: 1 },
        { year: 2025, month: 12, day: 1 }
      )
    ).toBe(true);
    expect(
      calendarMath.shouldTearSheet(
        'month',
        { year: 2026, month: 12, day: 1 },
        { year: 2026, month: 11, day: 1 }
      )
    ).toBe(true);
    expect(
      calendarMath.shouldTearSheet(
        'simple',
        { year: 2026, month: 12, day: 1 },
        { year: 2025, month: 12, day: 1 }
      )
    ).toBe(true);
    expect(
      calendarMath.shouldTearSheet(
        'simple',
        { year: 2026, month: 12, day: 1 },
        { year: 2026, month: 11, day: 1 }
      )
    ).toBe(true);
    const decCells = calendarMath.buildMonthCells(
      { year: 2026, month: 12, day: 1 },
      'en'
    );
    expect(decCells[0]?.isCurrentMonth).toBe(false);
    expect(decCells[1]?.isCurrentMonth).toBe(true);
    expect(decCells.at(-1)?.isCurrentMonth).toBe(false);
  });
});
