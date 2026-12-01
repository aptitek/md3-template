import { describe, expect, it } from 'vitest';
import { TIME_ANIMATION_PRESETS } from '../../src/theme/time-animation-presets.ts';

describe('time-animation-presets domain module', () => {
  it('defines 12h/24h time dial track and sweeping clock handle presets without hardcoded hex colors', () => {
    expect(Object.keys(TIME_ANIMATION_PRESETS)).toEqual([
      'time-dial',
      'time-clock',
      'ampm-dial',
      'ampm-orb',
    ]);
    for (const svg of Object.values(TIME_ANIMATION_PRESETS)) {
      expect(svg).toContain('<svg');
      expect(svg).toContain('aria-hidden="true"');
      expect(svg).not.toMatch(/#[0-9a-fA-F]{3,8}/);
    }
    expect(TIME_ANIMATION_PRESETS['time-dial']).toContain('anim_dial_ampm');
    expect(TIME_ANIMATION_PRESETS['time-dial']).toContain('anim_dial_24h');
    expect(TIME_ANIMATION_PRESETS['time-clock']).toContain('anim_clock_12');
    expect(TIME_ANIMATION_PRESETS['time-clock']).toContain('anim_clock_24');
    expect(TIME_ANIMATION_PRESETS['time-clock']).toContain('anim_clock_minute');
    expect(TIME_ANIMATION_PRESETS['ampm-dial']).toContain('anim_ampm_am');
    expect(TIME_ANIMATION_PRESETS['ampm-dial']).toContain('anim_ampm_pm');
    expect(TIME_ANIMATION_PRESETS['ampm-orb']).toContain('anim_ampm_sun');
    expect(TIME_ANIMATION_PRESETS['ampm-orb']).toContain('anim_ampm_moon');
  });
});
