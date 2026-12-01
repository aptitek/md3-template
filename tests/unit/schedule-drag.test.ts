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
      getBoundingClientRect: () => ({ left: 100, right: 199, height: 600 }),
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
      if (sel === '.schedule_cols')
        return {
          querySelectorAll: (q: string) => (q === '.schedule_col' ? cols : []),
        };
      return null;
    },
  };
  const ptr = (x: number, y: number) => ({
    pointerId: 1,
    clientX: x,
    clientY: y,
    target: opts?.edge
      ? {
          closest: (sel: string) =>
            sel === '[data-edge]'
              ? {
                  getAttribute: (n: string) =>
                    n === 'data-edge' ? opts.edge! : null,
                }
              : null,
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

    const startPtr = ptr(150, 120);
    scheduleDrag.startDrag(startPtr, EVENT, { bounds: BOUNDS });
    expect(card.setPointerCapture).toHaveBeenCalledWith(1);
    expect(startPtr.preventDefault).toHaveBeenCalledTimes(1);
    // Sub-threshold jitter does not start drag; exact 4px threshold starts drag
    scheduleDrag.moveDrag(ptr(151, 121));
    expect(attrs['data-dragging']).toBe(undefined);
    const edgeMove = ptr(154, 120);
    scheduleDrag.moveDrag(edgeMove);
    expect(attrs['data-dragging']).toBe('true');

    // Move +60px down (+60m) and into column 2 (x=250 -> 2026-12-02)
    scheduleDrag.moveDrag(ptr(250, 180));
    expect(attrs['data-dragging']).toBe('true');
    expect(vars['--ev-drag-x']).toBe('100px');
    expect(vars['--ev-top']).toBe('30%');
    expect(vars['--ev-height']).toBe('15%');

    const moved = scheduleDrag.endDrag(ptr(250, 180), onChange);
    expect(moved).toBe(true);
    expect(attrs['data-dragging']).toBe(undefined);
    expect(vars['--ev-drag-x']).toBe(undefined);
    expect(onChange).toHaveBeenCalledWith({
      ...EVENT,
      start: '2026-12-02T11:00',
      end: '2026-12-02T12:30',
    });

    // Clamp move to upper and lower bounds (08:00..18:00)
    const clampUp = makeCard();
    const onUp = vi.fn();
    scheduleDrag.startDrag(clampUp.ptr(150, 120), EVENT, { bounds: BOUNDS });
    scheduleDrag.moveDrag(clampUp.ptr(150, -500));
    scheduleDrag.endDrag(clampUp.ptr(150, -500), onUp);
    expect(onUp).toHaveBeenCalledWith({
      ...EVENT,
      start: '2026-12-01T08:00',
      end: '2026-12-01T09:30',
    });
    const clampDown = makeCard();
    const onDown = vi.fn();
    scheduleDrag.startDrag(clampDown.ptr(150, 120), EVENT, { bounds: BOUNDS });
    scheduleDrag.moveDrag(clampDown.ptr(150, 900));
    scheduleDrag.endDrag(clampDown.ptr(150, 900), onDown);
    expect(onDown).toHaveBeenCalledWith({
      ...EVENT,
      start: '2026-12-01T16:30',
      end: '2026-12-01T18:00',
    });

    // Clamp resize-end to minimum 15m duration (10:00..10:15) and resize-start (11:15..11:30)
    const minEnd = makeCard({ edge: 'end' });
    const onMinEnd = vi.fn();
    scheduleDrag.startDrag(minEnd.ptr(150, 210), EVENT, { bounds: BOUNDS });
    scheduleDrag.moveDrag(minEnd.ptr(150, -300));
    scheduleDrag.endDrag(minEnd.ptr(150, -300), onMinEnd);
    expect(onMinEnd).toHaveBeenCalledWith({
      ...EVENT,
      start: '2026-12-01T10:00',
      end: '2026-12-01T10:15',
    });
    const minStart = makeCard({ edge: 'start' });
    const onMinStart = vi.fn();
    scheduleDrag.startDrag(minStart.ptr(150, 120), EVENT, { bounds: BOUNDS });
    scheduleDrag.moveDrag(minStart.ptr(150, 400));
    scheduleDrag.endDrag(minStart.ptr(150, 400), onMinStart);
    expect(onMinStart).toHaveBeenCalledWith({
      ...EVENT,
      start: '2026-12-01T11:15',
      end: '2026-12-01T11:30',
    });
    const clickSpy = vi.fn();
    scheduleDrag.fireIfNotDragged(card, clickSpy);
    expect(clickSpy).toHaveBeenCalledTimes(0);
    scheduleDrag.fireIfNotDragged(card, clickSpy);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    scheduleDrag.fireIfNotDragged(null, clickSpy);
    expect(clickSpy).toHaveBeenCalledTimes(2);

    // Drag with no onChange callback; exact left boundary (x=200) hits col 2; x=50 from col 2 does not match col 1; stale DRAGGED cleared
    scheduleDrag.startDrag(ptr(150, 120), EVENT, { bounds: BOUNDS });
    scheduleDrag.moveDrag(ptr(200, 180));
    expect(vars['--ev-drag-x']).toBe('100px');
    expect(scheduleDrag.endDrag(ptr(200, 180))).toBe(true);
    const col2Vars: Record<string, string> = {};
    const col2 = {
      getAttribute: (n: string) => (n === 'data-date' ? '2026-12-02' : null),
      getBoundingClientRect: () => ({ left: 200, right: 300, height: 600 }),
    };
    const col1 = {
      getAttribute: (n: string) => (n === 'data-date' ? '2026-12-01' : null),
      getBoundingClientRect: () => ({ left: 100, right: 199, height: 600 }),
    };
    const col2Card = {
      style: {
        setProperty: (n: string, v: string) => {
          col2Vars[n] = v;
        },
        removeProperty: (n: string) => {
          delete col2Vars[n];
        },
      },
      setAttribute: () => {},
      removeAttribute: () => {},
      closest: (sel: string) =>
        sel === '.schedule_col'
          ? col2
          : sel === '.schedule_cols'
            ? { querySelectorAll: () => [col1, col2] }
            : null,
    };
    const c2Ptr = (x: number, y: number) => ({
      pointerId: 1,
      clientX: x,
      clientY: y,
      target: { closest: () => null },
      currentTarget: col2Card,
      preventDefault: vi.fn(),
    });
    scheduleDrag.startDrag(
      c2Ptr(250, 120),
      { ...EVENT, start: '2026-12-02T10:00', end: '2026-12-02T11:30' },
      { bounds: BOUNDS }
    );
    scheduleDrag.moveDrag(c2Ptr(50, 120));
    expect(col2Vars['--ev-drag-x']).toBe('0px');
    scheduleDrag.endDrag(c2Ptr(50, 120));
    scheduleDrag.moveDrag(ptr(250, 240));
    expect(attrs['data-dragging']).toBe(undefined);
    scheduleDrag.startDrag(ptr(150, 120), EVENT, { bounds: BOUNDS });
    expect(scheduleDrag.endDrag(ptr(150, 120))).toBe(false);
    const afterClearSpy = vi.fn();
    scheduleDrag.fireIfNotDragged(card, afterClearSpy);
    expect(afterClearSpy).toHaveBeenCalledTimes(1);
    scheduleDrag.fireIfNotDragged(null);

    // Exact right boundary (x=300), cross-day end fallback (+60m), zero-duration end (+15m), no setPointerCapture, no querySelectorAll, noCol skips preventDefault
    const edgeCard = makeCard();
    const edgeOut = vi.fn();
    scheduleDrag.startDrag(
      edgeCard.ptr(150, 120),
      { ...EVENT, end: '2026-12-02T11:30' },
      { bounds: BOUNDS }
    );
    scheduleDrag.moveDrag(edgeCard.ptr(300, 120));
    scheduleDrag.endDrag(edgeCard.ptr(300, 120), edgeOut);
    expect(edgeOut).toHaveBeenCalledWith({
      ...EVENT,
      start: '2026-12-02T10:00',
      end: '2026-12-02T11:00',
    });

    const zeroDurCard = makeCard({ edge: 'start' });
    const zeroDurOut = vi.fn();
    scheduleDrag.startDrag(
      zeroDurCard.ptr(150, 120),
      { ...EVENT, end: '2026-12-01T10:00' },
      { bounds: BOUNDS }
    );
    scheduleDrag.moveDrag(zeroDurCard.ptr(150, 105));
    scheduleDrag.endDrag(zeroDurCard.ptr(150, 105), zeroDurOut);
    expect(zeroDurOut).toHaveBeenCalledWith({
      ...EVENT,
      start: '2026-12-01T09:45',
      end: '2026-12-01T10:15',
    });

    const noCol = makeCard({ noCol: true });
    const noColPtr = noCol.ptr(150, 120);
    scheduleDrag.startDrag(noColPtr, EVENT, { bounds: BOUNDS });
    expect(noColPtr.preventDefault).not.toHaveBeenCalled();

    const plainWrapCard = {
      ...makeCard().card,
      setPointerCapture: undefined,
      closest: (sel: string) =>
        sel === '.schedule_col'
          ? {
              getAttribute: () => '2026-12-01',
              getBoundingClientRect: () => ({
                left: 100,
                right: 199,
                height: 600,
              }),
            }
          : sel === '.schedule_cols'
            ? {}
            : null,
    };
    const pPtr = {
      pointerId: 1,
      clientX: 150,
      clientY: 120,
      target: { closest: () => null },
      currentTarget: plainWrapCard,
      preventDefault: vi.fn(),
    };
    scheduleDrag.startDrag(pPtr, EVENT, { bounds: BOUNDS });
    scheduleDrag.moveDrag({ ...pPtr, clientX: 250, clientY: 180 });
    expect(scheduleDrag.endDrag({ ...pPtr, clientX: 250, clientY: 180 })).toBe(
      true
    );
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
