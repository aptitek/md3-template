import { describe, expect, it } from 'vitest';
import { analogClockPeriod } from '../../src/theme/analog-clock-period.ts';

describe('analog-clock-period aligned handle decoupling', () => {
  it('fans start and end handles apart angularly and radially when aligned, and settles when separated', () => {
    const startAligned = analogClockPeriod.periodHandlePos('start', 270, 270);
    const endAligned = analogClockPeriod.periodHandlePos('end', 270, 270);
    expect(startAligned.deg).toBe(259);
    expect(endAligned.deg).toBe(281);
    expect(startAligned.r).toBe(109);
    expect(endAligned.r).toBe(112);

    const startFar = analogClockPeriod.periodHandlePos('start', 90, 210);
    const endFar = analogClockPeriod.periodHandlePos('end', 90, 210);
    expect(startFar.shiftDeg).toBe(0);
    expect(endFar.shiftDeg).toBe(0);
    expect(startFar.r).toBe(108);
    expect(endFar.r).toBe(108);
    expect(analogClockPeriod.buildPeriodSectorPath(0, 359.999)).toBe(
      'M120 34 A86 86 0 1 1 120 206 A86 86 0 1 1 120 34 Z'
    );
  });

  it('renders distinct inner glyphs and patches handle transforms and radii in place', () => {
    const sSvg = analogClockPeriod.periodMarkerSvg('start', [270, 270], true);
    const eSvg = analogClockPeriod.periodMarkerSvg('end', [270, 270], false);
    expect(sSvg).toContain('analog_clock_marker_glyph_start');
    expect(sSvg).toContain('cy="11"');
    expect(sSvg).toContain('r="2.4"');
    expect(sSvg).toContain('data-selected="true"');
    expect(eSvg).toContain('analog_clock_marker_glyph_end');
    expect(eSvg).toContain('cy="8"');
    expect(eSvg).toContain('r="3.2"');
    expect(eSvg).toContain('data-selected="false"');
    expect(sSvg).toContain('rotate(259deg)');
    expect(eSvg).toContain('rotate(281deg)');

    const attrs = new Map<string, string>();
    const host = {
      querySelector: (sel: string) => ({
        setAttribute: (k: string, v: string) => {
          attrs.set(`${sel}:${k}`, v);
        },
      }),
    };
    analogClockPeriod.patchPeriodHandles(host, [270, 270], {
      angles: { start: 270, end: 270 },
      selected: 'period-start',
    });
    expect(attrs.get('.analog_clock_period_handle_start:style')).toBe(
      'transform:rotate(259deg)'
    );
    expect(attrs.get('.analog_clock_period_handle_start:data-selected')).toBe(
      'true'
    );
    expect(attrs.get('.analog_clock_period_handle_end:style')).toBe(
      'transform:rotate(281deg)'
    );
    expect(attrs.get('.analog_clock_period_handle_end:data-selected')).toBe(
      'false'
    );
    expect(attrs.get('.analog_clock_marker_start:cy')).toBe('11');
    expect(attrs.get('.analog_clock_marker_glyph_start:cy')).toBe('11');
    expect(attrs.get('.analog_clock_marker_end:cy')).toBe('8');
    expect(attrs.get('.analog_clock_marker_glyph_end:cy')).toBe('8');
    analogClockPeriod.patchPeriodHandles({}, [270, 270], {
      angles: { start: 270, end: 270 },
      selected: 'period-end',
    });
  });
});
