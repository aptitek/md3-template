import { describe, expect, it } from 'vitest';
import { LANGUAGE_ANIMATION_PRESETS } from '../../src/theme/language-animation-presets.ts';

describe('language-animation-presets domain module', () => {
  it('defines UK/France map, flags, flying plane, and flag orb SVG presets without hardcoded hex colors', () => {
    expect(Object.keys(LANGUAGE_ANIMATION_PRESETS)).toEqual([
      'channel-map',
      'channel-flags',
      'channel-plane',
      'locale-flag-orb',
    ]);
    for (const svg of Object.values(LANGUAGE_ANIMATION_PRESETS)) {
      expect(svg).toContain('<svg');
      expect(svg).toContain('aria-hidden="true"');
      expect(svg).not.toMatch(/#[0-9a-fA-F]{3,8}/);
    }
    expect(LANGUAGE_ANIMATION_PRESETS['channel-map']).toContain('anim_land_uk');
    expect(LANGUAGE_ANIMATION_PRESETS['channel-map']).toContain('anim_land_fr');
    expect(LANGUAGE_ANIMATION_PRESETS['channel-map']).toContain(
      'anim_flight_dash'
    );
    expect(LANGUAGE_ANIMATION_PRESETS['channel-flags']).toContain(
      'anim_flag_uk_side'
    );
    expect(LANGUAGE_ANIMATION_PRESETS['channel-flags']).toContain(
      'anim_flag_fr_side'
    );
    expect(LANGUAGE_ANIMATION_PRESETS['channel-plane']).toContain(
      'anim_plane_body'
    );
    expect(LANGUAGE_ANIMATION_PRESETS['channel-plane']).toContain(
      'anim_plane_trail'
    );
    expect(LANGUAGE_ANIMATION_PRESETS['locale-flag-orb']).toContain(
      'anim_orb_uk'
    );
    expect(LANGUAGE_ANIMATION_PRESETS['locale-flag-orb']).toContain(
      'anim_orb_fr'
    );
    expect(LANGUAGE_ANIMATION_PRESETS['channel-map']).toContain('M16.2 2.6L');
  });
});
