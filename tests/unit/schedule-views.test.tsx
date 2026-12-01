import { isValidElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ScheduleViews } from '../../src/components/molecules/schedule-views.tsx';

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
      ref?: (el: HTMLElement | null) => void;
      children?: ReactNode;
    }>(node)
  ) {
    return [];
  }
  if (typeof node.props.ref === 'function') node.props.ref(null);
  if (typeof node.props.onKeyDown === 'function') {
    node.props.onKeyDown({ key: 'Enter', preventDefault: () => {} });
  }
  const own =
    typeof node.props.onClick === 'function' ? [node.props.onClick] : [];
  return [...own, ...collectClicks(node.props.children)];
}

describe('ScheduleViews Molecule', () => {
  it('renders week, day, and month views cleanly and wires event/slot callbacks', () => {
    const week = renderToStaticMarkup(<ScheduleViews {...BASE} view="week" />);
    expect(week).toContain('schedule_timegrid');
    expect(week).toContain('TypeScript');
    expect(week).toContain('Room 101');

    const onEvent = vi.fn();
    const onSlot = vi.fn();
    const dayTree = ScheduleViews({
      ...BASE,
      view: 'day',
      onEventClick: onEvent,
      onSlotClick: onSlot,
    });
    for (const fn of collectClicks(dayTree)) fn();
    expect(onEvent).toHaveBeenCalledTimes(4);
    expect(onSlot).toHaveBeenCalledTimes(4);

    const emptyHoursDay = ScheduleViews({ ...BASE, view: 'day', hours: [] });
    expect(renderToStaticMarkup(emptyHoursDay)).toContain('data-cols="1"');

    const monthTree = ScheduleViews({
      ...BASE,
      view: 'month',
      onEventClick: onEvent,
    });
    for (const fn of collectClicks(monthTree)) fn();
    expect(onEvent).toHaveBeenCalledTimes(8);
  });
});
