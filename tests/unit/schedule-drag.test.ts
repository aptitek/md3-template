import { describe, expect, it, vi } from 'vitest';
import { scheduleDrag } from '../../src/theme/schedule-drag.ts';
import type { ScheduleEvent } from '../../src/theme/schedule-math.ts';

const BOUNDS = { startHour: 8, endHour: 18 };
const EVENT: ScheduleEvent = {
  id: 'ev-1',
  title: 'Architecture',
  start: '2026-12-01T10:00',
  end: '2026-12-01T11:30',
};

function makeCard(opts?: { readonly edge?: string; readonly noCol?: boolean }) {
  const vars: Record<string, string> = {};
  const attrs: Record<string, string> = {};
  const cols = [
    {
      getAttribute: (n: string) => (n === 'data-date' ? '2026-12-01' : null),
      getBoundingClientRect: () => ({ left: 100, right: 200, height: 600 }),
    },
    {
      getAttribute: (n: string) => (n === 'data-date' ? '2026-12-02' : null),
      getBoundingClientRect: () => ({ left: 200, right: 300, height: 600 }),
    },
  ];
  const card = {
    style: {
      setProperty: (n: string, v: string) => {
        vars[n] = v;
      },
      removeProperty: (n: string) => {
        delete vars[n];
      },
    },
    setAttribute: (n: string, v: string) => {
      attrs[n] = v;
    },
    removeAttribute: (n: string) => {
      delete attrs[n];
    },
    setPointerCapture: vi.fn(),
    closest: (sel: string) => {
      if (opts?.noCol) return null;
      if (sel === '.schedule_col') return cols[0] ?? null;
      if (sel === '.schedule_cols') return { querySelectorAll: () => cols };
      return null;
    },
  };
  const ptr = (x: number, y: number) => ({
    pointerId: 1,
    clientX: x,
    clientY: y,
    target: opts?.edge
      ? {
          closest: () => ({
            getAttribute: (n: string) =>
              n === 'data-edge' ? opts.edge! : null,
          }),
        }
      : { closest: () => null },
    currentTarget: card,
    preventDefault: vi.fn(),
  });
  return { card, vars, attrs, ptr };
}

describe('schedule-drag move and resize controller', () => {
  it('moves an event vertically (snapped to 15m) and horizontally across day columns', () => {
    expect(scheduleDrag.snapDelta(60, 600, BOUNDS)).toBe(60);
    const { card, vars, attrs, ptr } = makeCard();
    const onChange = vi.fn();

    scheduleDrag.startDrag(ptr(150, 120), EVENT, { bounds: BOUNDS });
    // Sub-threshold jitter does not start drag
    scheduleDrag.moveDrag(ptr(151, 121));
    expect(attrs['data-dragging']).toBe(undefined);

    // Move +60px down (+60m) and into column 2 (x=250 -> 2026-12-02)
    scheduleDrag.moveDrag(ptr(250, 180));
    expect(attrs['data-dragging']).toBe('true');
    expect(vars['--ev-drag-x']).toBe('100px');

    const moved = scheduleDrag.endDrag(ptr(250, 180), onChange);
    expect(moved).toBe(true);
    expect(attrs['data-dragging']).toBe(undefined);
    expect(onChange).toHaveBeenCalledWith({
      ...EVENT,
      start: '2026-12-02T11:00',
      end: '2026-12-02T12:30',
    });
    const clickSpy = vi.fn();
    scheduleDrag.fireIfNotDragged(card, clickSpy);
    expect(clickSpy).toHaveBeenCalledTimes(0);
    scheduleDrag.fireIfNotDragged(card, clickSpy);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    scheduleDrag.fireIfNotDragged(null, clickSpy);
    expect(clickSpy).toHaveBeenCalledTimes(2);

    // Drag with no onChange callback
    scheduleDrag.startDrag(ptr(150, 120), EVENT, { bounds: BOUNDS });
    scheduleDrag.moveDrag(ptr(150, 180));
    expect(scheduleDrag.endDrag(ptr(150, 180))).toBe(true);
  });

  it('resizes start and end edges with 15-minute minimum duration and bounds clamping', () => {
    const endHandle = makeCard({ edge: 'end' });
    const onEnd = vi.fn();
    scheduleDrag.startDrag(endHandle.ptr(150, 210), EVENT, { bounds: BOUNDS });
    scheduleDrag.moveDrag(endHandle.ptr(250, 270)); // +60m, ignores horizontal col
    scheduleDrag.endDrag(endHandle.ptr(250, 270), onEnd);
    expect(onEnd).toHaveBeenCalledWith({
      ...EVENT,
      start: '2026-12-01T10:00',
      end: '2026-12-01T12:30',
    });

    const startHandle = makeCard({ edge: 'start' });
    const onStart = vi.fn();
    scheduleDrag.startDrag(startHandle.ptr(150, 120), EVENT, {
      bounds: BOUNDS,
    });
    scheduleDrag.moveDrag(startHandle.ptr(150, 90)); // -30m
    scheduleDrag.endDrag(startHandle.ptr(150, 90), onStart);
    expect(onStart).toHaveBeenCalledWith({
      ...EVENT,
      start: '2026-12-01T09:30',
      end: '2026-12-01T11:30',
    });
  });

  it('guards readonly mode, sub-threshold clicks, missing columns, and invalid events', () => {
    const { ptr } = makeCard();
    const onChange = vi.fn();
    scheduleDrag.startDrag(ptr(150, 120), EVENT, {
      bounds: BOUNDS,
      readonly: true,
    });
    scheduleDrag.moveDrag(ptr(150, 200));
    expect(scheduleDrag.endDrag(ptr(150, 200), onChange)).toBe(false);
    expect(onChange).toHaveBeenCalledTimes(0);

    // Click without drag
    scheduleDrag.startDrag(ptr(150, 120), EVENT, { bounds: BOUNDS });
    expect(scheduleDrag.endDrag(ptr(150, 120), onChange)).toBe(false);

    // Drag outside columns falls back to original dateKey, invalid end defaults +60m
    scheduleDrag.startDrag(
      ptr(150, 120),
      { ...EVENT, end: 'bad-end' },
      { bounds: BOUNDS }
    );
    scheduleDrag.moveDrag(ptr(999, 180));
    expect(scheduleDrag.endDrag(ptr(999, 180), onChange)).toBe(true);
    expect(onChange).toHaveBeenCalledWith({
      ...EVENT,
      start: '2026-12-01T11:00',
      end: '2026-12-01T12:00',
    });

    // Missing col / invalid start
    const noCol = makeCard({ noCol: true });
    scheduleDrag.startDrag(noCol.ptr(150, 120), EVENT, { bounds: BOUNDS });
    scheduleDrag.startDrag(
      ptr(150, 120),
      { ...EVENT, start: 'invalid' },
      { bounds: BOUNDS }
    );
    expect(scheduleDrag.endDrag(noCol.ptr(150, 120))).toBe(false);
  });
});
