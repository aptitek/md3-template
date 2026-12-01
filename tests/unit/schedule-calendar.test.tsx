import React, { isValidElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ScheduleCalendar } from '../../src/components/organisms/schedule-calendar.tsx';
import type {
  ScheduleCalendarProps,
  ScheduleEvent,
} from '../../src/theme/schedule-math.ts';

const EVENTS: readonly ScheduleEvent[] = [
  {
    id: 'e1',
    title: 'TypeScript Architecture',
    start: '2026-12-01T09:00',
    end: '2026-12-01T11:00',
    tone: 'primary',
    badge: 'Room B204',
    subtitle: 'Dr. Laurent',
  },
  {
    id: 'e2',
    title: 'Remote Lab',
    start: '2026-12-01T10:00',
    end: '2026-12-01T12:00',
    tone: 'info',
  },
];

function findOnEventChange(
  node: ReactNode
): ((ev: ScheduleEvent) => void) | null {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const c of node) {
      const hit = findOnEventChange(c);
      if (hit) return hit;
    }
    return null;
  }
  if (
    !isValidElement<{
      onEventChange?: (ev: ScheduleEvent) => void;
      children?: ReactNode;
    }>(node)
  )
    return null;
  return typeof node.props.onEventChange === 'function'
    ? node.props.onEventChange
    : findOnEventChange(node.props.children);
}

function findByTestId(
  node: ReactNode,
  tid: string
): Record<string, unknown> | null {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const c of node) {
      const h = findByTestId(c, tid);
      if (h) return h;
    }
    return null;
  }
  if (!isValidElement<Record<string, unknown>>(node)) return null;
  return node.props['data-testid'] === tid
    ? node.props
    : findByTestId(node.props.children as ReactNode, tid);
}

describe('ScheduleCalendar Organism', () => {
  it('renders week, day, month, and agenda views with M3E toolbar and localized labels', () => {
    const weekHtml = renderToStaticMarkup(
      <ScheduleCalendar
        id="sched-week"
        events={EVENTS}
        initialDate={{ year: 2026, month: 12, day: 1 }}
        initialView="week"
        className="custom_sched"
      />
    );
    expect(weekHtml).toContain('id="sched-week"');
    expect(weekHtml).toContain('data-testid="schedule-calendar"');
    expect(weekHtml).toContain('aria-label="Interactive schedule calendar"');
    expect(weekHtml).toContain('class="schedule_cal custom_sched"');
    expect(weekHtml).toContain('data-view="week"');
    expect(weekHtml).toContain('data-testid="schedule-view-week"');
    expect(weekHtml).toContain('data-testid="schedule-view-day"');
    expect(weekHtml).toContain('data-testid="schedule-prev"');
    expect(weekHtml).toContain('data-testid="schedule-today"');
    expect(weekHtml).toContain('>Today<');
    expect(weekHtml).toContain('data-testid="schedule-next"');
    expect(weekHtml).toContain('TypeScript Architecture');
    expect(weekHtml).toContain('Room B204');
    expect(weekHtml).toContain('Dr. Laurent');

    const dayHtml = renderToStaticMarkup(
      <ScheduleCalendar
        events={EVENTS}
        initialView="day"
        readonly={true}
        ariaLabel="Custom schedule"
        dataTestId="custom-sched"
      />
    );
    expect(dayHtml).toContain('class="schedule_cal"');
    expect(dayHtml).toContain('data-cols="1"');
    expect(dayHtml).toContain('aria-label="Custom schedule"');
    expect(dayHtml).toContain('data-testid="custom-sched"');

    const monthHtml = renderToStaticMarkup(
      <ScheduleCalendar events={EVENTS} initialView="month" locale="fr" />
    );
    expect(monthHtml).toContain('data-view="month"');
    expect(monthHtml).toContain('Décembre 2026');
    expect(monthHtml).toContain('>Aujourd’hui<');
    expect(monthHtml).toContain('schedule_month_pill');

    const agendaHtml = renderToStaticMarkup(
      <ScheduleCalendar events={EVENTS} initialView="agenda" />
    );
    expect(agendaHtml).toContain('data-testid="schedule-agenda"');
    expect(agendaHtml).toContain('TypeScript Architecture');

    const emptyHtml = renderToStaticMarkup(
      <ScheduleCalendar events={[]} initialView="agenda" locale="fr" />
    );
    expect(emptyHtml).toContain('Aucun événement planifié');
  });

  it('wires toolbar navigation, view switcher, and agenda row callbacks', () => {
    const onEvent = vi.fn();
    let captured: ReactNode = null;
    function Capture(props: ScheduleCalendarProps) {
      captured = ScheduleCalendar(props);
      return captured;
    }
    renderToStaticMarkup(
      <Capture
        events={EVENTS}
        initialDate={{ year: 2026, month: 12, day: 1 }}
        initialView="agenda"
        onEventClick={onEvent}
      />
    );
    const clicks: Array<() => void> = [];
    const walk = (node: ReactNode) => {
      if (!node) return;
      if (Array.isArray(node)) {
        node.forEach(walk);
        return;
      }
      if (
        !isValidElement<{
          onClick?: () => void;
          onKeyDown?: (e: { key: string; preventDefault: () => void }) => void;
          children?: ReactNode;
        }>(node)
      )
        return;
      if (typeof node.props.onClick === 'function')
        clicks.push(node.props.onClick);
      if (typeof node.props.onKeyDown === 'function')
        node.props.onKeyDown({ key: 'Enter', preventDefault: () => {} });
      walk(node.props.children);
    };
    walk(captured);
    expect(clicks.length).toBe(7);
    clicks.forEach((fn) => fn());
    const onChange = vi.fn();
    renderToStaticMarkup(
      <Capture
        events={EVENTS}
        initialDate={{ year: 2026, month: 12, day: 1 }}
        initialView="week"
        onEventChange={onChange}
      />
    );
    const weekBtn = findByTestId(captured, 'schedule-view-week')!;
    const dayBtn = findByTestId(captured, 'schedule-view-day')!;
    expect(weekBtn.variant).toBe('filled');
    expect(weekBtn['aria-pressed']).toBe(true);
    expect(dayBtn.variant).toBe('text');
    expect(dayBtn['aria-pressed']).toBe(false);
    expect(findByTestId(captured, 'schedule-prev')!['aria-label']).toBe(
      'Previous date'
    );
    expect(findByTestId(captured, 'schedule-next')!['aria-label']).toBe(
      'Next date'
    );
    const changeFn = findOnEventChange(captured);
    changeFn?.({
      ...EVENTS[0]!,
      start: '2026-12-01T11:00',
      end: '2026-12-01T13:00',
    });
    expect(onChange).toHaveBeenCalledTimes(1);
    renderToStaticMarkup(
      <Capture
        events={EVENTS}
        initialDate={{ year: 2026, month: 12, day: 1 }}
        initialView="week"
      />
    );
    findOnEventChange(captured)?.({
      ...EVENTS[0]!,
      start: '2026-12-01T11:00',
      end: '2026-12-01T13:00',
    });
  });

  it('updates React state setters for nav, today, view switcher, and event replacement', () => {
    const onChange = vi.fn();
    const setters: Array<ReturnType<typeof vi.fn>> = [];
    const stateSpy = vi
      .spyOn(React, 'useState')
      .mockImplementation((init?: unknown) => {
        const setter = vi.fn();
        setters.push(setter);
        return [init, setter];
      });
    try {
      const tree = ScheduleCalendar({
        events: EVENTS,
        initialDate: { year: 2026, month: 12, day: 1 },
        initialView: 'week',
        onEventChange: onChange,
      });
      const [setDate, setView, setEvents] = setters;
      const clickTid = (tid: string) =>
        (findByTestId(tree, tid)!.onClick as () => void)();
      clickTid('schedule-prev');
      expect(setDate).toHaveBeenLastCalledWith({
        year: 2026,
        month: 11,
        day: 24,
      });
      clickTid('schedule-next');
      expect(setDate).toHaveBeenLastCalledWith({
        year: 2026,
        month: 12,
        day: 8,
      });
      clickTid('schedule-today');
      expect(setDate).toHaveBeenLastCalledWith({
        year: 2026,
        month: 12,
        day: 1,
      });
      clickTid('schedule-view-day');
      expect(setView).toHaveBeenLastCalledWith('day');
      const updated = {
        ...EVENTS[0]!,
        start: '2026-12-01T11:00',
        end: '2026-12-01T13:00',
      };
      findOnEventChange(tree)!(updated);
      expect(setEvents).toHaveBeenCalledWith([updated, EVENTS[1]]);
    } finally {
      stateSpy.mockRestore();
    }
  });
});
