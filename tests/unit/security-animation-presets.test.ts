import { describe, expect, it } from 'vitest';
import { SECURITY_ANIMATION_PRESETS } from '../../src/theme/security-animation-presets.ts';

describe('security-animation-presets domain module', () => {
  it('defines restricted-access vault track and animated shackle padlock presets without hardcoded hex colors', () => {
    expect(Object.keys(SECURITY_ANIMATION_PRESETS)).toEqual([
      'security-vault',
      'security-padlock',
    ]);
    for (const svg of Object.values(SECURITY_ANIMATION_PRESETS)) {
      expect(svg).toContain('<svg');
      expect(svg).toContain('aria-hidden="true"');
      expect(svg).not.toMatch(/#[0-9a-fA-F]{3,8}/);
    }
    expect(SECURITY_ANIMATION_PRESETS['security-vault']).toContain(
      'anim_vault_shield'
    );
    expect(SECURITY_ANIMATION_PRESETS['security-vault']).toContain(
      'anim_vault_scan'
    );
    expect(SECURITY_ANIMATION_PRESETS['security-padlock']).toContain(
      'anim_padlock_shackle'
    );
    expect(SECURITY_ANIMATION_PRESETS['security-padlock']).toContain(
      'anim_padlock_keyhole'
    );
  });
});
