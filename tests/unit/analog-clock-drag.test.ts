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
