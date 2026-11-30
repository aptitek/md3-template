/**
 * Material Design 3 Design System Tokens & Theme-Agnostic Semantic Variable Bridges
 *
 * Defines canonical palettes (Solarized 16 and Bright Neon Debug), standard MD3 + severity
 * semantic token names, and theme-agnostic CSS variable bridges (`var(--theme-*)`) so that
 * components are never hardcoded to a single theme palette.
 */

export const solarizedPalette = {
  base03: '#002b36',
  base02: '#073642',
  base01: '#586e75',
  base00: '#657b83',
  base0: '#839496',
  base1: '#93a1a1',
  base2: '#eee8d5',
  base3: '#fdf6e3',
  yellow: '#b58900',
  orange: '#cb4b16',
  red: '#dc322f',
  magenta: '#d33682',
  violet: '#6c71c4',
  blue: '#268bd2',
  cyan: '#2aa198',
  green: '#859900',
} as const;

export const debugNeonPalette = {
  neonVoid: '#0a001a',
  neonAbyss: '#140033',
  neonIndigo: '#1f004d',
  neonViolet: '#2d006b',
  neonLime: '#39ff14',
  neonCyan: '#00f5ff',
  neonYellow: '#fff01f',
  neonMagenta: '#ff2a85',
  neonOrange: '#ff5f1f',
  neonPink: '#ff66cc',
  neonAqua: '#00ffcc',
  neonLaser: '#ccff00',
} as const;

export type SolarizedColorHex =
  (typeof solarizedPalette)[keyof typeof solarizedPalette];
export type DebugNeonColorHex =
  (typeof debugNeonPalette)[keyof typeof debugNeonPalette];

export const THEME_NAMES = ['solarized', 'debug'] as const;
export type ThemeName = (typeof THEME_NAMES)[number];
export const THEME_MODES = ['light', 'dark'] as const;
export type ThemeMode = (typeof THEME_MODES)[number];
export const DEFAULT_THEME: ThemeName = 'solarized';
export const DEFAULT_THEME_MODE: ThemeMode = 'light';
export type HexPalette = Readonly<Record<string, string>>;

export const md3Tokens = {
  radii: {
    none: { value: '0px' },
    extraSmall: { value: '4px' },
    small: { value: '8px' },
    medium: { value: '12px' },
    large: { value: '16px' },
    extraLarge: { value: '28px' },
    full: { value: '9999px' },
  },
  borders: {
    none: { value: 'none' },
    thin: { value: '1px solid' },
    thick: { value: '2px solid' },
  },
  borderWidths: {
    none: { value: '0px' },
    thin: { value: '1px' },
    thick: { value: '2px' },
  },
  spacing: {
    '0': { value: '0px' },
    '1': { value: '4px' },
    '2': { value: '8px' },
    '3': { value: '12px' },
    '4': { value: '16px' },
    '5': { value: '20px' },
    '6': { value: '24px' },
    '8': { value: '32px' },
    '10': { value: '40px' },
    '12': { value: '48px' },
    '16': { value: '64px' },
  },
  fontSizes: {
    md: { value: '1rem' },
    lg: { value: '1.25rem' },
    xl: { value: '1.5rem' },
  },
  durations: {
    short1: { value: '50ms' },
    short2: { value: '100ms' },
    short3: { value: '150ms' },
    short4: { value: '200ms' },
    medium1: { value: '250ms' },
    medium2: { value: '300ms' },
    medium3: { value: '350ms' },
    medium4: { value: '400ms' },
    long1: { value: '450ms' },
    long2: { value: '500ms' },
  },
  easings: {
    standard: { value: 'cubic-bezier(0.2, 0, 0, 1)' },
    standardAccelerate: { value: 'cubic-bezier(0.3, 0, 1, 1)' },
    standardDecelerate: { value: 'cubic-bezier(0, 0, 0, 1)' },
    emphasizedAccelerate: { value: 'cubic-bezier(0.3, 0, 0.8, 0.15)' },
    emphasizedDecelerate: { value: 'cubic-bezier(0.05, 0.7, 0.1, 1)' },
  },
} as const;

function bridgeToken(kebab: string) {
  const v = `var(--theme-${kebab})`;
  return { value: { base: v, _light: v, _dark: v } } as const;
}

export const md3SemanticTokens = {
  colors: {
    primary: bridgeToken('primary'),
    onPrimary: bridgeToken('on-primary'),
    primaryContainer: bridgeToken('primary-container'),
    onPrimaryContainer: bridgeToken('on-primary-container'),
    secondary: bridgeToken('secondary'),
    onSecondary: bridgeToken('on-secondary'),
    secondaryContainer: bridgeToken('secondary-container'),
    onSecondaryContainer: bridgeToken('on-secondary-container'),
    tertiary: bridgeToken('tertiary'),
    onTertiary: bridgeToken('on-tertiary'),
    tertiaryContainer: bridgeToken('tertiary-container'),
    onTertiaryContainer: bridgeToken('on-tertiary-container'),
    error: bridgeToken('error'),
    onError: bridgeToken('on-error'),
    errorContainer: bridgeToken('error-container'),
    onErrorContainer: bridgeToken('on-error-container'),
    warning: bridgeToken('warning'),
    onWarning: bridgeToken('on-warning'),
    warningContainer: bridgeToken('warning-container'),
    onWarningContainer: bridgeToken('on-warning-container'),
    info: bridgeToken('info'),
    onInfo: bridgeToken('on-info'),
    infoContainer: bridgeToken('info-container'),
    onInfoContainer: bridgeToken('on-info-container'),
    surface: bridgeToken('surface'),
    onSurface: bridgeToken('on-surface'),
    surfaceVariant: bridgeToken('surface-variant'),
    onSurfaceVariant: bridgeToken('on-surface-variant'),
    surfaceDim: bridgeToken('surface-dim'),
    surfaceBright: bridgeToken('surface-bright'),
    surfaceContainerLowest: bridgeToken('surface-container-lowest'),
    surfaceContainerLow: bridgeToken('surface-container-low'),
    surfaceContainer: bridgeToken('surface-container'),
    surfaceContainerHigh: bridgeToken('surface-container-high'),
    surfaceContainerHighest: bridgeToken('surface-container-highest'),
    outline: bridgeToken('outline'),
    outlineVariant: bridgeToken('outline-variant'),
    shadow: bridgeToken('shadow'),
    scrim: bridgeToken('scrim'),
    inverseSurface: bridgeToken('inverse-surface'),
    inverseOnSurface: bridgeToken('inverse-on-surface'),
    inversePrimary: bridgeToken('inverse-primary'),
    background: bridgeToken('background'),
    onBackground: bridgeToken('on-background'),
    surfaceTint: bridgeToken('surface-tint'),
  },
  shadows: {
    elevation1: { value: '0px 1px 2px 0px var(--colors-shadow)' },
    elevation2: { value: '0px 2px 6px 2px var(--colors-shadow)' },
    elevation3: { value: '0px 4px 8px 3px var(--colors-shadow)' },
  },
} as const;

export const STANDARD_SEMANTIC_TOKENS: readonly string[] = Object.keys(
  md3SemanticTokens.colors
);
export type SemanticColorToken = keyof typeof md3SemanticTokens.colors;
export type ThemeSemanticPalette<T = string> = Readonly<
  Record<SemanticColorToken, T>
>;
export interface ThemeTargetElement {
  setAttribute(name: string, value: string): void;
  readonly style: { setProperty(property: string, value: string): void };
}
export interface ThemeDefinition<TColor extends string = string> {
  readonly name: string;
  readonly label: string;
  readonly palette: Readonly<Record<string, TColor>>;
  readonly modes: Readonly<Record<ThemeMode, ThemeSemanticPalette<TColor>>>;
}
export type ThemeInput = ThemeName | ThemeDefinition;

export const md3Breakpoints = {
  sm: '600px',
  md: '840px',
  lg: '1200px',
  xl: '1600px',
} as const;

export const md3Recipes = {
  surfaceCard: {
    className: 'md3-surface-card',
    description:
      'Material Design 3 Surface Container Card with active theme token inheritance',
    base: {
      display: 'flex',
      flexDirection: 'column',
      bg: 'surfaceContainer',
      color: 'onSurface',
      borderRadius: 'large',
      boxShadow: 'elevation1',
      transitionDuration: 'medium1',
      transitionTimingFunction: 'standard',
      '--m3e-card-container-color': 'inherit',
      '--m3e-card-text-color': 'currentColor',
      '--m3e-filled-card-container-color': 'inherit',
      '--m3e-filled-card-text-color': 'currentColor',
    },
    variants: {
      size: {
        sm: { padding: '3', gap: '2' },
        md: { padding: '6', gap: '4' },
        lg: { padding: '8', gap: '4' },
      },
    },
    defaultVariants: {
      size: 'lg',
    },
  },
} as const;
