import { describe, expect, it } from 'vitest';
import { debugTheme, defineTheme } from '../../src/theme/debug-theme';
import { debugNeonPalette } from '../../src/tokens/md3';

describe('Debug Neon Theme Preset', () => {
  it('exposes canonical debug theme metadata and palette', () => {
    expect(debugTheme.name).toBe('debug');
    expect(debugTheme.label).toBe('Debug Neon');
    expect(debugTheme.palette).toBe(debugNeonPalette);
    expect(debugTheme.modes.light.background).toBe(debugNeonPalette.neonYellow);
    expect(debugTheme.modes.dark.background).toBe(debugNeonPalette.neonVoid);
  });

  it('returns the exact theme definition passed to defineTheme', () => {
    expect(defineTheme(debugTheme)).toBe(debugTheme);
  });
});
