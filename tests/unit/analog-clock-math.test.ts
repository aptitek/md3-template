import { describe, expect, it } from 'vitest';
import { analogClockMath } from '../../src/theme/analog-clock-math.ts';

describe('analog-clock-math domain module', () => {
  it('normalizes and formats 12h and 24h times accurately including midnight and noon', () => {
    expect(analogClockMath.normalizeTime({ hours: 25, minutes: 75 })).toEqual({
      hours: 1,
      minutes: 15,
    });
    expect(analogClockMath.normalizeTime({ hours: -1, minutes: -5 })).toEqual({
      hours: 23,
      minutes: 55,
    });
    expect(
      analogClockMath.formatClockTime({ hours: 0, minutes: 5 }, '12h')
    ).toBe('12:05 AM');
    expect(
      analogClockMath.formatClockTime({ hours: 12, minutes: 30 }, '12h')
    ).toBe('12:30 PM');
    expect(
      analogClockMath.formatClockTime({ hours: 15, minutes: 45 }, '12h')
    ).toBe('3:45 PM');
    expect(
      analogClockMath.formatClockTime({ hours: 9, minutes: 5 }, '24h')
    ).toBe('09:05');
  });

  it('computes modular durations, formats durations, and steps time forward/backward', () => {
    expect(
      analogClockMath.computeDurationMinutes(
        { hours: 9, minutes: 30 },
        { hours: 12, minutes: 15 }
      )
    ).toBe(165);
    expect(
      analogClockMath.computeDurationMinutes(
        { hours: 22, minutes: 0 },
        { hours: 1, minutes: 30 }
      )
    ).toBe(210);
    expect(analogClockMath.formatDuration(45)).toBe('45m');
    expect(analogClockMath.formatDuration(120)).toBe('2h');
    expect(analogClockMath.formatDuration(165)).toBe('2h 45m');
    expect(analogClockMath.formatDuration(-10)).toBe('0m');

    expect(analogClockMath.stepTime({ hours: 23, minutes: 55 }, 10)).toEqual({
      hours: 0,
      minutes: 5,
    });
    expect(analogClockMath.stepTime({ hours: 0, minutes: 5 }, -10)).toEqual({
      hours: 23,
      minutes: 55,
    });
  });

  it('computes hand angles, polar coordinates, 12-sided cookie path, wavy arc, and period sectors', () => {
    expect(analogClockMath.timeToAngles({ hours: 3, minutes: 30 })).toEqual({
      hourDeg: 105,
      minuteDeg: 180,
    });
    expect(analogClockMath.polarPoint(0, 100)).toEqual({ x: 120, y: 20 });
    expect(analogClockMath.polarPoint(90, 100)).toEqual({ x: 220, y: 120 });

    const cookie = analogClockMath.buildCookiePath();
    expect(cookie.startsWith('M')).toBe(true);
    expect(cookie.endsWith(' Z')).toBe(true);

    const wave = analogClockMath.buildWavyArcPath(0, 90);
    expect(wave.startsWith('M')).toBe(true);
    expect(wave.split(' L').length).toBeGreaterThan(20);

    const fullWave = analogClockMath.buildWavyArcPath(30, 30);
    expect(fullWave.split(' L').length).toBeGreaterThan(100);

    const smallSector = analogClockMath.buildPeriodSectorPath(0, 90);
    expect(smallSector).toContain('A86 86 0 0 1');

    const largeSector = analogClockMath.buildPeriodSectorPath(0, 270);
    expect(largeSector).toContain('A86 86 0 1 1');

    const fullSector = analogClockMath.buildPeriodSectorPath(45, 45);
    expect(fullSector).toContain('A86 86 0 1 1 120 206');
    expect(analogClockMath.R_HOUR).toBe(52);
    expect(analogClockMath.WAVE_R).toBe(108);
    expect(analogClockMath.R_MINUTE).toBe(79);
  });

  it('converts pointer coordinates to angles and snaps hours/minutes preserving AM/PM', () => {
    expect(Math.round(analogClockMath.pointToAngleDeg(0, -50))).toBe(0);
    expect(Math.round(analogClockMath.pointToAngleDeg(50, 0))).toBe(90);
    expect(Math.round(analogClockMath.pointToAngleDeg(0, 50))).toBe(180);
    expect(Math.round(analogClockMath.pointToAngleDeg(-50, 0))).toBe(270);

    expect(
      analogClockMath.applyHourFromAngle(90, { hours: 5, minutes: 20 })
    ).toEqual({ hours: 3, minutes: 20 });
    expect(
      analogClockMath.applyHourFromAngle(90, { hours: 14, minutes: 20 })
    ).toEqual({ hours: 15, minutes: 20 });

    // 24h rollover across 12 o'clock respects CW vs CCW drag direction for hours
    expect(
      analogClockMath.applyHourFromAngle(0, { hours: 11, minutes: 0 })
    ).toEqual({ hours: 12, minutes: 0 });
    expect(
      analogClockMath.applyHourFromAngle(0, { hours: 23, minutes: 0 })
    ).toEqual({ hours: 0, minutes: 0 });
    expect(
      analogClockMath.applyHourFromAngle(330, { hours: 12, minutes: 0 })
    ).toEqual({ hours: 11, minutes: 0 });
    expect(
      analogClockMath.applyHourFromAngle(330, { hours: 0, minutes: 0 })
    ).toEqual({ hours: 23, minutes: 0 });

    expect(
      analogClockMath.applyMinuteFromAngle(93, { hours: 10, minutes: 0 }, 5)
    ).toEqual({ hours: 10, minutes: 15 });
    expect(
      analogClockMath.applyMinuteFromAngle(180, { hours: 10, minutes: 0 }, 0)
    ).toEqual({ hours: 10, minutes: 30 });

    // Multi-turn minute rollover across 12 o'clock increments/decrements hours across 12 and 24
    expect(
      analogClockMath.applyMinuteFromAngle(30, { hours: 11, minutes: 55 }, 5)
    ).toEqual({ hours: 12, minutes: 5 });
    expect(
      analogClockMath.applyMinuteFromAngle(30, { hours: 23, minutes: 55 }, 5)
    ).toEqual({ hours: 0, minutes: 5 });
    expect(
      analogClockMath.applyMinuteFromAngle(330, { hours: 12, minutes: 5 }, 5)
    ).toEqual({ hours: 11, minutes: 55 });
    expect(
      analogClockMath.applyMinuteFromAngle(330, { hours: 0, minutes: 5 }, 5)
    ).toEqual({ hours: 23, minutes: 55 });
    expect(analogClockMath.periodHandlePos('start', 270, 270).deg).toBe(259);
  });
});
