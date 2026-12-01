import { isValidElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ScheduleViews } from '../../src/components/molecules/schedule-views.tsx';
import { scheduleMath } from '../../src/theme/schedule-math.ts';

const BASE = {
  date: { year: 2026, month: 12, day: 1 },
  lang: 'en' as const,
  hours: [8, 9, 10, 11],
  events: [
    {
      id: 'ev-1',
      title: 'TypeScript',
      start: '2026-12-01T09:00',
      end: '2026-12-01T10:30',
      tone: 'primary' as const,
      badge: 'Lab',
      subtitle: 'Room 101',
    },
    {
      id: 'ev-2',
      title: 'Plain Event',
      start: '2026-12-01T11:00',
      end: '2026-12-01T11:30',
    },
  ],
};

function collectClicks(node: ReactNode): Array<() => void> {
  if (!node) return [];
  if (Array.isArray(node)) return node.flatMap(collectClicks);
  if (
    !isValidElement<{
      onClick?: () => void;
      onKeyDown?: (e: { key: string; preventDefault: () => void }) => void;
      children?: ReactNode;
    }>(node)
  ) {
    return [];
  }
  node.props.onKeyDown?.({ key: 'Enter', preventDefault: () => {} });
  const own =
    typeof node.props.onClick === 'function' ? [node.props.onClick] : [];
  return [...own, ...collectClicks(node.props.children)];
}

describe('ScheduleViews Molecule', () => {
  it('renders week, day, and month views cleanly and wires event/slot callbacks', () => {
    const week = renderToStaticMarkup(<ScheduleViews {...BASE} view="week" />);
    expect(week).toContain('schedule_timegrid');
    expect(week).toContain('class="schedule_day_wd">Mon<');
    expect(week).toContain('class="schedule_day_num">1<');
    expect(week).toContain('class="schedule_hour_label">08:00<');
    expect(week).toContain('class="schedule_hour_label">11:00<');
    expect(week).toContain('TypeScript');
    expect(week).toContain('Room 101');

    const onEvent = vi.fn();
    const onSlot = vi.fn();
    const layoutSpy = vi.spyOn(scheduleMath, 'layoutDayEvents');
    const dayTree = ScheduleViews({
      ...BASE,
      hours: [9, 10, 11, 12],
      view: 'day',
      onEventClick: onEvent,
      onSlotClick: onSlot,
    });
    expect(layoutSpy).toHaveBeenCalledWith(BASE.events, '2026-12-01', {
      startHour: 9,
      endHour: 13,
    });
    for (const fn of collectClicks(dayTree)) fn();
    expect(onSlot).toHaveBeenCalledTimes(1);
    expect(onSlot).toHaveBeenNthCalledWith(1, '2026-12-01T12:00');

    // Exact hour boundaries (09:00..10:00 and 11:00..12:00) leave 10:00 and 12:00 clickable
    const boundSlot = vi.fn();
    const boundTree = ScheduleViews({
      ...BASE,
      hours: [9, 10, 11, 12],
      events: [
        {
          id: 'b1',
          title: 'Before',
          start: '2026-12-01T09:00',
          end: '2026-12-01T10:00',
        },
        {
          id: 'b2',
          title: 'After',
          start: '2026-12-01T11:00',
          end: '2026-12-01T12:00',
        },
      ],
      view: 'day',
      onSlotClick: boundSlot,
    });
    for (const fn of collectClicks(boundTree)) fn();
    expect(boundSlot).toHaveBeenCalledTimes(2);
    expect(boundSlot).toHaveBeenNthCalledWith(1, '2026-12-01T10:00');
    expect(boundSlot).toHaveBeenNthCalledWith(2, '2026-12-01T12:00');

    layoutSpy.mockClear();
    const emptyHoursDay = ScheduleViews({
      ...BASE,
      view: 'day',
      hours: [],
      readonly: true,
    });
    expect(layoutSpy).toHaveBeenCalledWith(BASE.events, '2026-12-01', {
      startHour: 8,
      endHour: 20,
    });
    expect(renderToStaticMarkup(emptyHoursDay)).toContain('data-cols="1"');

    layoutSpy.mockClear();
    const monthTree = ScheduleViews({
      ...BASE,
      view: 'month',
      onEventClick: onEvent,
    });
    expect(layoutSpy).toHaveBeenCalledWith(BASE.events, '2026-12-01', {
      startHour: 0,
      endHour: 24,
    });
    layoutSpy.mockRestore();
    const monthHtml = renderToStaticMarkup(monthTree);
    expect(monthHtml).toContain('class="schedule_month_wd">Mon<');
    expect(monthHtml).toContain('data-outside="true"');
    expect(monthHtml).toContain('data-outside="false" data-selected="true"');
    for (const fn of collectClicks(monthTree)) fn();
    expect(onEvent).toHaveBeenCalledTimes(4);
    // Safe when optional callbacks are omitted
    const noCbTree = ScheduleViews({ ...BASE, view: 'day' });
    for (const fn of collectClicks(noCbTree)) fn();
    const noCbMonth = ScheduleViews({ ...BASE, view: 'month' });
    for (const fn of collectClicks(noCbMonth)) fn();
  });
});
