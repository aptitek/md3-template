import { describe, expect, it } from 'vitest';
import type { ClockTime } from '../../src/theme/analog-clock-math.ts';
import { digitalClockState } from '../../src/theme/digital-clock-state.ts';

describe('digital-clock-state domain module', () => {
  it('resolves defaults for time, duration (15m step), period, and readonly modes', () => {
    const def = digitalClockState.resolveState({});
    expect(def.mode).toBe('time');
    expect(def.format).toBe('24h');
    expect(def.start).toEqual({ hours: 10, minutes: 15 });
    expect(def.minuteStep).toBe(1);
    expect(def.isPeriod).toBe(false);
    expect(def.isReadonly).toBe(false);

    const dur = digitalClockState.resolveState({ mode: 'duration' });
    expect(dur.start).toEqual({ hours: 1, minutes: 30 });
    expect(dur.minuteStep).toBe(15);

    const period = digitalClockState.resolveState({
      mode: 'period',
      value: { hours: 8, minutes: 0 },
      endValue: { hours: 11, minutes: 30 },
      minuteStep: 5,
    });
    expect(period.isPeriod).toBe(true);
    expect(period.minuteStep).toBe(5);

    const ro = digitalClockState.resolveState({ mode: 'readonly' });
    expect(ro.isReadonly).toBe(true);
  });

  it('adjusts hours and minutes, clamps duration intervals to 0..1425, and formats 12h/24h/duration parts', () => {
    const dur = digitalClockState.resolveState({
      mode: 'duration',
      value: { hours: 0, minutes: 0 },
    });
    expect(digitalClockState.adjustTime(dur, 1).start).toEqual({
      hours: 0,
      minutes: 15,
    });
    expect(digitalClockState.adjustTime(dur, -1).start).toEqual({
      hours: 0,
      minutes: 0,
    });

    const durHours = digitalClockState.resolveState({
      mode: 'duration',
      value: { hours: 23, minutes: 30 },
      activeSegment: 'hours',
    });
    expect(digitalClockState.adjustTime(durHours, 1).start).toEqual({
      hours: 23,
      minutes: 45,
    });

    const periodEnd = digitalClockState.resolveState({
      mode: 'period',
      value: { hours: 9, minutes: 0 },
      endValue: { hours: 11, minutes: 30 },
      activeEndpoint: 'end',
      activeSegment: 'hours',
    });
    expect(digitalClockState.adjustTime(periodEnd, 1).end).toEqual({
      hours: 12,
      minutes: 30,
    });

    expect(
      digitalClockState.formatParts({ hours: 0, minutes: 5 }, 'time', '12h')
    ).toEqual({
      hoursText: '12',
      minutesText: '05',
      suffixText: 'AM',
      isPm: false,
    });
    expect(
      digitalClockState.formatParts({ hours: 15, minutes: 45 }, 'time', '12h')
    ).toEqual({
      hoursText: '03',
      minutesText: '45',
      suffixText: 'PM',
      isPm: true,
    });
    expect(
      digitalClockState.formatParts(
        { hours: 1, minutes: 30 },
        'duration',
        '12h'
      )
    ).toEqual({
      hoursText: '01',
      minutesText: '30',
      suffixText: '',
      isPm: false,
    });
  });

  it('supports direct digit entry, step metadata, and group view projection', () => {
    const hoursState = digitalClockState.resolveState({
      value: { hours: 2, minutes: 10 },
      activeSegment: 'hours',
    });
    expect(digitalClockState.applyDigit(hoursState, 3).start).toEqual({
      hours: 23,
      minutes: 10,
    });
    expect(
      digitalClockState.applyDigit(
        { ...hoursState, start: { hours: 23, minutes: 10 } },
        9
      ).start
    ).toEqual({ hours: 9, minutes: 10 });

    const minsState = digitalClockState.resolveState({
      value: { hours: 10, minutes: 5 },
      activeSegment: 'minutes',
    });
    expect(digitalClockState.applyDigit(minsState, 8).start).toEqual({
      hours: 10,
      minutes: 58,
    });
    expect(
      digitalClockState.applyDigit(
        { ...minsState, start: { hours: 10, minutes: 58 } },
        7
      ).start
    ).toEqual({ hours: 10, minutes: 7 });

    const period = digitalClockState.resolveState({
      mode: 'period',
      activeEndpoint: 'end',
      activeSegment: 'hours',
      value: { hours: 9, minutes: 15 },
      endValue: { hours: 14, minutes: 45 },
    });
    const endView = digitalClockState.buildGroupView(period, 'end');
    expect(endView.isActive).toBe(true);
    expect(endView.hoursSelected).toBe(true);
    expect(endView.minutesSelected).toBe(false);
    expect(endView.hoursText).toBe('14');
    expect(digitalClockState.getStepMeta(1).icon).toBe('add');
    expect(digitalClockState.getStepMeta(-1).icon).toBe('remove');

    const emitted: [ClockTime, ClockTime | undefined][] = [];
    digitalClockState.emitChange(period, (s, e) => emitted.push([s, e]));
    digitalClockState.emitChange(minsState, (s, e) => emitted.push([s, e]));
    expect(emitted).toEqual([
      [
        { hours: 9, minutes: 15 },
        { hours: 14, minutes: 45 },
      ],
      [{ hours: 10, minutes: 5 }, undefined],
    ]);
  });
});
