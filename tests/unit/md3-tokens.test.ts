import { readFileSync } from 'node:fs';
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { token } from 'styled-system/tokens';
import pandaConfig from '../../panda.config.ts';
import { STANDARD_SEMANTIC_COLOR_TOKENS } from '../../scripts/eslint/ast-helpers.ts';
import { m3TokensPlugin } from '../../scripts/eslint/m3-tokens-plugin.ts';
import {
  applyTheme,
  debugTheme,
  defineTheme,
  getThemeDefinition,
  getThemePaletteHexes,
  resolveThemeMode,
  resolveThemeName,
  solarizedTheme,
  THEMES,
  toThemeCssVariables,
} from '../../src/theme/theme-engine.ts';
import {
  debugNeonPalette,
  DEFAULT_THEME,
  DEFAULT_THEME_MODE,
  md3Breakpoints,
  md3Recipes,
  md3SemanticTokens,
  md3Tokens,
  solarizedPalette,
  STANDARD_SEMANTIC_TOKENS,
  THEME_MODES,
  THEME_NAMES,
} from '../../src/tokens/md3.ts';

describe('MD3 Design Tokens, Orthogonal Multi-Theme Engine & Exhaustive Theme Enforcement', () => {
  const eslint = new ESLint({ overrideConfigFile: 'eslint.config.js' });

  it('exports all 6 MD3 token, color pairing, and exhaustive theme rules in m3TokensPlugin', () => {
    expect(Object.keys(m3TokensPlugin.rules ?? {})).toEqual([
      'no-hardcoded-colors',
      'enforce-color-pairing',
      'enforce-motion-tokens',
      'enforce-shape-tokens',
      'enforce-typography-tokens',
      'enforce-exhaustive-themes',
    ]);
  });

  it('defines standard MD3 radii, spacing, durations, breakpoints, and easings synchronized with theme.css', () => {
    const themeCss = readFileSync('src/theme/theme.css', 'utf-8');
    expect(md3Tokens.radii.small.value).toBe('8px');
    expect(md3Tokens.radii.medium.value).toBe('12px');
    expect(md3Tokens.radii.large.value).toBe('16px');
    expect(md3Tokens.radii.extraLarge.value).toBe('28px');
    expect(md3Tokens.radii.full.value).toBe('9999px');
    expect(md3Tokens.spacing['4'].value).toBe('16px');
    expect(md3Tokens.durations.short3.value).toBe('150ms');
    expect(md3Tokens.durations.medium1.value).toBe('250ms');
    expect(md3Tokens.easings.standard.value).toContain('cubic-bezier');
    expect(md3Breakpoints.md).toBe('840px');

    expect(themeCss).toContain('--radius-sm: 8px;');
    expect(themeCss).toContain('--radius-md: 12px;');
    expect(themeCss).toContain('--motion-fast: 150ms;');
    expect(themeCss).toContain('--colors-base3: #fdf6e3;');
    expect(themeCss).toContain('--colors-neon-lime: #39ff14;');
    expect(themeCss).toContain('--theme-background: var(--colors-base3);');
    expect(themeCss).toContain('--theme-background: var(--colors-neon-void);');
  });

  it('separates theme identity (solarized, debug) from color mode (light, dark) with theme-agnostic CSS variable bridges', () => {
    expect(THEME_NAMES).toEqual(['solarized', 'debug']);
    expect(THEME_MODES).toEqual(['light', 'dark']);
    expect(DEFAULT_THEME).toBe('solarized');
    expect(DEFAULT_THEME_MODE).toBe('light');
    expect(Object.keys(solarizedPalette)).toHaveLength(16);
    expect(Object.keys(debugNeonPalette)).toHaveLength(12);
    expect([...STANDARD_SEMANTIC_TOKENS].toSorted()).toEqual(
      [...STANDARD_SEMANTIC_COLOR_TOKENS].toSorted()
    );
    expect(md3SemanticTokens.colors.primary.value).toEqual({
      base: 'var(--theme-primary)',
      _light: 'var(--theme-primary)',
      _dark: 'var(--theme-primary)',
    });
    expect('_debug' in md3SemanticTokens.colors.primary.value).toBe(false);
    expect(md3SemanticTokens.shadows.elevation1.value).toContain(
      'var(--colors-shadow)'
    );
    expect(md3Recipes.surfaceCard.defaultVariants.size).toBe('lg');
  });

  it('provides a pure multi-theme engine (solarizedTheme, debugTheme, defineTheme, applyTheme) with zero palette cross-contamination', () => {
    expect(resolveThemeName('debug')).toBe('debug');
    expect(resolveThemeName('solarized')).toBe('solarized');
    expect(resolveThemeName('unknown')).toBe('solarized');
    expect(resolveThemeMode('dark')).toBe('dark');
    expect(resolveThemeMode('light')).toBe('light');
    expect(resolveThemeMode('invalid')).toBe('light');

    expect(getThemeDefinition('solarized')).toBe(solarizedTheme);
    expect(getThemeDefinition('debug')).toBe(debugTheme);
    expect(getThemeDefinition(debugTheme)).toBe(debugTheme);
    expect(THEMES.solarized.label).toBe('Solarized');
    expect(THEMES.debug.label).toBe('Debug Neon');

    const solarizedHexes = new Set(getThemePaletteHexes('solarized'));
    const debugHexes = new Set(getThemePaletteHexes('debug'));
    expect(solarizedHexes.size).toBe(16);
    expect(debugHexes.size).toBe(12);
    for (const hex of debugHexes) {
      expect(solarizedHexes.has(hex)).toBe(false);
    }

    for (const mode of THEME_MODES) {
      for (const tokenKey of STANDARD_SEMANTIC_COLOR_TOKENS) {
        const solVal =
          solarizedTheme.modes[mode][
            tokenKey as keyof typeof solarizedTheme.modes.light
          ];
        const dbgVal =
          debugTheme.modes[mode][
            tokenKey as keyof typeof debugTheme.modes.light
          ];
        expect(solarizedHexes.has(solVal)).toBe(true);
        expect(debugHexes.has(dbgVal)).toBe(true);
      }
    }

    const debugLightVars = toThemeCssVariables('debug');
    const debugDarkVars = toThemeCssVariables('debug', 'dark');
    expect(debugLightVars['--theme-background']).toBe(
      debugNeonPalette.neonYellow
    );
    expect(debugLightVars['--theme-on-primary-container']).toBe(
      debugNeonPalette.neonVoid
    );
    expect(debugDarkVars['--theme-background']).toBe(debugNeonPalette.neonVoid);
    expect(debugDarkVars['--theme-primary']).toBe(debugNeonPalette.neonLime);

    const attrs: Record<string, string> = {};
    const props: Record<string, string> = {};
    const mockTarget = {
      setAttribute(name: string, value: string) {
        attrs[name] = value;
      },
      style: {
        setProperty(property: string, value: string) {
          props[property] = value;
        },
      },
    };

    const customTheme = defineTheme({
      name: 'custom-neon',
      label: 'Custom Neon',
      palette: debugNeonPalette,
      modes: debugTheme.modes,
    });
    const appliedDefault = applyTheme(mockTarget, 'solarized');
    expect(attrs['data-theme']).toBe('solarized');
    expect(attrs['data-color-mode']).toBe('light');
    expect(props['color-scheme']).toBe('light');
    expect(appliedDefault['--theme-background']).toBe(solarizedPalette.base3);

    const appliedCustomDark = applyTheme(mockTarget, customTheme, 'dark');
    expect(attrs['data-theme']).toBe('custom-neon');
    expect(attrs['data-color-mode']).toBe('dark');
    expect(props['color-scheme']).toBe('dark');
    expect(props['--theme-primary']).toBe(debugNeonPalette.neonLime);
    expect(appliedCustomDark['--theme-surface']).toBe(
      debugNeonPalette.neonAbyss
    );
  });

  it('enforces exhaustive theme tokens and canonical Solarized/Neon hex literals via ESLint in src/tokens/ and src/theme/', async () => {
    const validFileResults = await eslint.lintFiles([
      'src/tokens/md3.ts',
      'src/theme/theme-engine.ts',
    ]);
    expect(validFileResults.flatMap((r) => r.messages)).toEqual([]);

    const incompleteTokensCode = `
export const solarizedPalette = {
  base03: '#ffffff',
} as const;
export const md3SemanticTokens = {
  colors: {
    primary: {
      value: {
        base: solarizedPalette.base03,
        _light: solarizedPalette.base03,
      },
    },
  },
} as const;
export const badTheme = defineTheme({
  name: 'bad',
  label: 'Bad',
  palette: solarizedPalette,
  modes: {
    light: {
      primary: solarizedPalette.base03,
    },
  },
});
`;
    const badResults = await eslint.lintText(incompleteTokensCode, {
      filePath: 'src/tokens/bad-tokens.ts',
    });
    const messages = badResults[0]?.messages.map((m) => m.message) ?? [];
    expect(
      messages.some((m) =>
        m.includes("Hardcoded color '#ffffff' is prohibited")
      )
    ).toBe(true);
    expect(
      messages.some((m) =>
        m.includes('is not exhaustive over standard semantic tokens')
      )
    ).toBe(true);
    expect(
      messages.some((m) =>
        m.includes(
          "Semantic color token or theme mode 'primary' must exhaustively define all required conditions"
        )
      )
    ).toBe(true);
    expect(
      messages.some((m) =>
        m.includes(
          "Semantic color token or theme mode 'dark' must exhaustively define all required conditions"
        )
      )
    ).toBe(true);
  });

  it('purges @pandacss/preset-panda, removes debug condition, and bans default Tailwind palette tokens', () => {
    expect(pandaConfig.presets).toEqual(['@pandacss/preset-base']);
    expect(pandaConfig.strictTokens).toBe(true);
    expect(Object.keys(pandaConfig.conditions?.extend ?? {})).toEqual([
      'light',
      'dark',
    ]);
    expect(token('colors.primary')).toBe('var(--colors-primary)');
    expect(
      token.var('colors.emerald.500' as Parameters<typeof token.var>[0])
    ).toBeUndefined();
  });
});
