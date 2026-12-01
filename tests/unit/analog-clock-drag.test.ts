import { describe, expect, it } from 'vitest';
import { analogClockDrag } from '../../src/theme/analog-clock-drag.ts';
import { analogClockMath } from '../../src/theme/analog-clock-math.ts';

describe('analog-clock-drag interaction module', () => {
  it('picks period start/end handles on proximity and falls back to inner hour / outer minute rings', () => {
    const period = analogClockMath.resolveClockState({
      mode: 'period',
      value: { hours: 9, minutes: 0 },
      endValue: { hours: 12, minutes: 0 },
    });
    // 12 o'clock marker on WAVE_R=108 -> off = (0, -108, 120)
    expect(
      analogClockDrag.pickTarget(null, period, { dx: 0, dy: -108, half: 120 })
    ).toBe('period-end');
    // 9 o'clock marker on WAVE_R=108 -> off = (-108, 0, 120)
    expect(
      analogClockDrag.pickTarget(null, period, { dx: -108, dy: 0, half: 120 })
    ).toBe('period-start');
    // Inner ring -> hour, outer ring -> minute, locked -> preserved
    expect(
      analogClockDrag.pickTarget(null, period, { dx: 30, dy: 0, half: 120 })
    ).toBe('hour');
    expect(
      analogClockDrag.pickTarget(null, period, { dx: 100, dy: 0, half: 120 })
    ).toBe('minute');
    expect(
      analogClockDrag.pickTarget('period-end', period, {
        dx: 30,
        dy: 0,
        half: 120,
      })
    ).toBe('period-end');
    expect(analogClockDrag.availableTargets(period)).toEqual([
      'hour',
      'minute',
      'period-start',
      'period-end',
    ]);
    const single = analogClockMath.resolveClockState({ mode: 'single' });
    expect(
      analogClockDrag.hitHandle(single, { dx: 0, dy: -108, half: 120 })
    ).toBe(null);
    // Exact hour puck hit (dist === 0 at y=56-21=35 -> dy=-85), closest-handle tie-break, and 0.62 ring boundary
    const noon = analogClockMath.resolveClockState({
      mode: 'single',
      value: { hours: 12, minutes: 0 },
    });
    expect(analogClockDrag.hitHandle(noon, { dx: 0, dy: -52, half: 120 })).toBe(
      'hour'
    );
    expect(analogClockDrag.hitHandle(noon, { dx: 0, dy: -31, half: 120 })).toBe(
      'hour'
    );
    expect(analogClockDrag.hitHandle(noon, { dx: 0, dy: -72, half: 120 })).toBe(
      'minute'
    );
    expect(analogClockDrag.hitHandle(noon, { dx: 0, dy: -63, half: 120 })).toBe(
      'hour'
    );
    expect(analogClockDrag.hitHandle(noon, { dx: 0, dy: -75, half: 120 })).toBe(
      'minute'
    );
    expect(
      analogClockDrag.pickTarget(null, noon, { dx: 62, dy: 0, half: 100 })
    ).toBe('minute');
    const singleAt9 = analogClockMath.resolveClockState({
      mode: 'single',
      value: { hours: 9, minutes: 0 },
    });
    expect(
      analogClockDrag.hitHandle(singleAt9, { dx: -108, dy: 0, half: 120 })
    ).toBe(null);
    expect(analogClockDrag.availableTargets(single)).toEqual([
      'hour',
      'minute',
    ]);
    expect(analogClockDrag.cycleTarget('period-end', period)).toBe('hour');
    expect(analogClockDrag.cycleTarget('minute', single)).toBe('hour');
    expect(analogClockDrag.resolveKeySelect('s', 'hour', single)).toBe(null);
    expect(analogClockDrag.resolveKeySelect(' ', 'hour', single)).toBe(
      'minute'
    );
    expect(analogClockDrag.resolveKeySelect('m', 'hour', period)).toBe(
      'minute'
    );
    expect(analogClockDrag.resolveKeySelect('Enter', 'minute', period)).toBe(
      'period-start'
    );
    expect(analogClockDrag.resolveKeySelect('x', 'hour', period)).toBe(null);
  });

  it('applies drag targets and keyboard stepping cleanly across endpoints and readonly', () => {
    const period = analogClockMath.resolveClockState({
      mode: 'period',
      value: { hours: 9, minutes: 15 },
      endValue: { hours: 12, minutes: 30 },
    });
    const movedStart = analogClockDrag.applyTarget(period, 180, 'period-start');
    expect(movedStart.activeEndpoint).toBe('start');
    expect(movedStart.start).toEqual({ hours: 6, minutes: 15 });

    const movedEnd = analogClockDrag.applyTarget(period, 90, 'period-end');
    expect(movedEnd.activeEndpoint).toBe('start');
    expect(movedEnd.start).toEqual({ hours: 9, minutes: 15 });
    expect(movedEnd.end).toEqual({ hours: 12, minutes: 30 });

    const movedMin = analogClockDrag.applyTarget(period, 180, 'period-end');
    expect(movedMin.start).toEqual({ hours: 9, minutes: 30 });
    expect(movedMin.end).toEqual({ hours: 12, minutes: 30 });

    let prevented = 0;
    const keyRes = analogClockDrag.stepByKey(
      {
        key: 'ArrowUp',
        shiftKey: true,
        preventDefault: () => {
          prevented += 1;
        },
      },
      movedMin,
      'period-end'
    );
    expect(keyRes?.start).toEqual({ hours: 10, minutes: 30 });
    expect(prevented).toBe(1);
    const stepMin = analogClockDrag.stepByKey(
      { key: 'ArrowUp', preventDefault: () => {} },
      movedMin,
      'period-end'
    );
    expect(stepMin?.start).toEqual({ hours: 9, minutes: 35 });
    const stepHr = analogClockDrag.stepByKey(
      { key: 'ArrowUp', preventDefault: () => {} },
      movedMin,
      'period-start'
    );
    expect(stepHr?.start).toEqual({ hours: 10, minutes: 30 });
    const stepDefault = analogClockDrag.stepByKey(
      { key: 'ArrowUp', preventDefault: () => {} },
      movedMin
    );
    expect(stepDefault?.end).toEqual({ hours: 12, minutes: 35 });
    const singleStepped = analogClockDrag.stepByKey(
      { key: 'ArrowUp', preventDefault: () => {} },
      analogClockMath.resolveClockState({
        mode: 'single',
        value: { hours: 9, minutes: 10 },
      })
    );
    expect(singleStepped?.mode).toBe('single');
    expect(singleStepped?.start).toEqual({ hours: 9, minutes: 15 });
    const wrapped = analogClockDrag.nextAngles(
      { hour: 350, minute: 350, start: 350, end: 350 },
      analogClockMath.resolveClockState({
        mode: 'period',
        value: { hours: 0, minutes: 2 },
        endValue: { hours: 0, minutes: 2 },
      })
    );
    expect(wrapped).toEqual({ hour: 361, minute: 372, start: 361, end: 372 });

    const ro = analogClockMath.resolveClockState({ mode: 'readonly' });
    expect(
      analogClockDrag.stepByKey(
        { key: 'ArrowUp', preventDefault: () => {} },
        ro
      )
    ).toBe(null);

    const aligned = analogClockMath.resolveClockState({
      mode: 'period',
      value: { hours: 0, minutes: 0 },
      endValue: { hours: 3, minutes: 30 },
    });
    const sPt = analogClockMath.polarPoint(-11, 109);
    const ePt = analogClockMath.polarPoint(11, 112);
    expect(
      analogClockDrag.pickTarget(null, aligned, {
        dx: sPt.x - 120,
        dy: sPt.y - 120,
        half: 120,
      })
    ).toBe('period-start');
    expect(
      analogClockDrag.pickTarget(null, aligned, {
        dx: ePt.x - 120,
        dy: ePt.y - 120,
        half: 120,
      })
    ).toBe('period-end');
  });
});
