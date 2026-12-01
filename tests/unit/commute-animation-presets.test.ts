import { describe, expect, it } from 'vitest';
import { COMMUTE_ANIMATION_PRESETS } from '../../src/theme/commute-animation-presets.ts';

describe('commute-animation-presets domain module', () => {
  it('defines walk-to-school/home path and bouncing walker presets without hardcoded hex colors', () => {
    expect(Object.keys(COMMUTE_ANIMATION_PRESETS)).toEqual([
      'commute-path',
      'commute-walker',
    ]);
    for (const svg of Object.values(COMMUTE_ANIMATION_PRESETS)) {
      expect(svg).toContain('<svg');
      expect(svg).toContain('aria-hidden="true"');
      expect(svg).not.toMatch(/#[0-9a-fA-F]{3,8}/);
    }
    expect(COMMUTE_ANIMATION_PRESETS['commute-path']).toContain(
      'anim_commute_road'
    );
    expect(COMMUTE_ANIMATION_PRESETS['commute-path']).toContain(
      'anim_footprints'
    );
    expect(COMMUTE_ANIMATION_PRESETS['commute-walker']).toContain(
      'anim_walker_puck'
    );
    expect(COMMUTE_ANIMATION_PRESETS['commute-walker']).toContain(
      'anim_walker_dust'
    );
  });
});
