import './index.css';

// Components & Strategic Error Boundaries
export { Accordeon } from './components/atoms/accordeon';
export type {
  AccordeonHost,
  AccordeonKeyEvent,
  AccordeonProps,
} from './components/atoms/accordeon';
export { HoldButton } from './components/atoms/hold-button';
export type {
  HoldButtonBorderWidth,
  HoldButtonEvent,
  HoldButtonHost,
  HoldButtonProps,
} from './components/atoms/hold-button';
export { HoloDecorator } from './components/atoms/holo-decorator';
export type {
  HoloCardHost,
  HoloDecoratorProps,
  HoloDecoratorType,
  HoloHost,
  HoloRect,
} from './components/atoms/holo-decorator';
export { MapPin } from './components/atoms/map-pin';
export type {
  MapPinAlignment,
  MapPinAnchor,
  MapPinEvent,
  MapPinHost,
  MapPinProps,
} from './components/atoms/map-pin';
export { Switch } from './components/atoms/switch';
export type {
  SwitchHost,
  SwitchIconsMode,
  SwitchProps,
  SwitchShadowRoot,
} from './components/atoms/switch';
export {
  ErrorBoundaryView,
  resolveErrorInfo,
  StrategicSectionBoundary,
} from './components/organisms/error-boundary';
export type {
  ErrorBoundaryViewProps,
  ErrorInfo,
  ErrorSeverity,
  StrategicBoundaryId,
  StrategicSectionBoundaryProps,
} from './components/organisms/error-boundary';

// Internationalization (i18n)
export {
  DEFAULT_LOCALE,
  isSupportedLocale,
  resolveLocale,
  SUPPORTED_LOCALES,
} from './i18n/locales';
export type { Locale } from './i18n/locales';
export { A11Y_STRINGS, i18n, resolveA11yString } from './i18n/strings';
export type { A11yDictionary, A11yStringKey } from './i18n/strings';

// Multi-Theme Engine
export {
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
} from './theme/theme-engine';

// Material Design 3, Solarized & Debug Neon Design Tokens
export {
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
} from './tokens/md3';
export type {
  DebugNeonColorHex,
  HexPalette,
  SemanticColorToken,
  SolarizedColorHex,
  ThemeDefinition,
  ThemeInput,
  ThemeMode,
  ThemeName,
  ThemeSemanticPalette,
  ThemeTargetElement,
} from './tokens/md3';
