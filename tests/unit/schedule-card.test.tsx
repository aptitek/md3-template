import { isValidElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ScheduleCard } from '../../src/components/atoms/schedule-card.tsx';
import { scheduleDrag } from '../../src/theme/schedule-drag.ts';
import { scheduleMath } from '../../src/theme/schedule-math.ts';

const ITEM = {
  event: {
    id: 'c1',
    title: 'TypeScript',
    start: '2026-12-01T09:00',
    end: '2026-12-01T10:30',
    tone: 'primary' as const,
    badge: 'Lab',
    subtitle: 'Room 101',
  },
  topPct: 10,
  heightPct: 15,
  col: 0,
  cols: 1,
  tone: 'primary' as const,
  timeRange: '09:00 – 10:30',
  duration: '1h 30m',
};

const BOUNDS = { startHour: 8, endHour: 18 };
const FAKE_PTR = {
  pointerId: 1,
  clientX: 0,
  clientY: 0,
  target: null,
  currentTarget: {
    style: { setProperty: () => {}, removeProperty: () => {} },
    setAttribute: () => {},
    removeAttribute: () => {},
    closest: () => null,
  },
  preventDefault: () => {},
};

type CardProps = {
  onClick?: (e: { currentTarget: { parentElement: null } }) => void;
  onKeyDown?: (e: { key: string; preventDefault: () => void }) => void;
  onPointerDown?: (e: unknown) => void;
  onPointerMove?: (e: unknown) => void;
  onPointerUp?: (e: unknown) => void;
  onPointerCancel?: (e: unknown) => void;
  ref?: (el: HTMLElement | null) => void;
  children?: ReactNode;
};

function fireProps(props: CardProps) {
  props.ref?.(null);
  props.onPointerDown?.(FAKE_PTR);
  props.onPointerMove?.(FAKE_PTR);
  props.onPointerUp?.(FAKE_PTR);
  props.onPointerCancel?.(FAKE_PTR);
  props.onClick?.({ currentTarget: { parentElement: null } });
  props.onKeyDown?.({ key: 'Enter', preventDefault: () => {} });
}

function walk(node: ReactNode) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    node.forEach(walk);
    return;
  }
  if (!isValidElement<CardProps>(node)) return;
  fireProps(node.props);
  walk(node.props.children);
}

describe('ScheduleCard Atom', () => {
  it('renders editable and readonly cards with resize handles and wires pointer/click handlers', () => {
    const html = renderToStaticMarkup(
      <ScheduleCard item={ITEM} bounds={BOUNDS} />
    );
    expect(html).toContain('data-editable="true"');
    expect(html).toContain('data-testid="schedule-event-c1"');
    expect(html).toContain('schedule_event_title');
    expect(html).toContain('schedule_event_meta');
    expect(html).toContain('schedule_event_badge');
    expect(html).toContain('schedule_event_sub');
    expect(html).toContain('data-edge="start"');
    expect(html).toContain('data-edge="end"');
    expect(html).toContain('TypeScript');
    expect(html).toContain('09:00 – 10:30');
    expect(html).toContain('Lab');

    const roHtml = renderToStaticMarkup(
      <ScheduleCard item={ITEM} bounds={BOUNDS} readonly={true} />
    );
    expect(roHtml).toContain('data-editable="false"');
    expect(roHtml).not.toContain('data-edge="start"');

    const onClick = vi.fn();
    const onChange = vi.fn();
    const applySpy = vi.spyOn(scheduleMath, 'applyEventVars');
    const startSpy = vi.spyOn(scheduleDrag, 'startDrag');
    const endSpy = vi.spyOn(scheduleDrag, 'endDrag');
    walk(
      ScheduleCard({
        item: ITEM,
        bounds: BOUNDS,
        readonly: false,
        onEventClick: onClick,
        onEventChange: onChange,
      })
    );
    expect(onClick).toHaveBeenCalledTimes(2);
    expect(applySpy).toHaveBeenCalledWith(null, ITEM);
    expect(startSpy).toHaveBeenCalledWith(FAKE_PTR, ITEM.event, {
      bounds: BOUNDS,
      readonly: false,
    });
    expect(endSpy).toHaveBeenCalledTimes(2);
    expect(endSpy).toHaveBeenCalledWith(FAKE_PTR, onChange);
    applySpy.mockRestore();
    startSpy.mockRestore();
    endSpy.mockRestore();

    expect(renderToStaticMarkup(<ScheduleCard bounds={BOUNDS} />)).toContain(
      'schedule_empty'
    );

    const agenda = {
      dateKey: '2026-12-01',
      date: { year: 2026, month: 12, day: 1 },
      event: ITEM.event,
      startMin: 540,
      endMin: 630,
      tone: 'primary' as const,
      timeRange: '09:00 – 10:30',
      duration: '1h 30m',
    };
    const agendaHtml = renderToStaticMarkup(<ScheduleCard agenda={agenda} />);
    expect(agendaHtml).toContain('schedule_event_badge');
    walk(ScheduleCard({ agenda, onEventClick: onClick }));
    expect(onClick).toHaveBeenCalledTimes(4);
    // Safe when optional callbacks are omitted
    walk(ScheduleCard({ item: ITEM, bounds: BOUNDS }));
    walk(ScheduleCard({ agenda }));

    expect(renderToStaticMarkup(<ScheduleCard bounds={BOUNDS} />)).toContain(
      'schedule_empty'
    );
    expect(renderToStaticMarkup(<ScheduleCard item={ITEM} />)).toContain(
      'schedule_empty'
    );
  });
});
