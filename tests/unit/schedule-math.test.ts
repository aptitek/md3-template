import { describe, expect, it } from 'vitest';
import {
  scheduleMath,
  type ScheduleEvent,
} from '../../src/theme/schedule-math.ts';

const EVENTS: readonly ScheduleEvent[] = [
  {
    id: 'a',
    title: 'Morning Lecture',
    start: '2026-12-01T09:00',
    end: '2026-12-01T11:00',
    tone: 'primary',
  },
  {
    id: 'b',
    title: 'Overlapping Lab',
    start: '2026-12-01T10:00',
    end: '2026-12-01T12:00',
    tone: 'info',
  },
  {
    id: 'c',
    title: 'Afternoon Review',
    start: '2026-12-01T12:00',
    end: '2026-12-01T12:45',
    tone: 'warning',
  },
  {
    id: 'd',
    title: 'Next Day Session',
    start: '2026-12-02T14:00',
    end: 'invalid',
  },
  {
    id: 'bad',
    title: 'Invalid Start',
    start: 'not-a-date',
    end: '2026-12-01T10:00',
  },
];

describe('schedule-math pure layout and navigation', () => {
  it('parses ISO datetimes, formats time/duration, and computes non-overlapping lanes', () => {
    expect(scheduleMath.parseIsoParts('2026-12-01T09:30')?.minutes).toBe(570);
    expect(scheduleMath.parseIsoParts('2026-12-01')?.minutes).toBe(0);
    expect(scheduleMath.parseIsoParts('nope')).toBe(null);
    expect(scheduleMath.formatTime(570)).toBe('09:30');
    expect(scheduleMath.formatDuration(540, 600)).toBe('1h');
    expect(scheduleMath.formatDuration(540, 585)).toBe('45m');
    expect(scheduleMath.formatDuration(540, 630)).toBe('1h 30m');
    expect(scheduleMath.buildHours(8, 11)).toEqual([8, 9, 10]);

    const laid = scheduleMath.layoutDayEvents(EVENTS, '2026-12-01', {
      startHour: 8,
      endHour: 18,
    });
    expect(laid).toHaveLength(3);
    expect(laid[0]?.col).toBe(0);
    expect(laid[0]?.cols).toBe(2);
    expect(laid[1]?.col).toBe(1);
    expect(laid[2]?.col).toBe(0);
    expect(laid[2]?.duration).toBe('45m');
  });

  it('steps dates, builds day lists, groups agenda, and formats localized headings', () => {
    const d = { year: 2026, month: 12, day: 1 };
    expect(scheduleMath.stepScheduleDate(d, 'day', 1).day).toBe(2);
    expect(scheduleMath.stepScheduleDate(d, 'week', 1).day).toBe(8);
    expect(scheduleMath.stepScheduleDate(d, 'month', 1).month).toBe(1);

    expect(scheduleMath.buildDayList(d, 'day', 'en')).toHaveLength(1);
    expect(scheduleMath.buildDayList(d, 'week', 'en')).toHaveLength(7);
    expect(scheduleMath.buildDayList(d, 'month', 'fr')).toHaveLength(42);

    expect(scheduleMath.resolveLang('fr-FR')).toBe('fr');
    expect(scheduleMath.resolveLang('en-US')).toBe('en');
    expect(scheduleMath.resolveLang('en-fr')).toBe('en');
    expect(scheduleMath.viewLabel('week', 'fr')).toBe('Semaine');
    expect(scheduleMath.formatHeading(d, 'day', 'en')).toContain('Tuesday');
    expect(scheduleMath.formatHeading(d, 'week', 'fr')).toContain('S49');
    expect(scheduleMath.formatHeading(d, 'month', 'en')).toBe('December 2026');
    expect(scheduleMath.buildSlotIso('2026-12-01', 9)).toBe('2026-12-01T09:00');

    const unsorted = [
      {
        id: 'late',
        title: 'Late',
        start: '2026-12-03T11:00',
        end: '2026-12-03T11:00',
      },
      {
        id: 'early',
        title: 'Early',
        start: '2026-12-01T09:00',
        end: '2026-12-01T10:00',
      },
    ];
    const sortedAgenda = scheduleMath.groupAgenda(unsorted, 'en');
    expect(sortedAgenda.map((g) => g.dateKey)).toEqual([
      '2026-12-01',
      '2026-12-03',
    ]);
    const clampedEv = scheduleMath.layoutDayEvents(unsorted, '2026-12-03', {
      startHour: 8,
      endHour: 18,
    })[0]!;
    expect(clampedEv.tone).toBe('primary');
    expect(clampedEv.duration).toBe('15m');
    expect(clampedEv.timeRange).toBe('11:00 – 11:15');
    expect(
      scheduleMath.layoutDayEvents(
        [
          {
            id: 'b',
            title: 'B',
            start: '2026-12-01T11:00',
            end: '2026-12-01T12:00',
          },
          {
            id: 'a',
            title: 'A',
            start: '2026-12-01T09:00',
            end: '2026-12-01T10:00',
          },
        ],
        '2026-12-01',
        { startHour: 8, endHour: 18 }
      )[0]!.event.id
    ).toBe('a');

    const agenda = scheduleMath.groupAgenda(EVENTS, 'en');
    expect(agenda).toHaveLength(2);
    expect(agenda[0]!.dateKey).toBe('2026-12-01');
    expect(agenda[0]!.heading).toBe('Tuesday 1 December');
    expect(agenda[0]!.items).toHaveLength(3);
    expect(agenda[1]!.items[0]!.duration).toBe('1h');
  });

  it('handles cross-day fallback, back-to-back lanes, CSS vars, and keyboard activation', () => {
    const d = { year: 2026, month: 12, day: 1 };
    // Different-day end falls back to +60m, and back-to-back events share lane 0
    const crossAndTouch = scheduleMath.layoutDayEvents(
      [
        {
          id: 'cross',
          title: 'Cross',
          start: '2026-12-01T09:00',
          end: '2026-12-02T11:00',
        },
        {
          id: 'touch',
          title: 'Touch',
          start: '2026-12-01T10:00',
          end: '2026-12-01T11:00',
        },
      ],
      '2026-12-01',
      { startHour: 8, endHour: 18 }
    );
    expect(crossAndTouch[0]?.duration).toBe('1h');
    expect(crossAndTouch[1]?.col).toBe(0);
    expect(crossAndTouch[1]?.cols).toBe(1);
    expect(
      scheduleMath.isSlotBusy(crossAndTouch, 9, { startHour: 8, endHour: 18 })
    ).toBe(true);
    expect(
      scheduleMath.isSlotBusy(crossAndTouch, 11, { startHour: 8, endHour: 18 })
    ).toBe(false);
    expect(scheduleMath.resolveConfig({}).events).toEqual([]);
    let activated = 0;
    expect(scheduleMath.parseIsoParts('')).toBe(null);
    const spaceKeyFn = scheduleMath.onKeyActivate(() => {
      activated += 1;
    });
    spaceKeyFn({ key: ' ', preventDefault: () => {} });
    expect(activated).toBe(1);
    spaceKeyFn({ key: 'a', preventDefault: () => {} });
    expect(activated).toBe(1);

    const laid = scheduleMath.layoutDayEvents(EVENTS, '2026-12-01', {
      startHour: 8,
      endHour: 18,
    });
    scheduleMath.applyEventVars(null, laid[0]!);
    const vars: Record<string, string> = {};
    const stub = {
      style: {
        setProperty: (k: string, v: string) => {
          vars[k] = v;
        },
      },
    } as unknown as HTMLElement;
    scheduleMath.applyEventVars(stub, laid[0]!);
    expect(vars['--ev-top']).toBe('10%');
    expect(vars['--ev-height']).toBe('20%');
    expect(vars['--ev-col']).toBe('0');
    expect(vars['--ev-cols']).toBe('2');

    expect(scheduleMath.parseIsoParts('2026-12-01T99:99')?.minutes).toBe(6039);
    expect(scheduleMath.parseIsoParts('2026-12-01Txx:yy')?.minutes).toBe(0);
    expect(scheduleMath.stepScheduleDate(d, 'agenda', 1).day).toBe(8);
    expect(
      scheduleMath.resolveConfig({ onEventChange: () => {} }).initView
    ).toBe('week');
    expect(scheduleMath.resolveConfig({}).hours).toHaveLength(11);
    expect(
      scheduleMath.resolveConfig({ startHour: 18, endHour: 10 }).hours
    ).toEqual([18]);

    let hits = 0;
    let prevented = 0;
    const keyFn = scheduleMath.onKeyActivate(() => {
      hits += 1;
    });
    const ev = (key: string) => ({
      key,
      preventDefault: () => {
        prevented += 1;
      },
    });
    keyFn(ev('Escape'));
    keyFn(ev('Enter'));
    keyFn(ev(' '));
    expect(hits).toBe(2);
    expect(prevented).toBe(2);
    expect(scheduleMath.formatTime(90)).toBe('01:30');
  });
});
