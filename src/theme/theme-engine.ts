/**
 * Multi-Theme Engine (`solarized`, `debug`, and extensible custom themes)
 *
 * Separates Theme identity (`ThemeName`: 'solarized' | 'debug' | custom) from
 * Color Mode (`ThemeMode`: 'light' | 'dark'). Enforces at compile time that every
 * theme exhaustively defines all standard MD3 + severity tokens in both `light`
 * and `dark` modes using exclusively colors from that theme's own palette.
 */
import {
  DEFAULT_THEME_MODE,
  type HexPalette,
  debugNeonPalette as n,
  solarizedPalette as s,
  type ThemeDefinition,
  type ThemeInput,
  type ThemeMode,
  type ThemeName,
  type ThemeTargetElement,
} from '../tokens/md3.ts';

export const defineTheme = <const P extends HexPalette>(
  definition: ThemeDefinition<P[keyof P]> & { readonly palette: P }
): ThemeDefinition<P[keyof P]> & { readonly palette: P } => definition;

export const solarizedTheme = defineTheme({
  name: 'solarized',
  label: 'Solarized',
  palette: s,
  modes: {
    light: {
      primary: s.green,
      primaryContainer: s.base2,
      onPrimary: s.base03,
      onPrimaryContainer: s.base03,
      secondary: s.magenta,
      secondaryContainer: s.base2,
      onSecondary: s.base3,
      onSecondaryContainer: s.base02,
      tertiary: s.blue,
      tertiaryContainer: s.base2,
      onTertiary: s.base3,
      onTertiaryContainer: s.base02,
      error: s.red,
      errorContainer: s.base2,
      onError: s.base3,
      onErrorContainer: s.base03,
      warning: s.yellow,
      warningContainer: s.base2,
      onWarning: s.base03,
      onWarningContainer: s.base03,
      info: s.cyan,
      infoContainer: s.base2,
      onInfo: s.base03,
      onInfoContainer: s.base03,
      background: s.base3,
      onBackground: s.base02,
      surface: s.base2,
      onSurface: s.base02,
      surfaceVariant: s.base2,
      onSurfaceVariant: s.base02,
      surfaceDim: s.base2,
      surfaceBright: s.base3,
      surfaceContainerLowest: s.base3,
      surfaceContainerLow: s.base2,
      surfaceContainer: s.base2,
      surfaceContainerHigh: s.base2,
      surfaceContainerHighest: s.base2,
      outline: s.base01,
      outlineVariant: s.base00,
      shadow: s.base02,
      scrim: s.base03,
      inverseSurface: s.base02,
      inverseOnSurface: s.base3,
      inversePrimary: s.green,
      surfaceTint: s.green,
    },
    dark: {
      background: s.base03,
      onBackground: s.base3,
      surface: s.base02,
      onSurface: s.base3,
      surfaceVariant: s.base02,
      onSurfaceVariant: s.base1,
      surfaceDim: s.base03,
      surfaceBright: s.base02,
      surfaceContainerLowest: s.base03,
      surfaceContainerLow: s.base03,
      surfaceContainer: s.base02,
      surfaceContainerHigh: s.base02,
      surfaceContainerHighest: s.base02,
      outline: s.base1,
      outlineVariant: s.base0,
      shadow: s.base03,
      scrim: s.base03,
      inverseSurface: s.base2,
      inverseOnSurface: s.base02,
      inversePrimary: s.green,
      surfaceTint: s.green,
      infoContainer: s.base02,
      info: s.cyan,
      onInfoContainer: s.base3,
      onInfo: s.base03,
      warningContainer: s.base02,
      warning: s.yellow,
      onWarningContainer: s.base3,
      onWarning: s.base03,
      errorContainer: s.base02,
      error: s.red,
      onErrorContainer: s.base3,
      onError: s.base3,
      tertiaryContainer: s.base02,
      tertiary: s.blue,
      onTertiaryContainer: s.base3,
      onTertiary: s.base03,
      secondaryContainer: s.base02,
      secondary: s.magenta,
      onSecondaryContainer: s.base3,
      onSecondary: s.base3,
      primaryContainer: s.base02,
      primary: s.green,
      onPrimaryContainer: s.base3,
      onPrimary: s.base03,
    },
  },
});

export const debugTheme = defineTheme({
  name: 'debug',
  label: 'Debug Neon',
  palette: n,
  modes: {
    light: {
      primary: n.neonVoid,
      primaryContainer: n.neonLime,
      onPrimary: n.neonLime,
      onPrimaryContainer: n.neonVoid,
      secondary: n.neonAbyss,
      secondaryContainer: n.neonCyan,
      onSecondary: n.neonCyan,
      onSecondaryContainer: n.neonVoid,
      tertiary: n.neonIndigo,
      tertiaryContainer: n.neonAqua,
      onTertiary: n.neonYellow,
      onTertiaryContainer: n.neonVoid,
      error: n.neonVoid,
      errorContainer: n.neonLaser,
      onError: n.neonYellow,
      onErrorContainer: n.neonVoid,
      warning: n.neonAbyss,
      warningContainer: n.neonYellow,
      onWarning: n.neonYellow,
      onWarningContainer: n.neonVoid,
      info: n.neonVoid,
      infoContainer: n.neonCyan,
      onInfo: n.neonCyan,
      onInfoContainer: n.neonVoid,
      background: n.neonYellow,
      onBackground: n.neonVoid,
      surface: n.neonLaser,
      onSurface: n.neonVoid,
      surfaceVariant: n.neonAqua,
      onSurfaceVariant: n.neonAbyss,
      surfaceDim: n.neonCyan,
      surfaceBright: n.neonYellow,
      surfaceContainerLowest: n.neonYellow,
      surfaceContainerLow: n.neonLaser,
      surfaceContainer: n.neonAqua,
      surfaceContainerHigh: n.neonCyan,
      surfaceContainerHighest: n.neonLime,
      outline: n.neonVoid,
      outlineVariant: n.neonAbyss,
      shadow: n.neonVoid,
      scrim: n.neonVoid,
      inverseSurface: n.neonVoid,
      inverseOnSurface: n.neonYellow,
      inversePrimary: n.neonLime,
      surfaceTint: n.neonVoid,
    },
    dark: {
      background: n.neonVoid,
      onBackground: n.neonLime,
      surface: n.neonAbyss,
      onSurface: n.neonLime,
      surfaceVariant: n.neonIndigo,
      onSurfaceVariant: n.neonAqua,
      surfaceDim: n.neonVoid,
      surfaceBright: n.neonViolet,
      surfaceContainerLowest: n.neonVoid,
      surfaceContainerLow: n.neonAbyss,
      surfaceContainer: n.neonAbyss,
      surfaceContainerHigh: n.neonIndigo,
      surfaceContainerHighest: n.neonViolet,
      outline: n.neonCyan,
      outlineVariant: n.neonPink,
      shadow: n.neonVoid,
      scrim: n.neonVoid,
      inverseSurface: n.neonLime,
      inverseOnSurface: n.neonVoid,
      inversePrimary: n.neonMagenta,
      surfaceTint: n.neonLime,
      infoContainer: n.neonAbyss,
      info: n.neonCyan,
      onInfoContainer: n.neonCyan,
      onInfo: n.neonVoid,
      warningContainer: n.neonAbyss,
      warning: n.neonOrange,
      onWarningContainer: n.neonYellow,
      onWarning: n.neonVoid,
      errorContainer: n.neonAbyss,
      error: n.neonMagenta,
      onErrorContainer: n.neonMagenta,
      onError: n.neonVoid,
      tertiaryContainer: n.neonAbyss,
      tertiary: n.neonCyan,
      onTertiaryContainer: n.neonCyan,
      onTertiary: n.neonVoid,
      secondaryContainer: n.neonIndigo,
      secondary: n.neonPink,
      onSecondaryContainer: n.neonPink,
      onSecondary: n.neonVoid,
      primaryContainer: n.neonAbyss,
      primary: n.neonLime,
      onPrimaryContainer: n.neonLime,
      onPrimary: n.neonVoid,
    },
  },
});

export const THEMES = { solarized: solarizedTheme, debug: debugTheme } as const;
export const resolveThemeName = (v: string): ThemeName =>
  v === 'debug' ? 'debug' : 'solarized';
export const resolveThemeMode = (v: string): ThemeMode =>
  v === 'dark' ? 'dark' : 'light';
export const getThemeDefinition = (t: ThemeInput): ThemeDefinition =>
  typeof t === 'string' ? THEMES[t] : t;
export const getThemePaletteHexes = (t: ThemeInput): readonly string[] =>
  Object.values(getThemeDefinition(t).palette);

export const toThemeCssVariables = (
  theme: ThemeInput,
  mode: ThemeMode = DEFAULT_THEME_MODE
): Readonly<Record<string, string>> =>
  Object.fromEntries(
    Object.entries(getThemeDefinition(theme).modes[mode]).map(([k, v]) => [
      `--theme-${k.replaceAll(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`,
      v,
    ])
  );

export function applyTheme(
  target: ThemeTargetElement,
  theme: ThemeInput,
  mode: ThemeMode = DEFAULT_THEME_MODE
): Readonly<Record<string, string>> {
  const vars = toThemeCssVariables(theme, mode);
  target.setAttribute('data-theme', getThemeDefinition(theme).name);
  target.setAttribute('data-color-mode', mode);
  target.style.setProperty('color-scheme', mode);
  Object.entries(vars).map(([k, v]) => target.style.setProperty(k, v));
  return vars;
}
