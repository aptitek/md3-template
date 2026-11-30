import './index.css';

// Components & Strategic Error Boundaries
export {
  Accordeon,
  type AccordeonHost,
  type AccordeonKeyEvent,
  type AccordeonMode,
  type AccordeonProps,
} from './components/atoms/accordeon';
export { accordeonSpatial } from './theme/accordeon-spatial';
export {
  easeOutCubic,
  getAccordeonMeshController,
  mountAccordeonMeshCanvas,
  resolveEffectiveAccordeonMode,
  stepMeshProgress,
  syncAccordeonMeshHost,
  type MeshAnimationSnapshot,
  type MeshHostController,
} from './theme/accordeon-mesh';
export {
  createAccordeonMeshRenderer,
  type MeshRendererInstance,
  type MeshRendererOptions,
} from './theme/accordeon-webgl';
export {
  ACCORDEON_SHADERS,
  computeMeshMatrices,
  createAccordeonPlaneGeometry,
  DEFAULT_MESH_PALETTE,
  isMeshWebGLSupported,
  measureMeshCanvas,
  resolveMeshThemePalette,
  type MeshCanvasHost,
  type MeshGlContext,
  type MeshThemePalette,
} from './theme/accordeon-shaders';
export {
  HoldButton,
  type HoldButtonBase,
  type HoldButtonBorderWidth,
  type HoldButtonEvent,
  type HoldButtonHost,
  type HoldButtonProps,
} from './components/atoms/hold-button';
export { resolveHoldBorderPx } from './theme/hold-button-shadow';
export { syncHoldButtonShadowBase } from './theme/hold-button-shadow';
export {
  HoloDecorator,
  type HoloCardHost,
  type HoloDecoratorProps,
  type HoloDecoratorType,
  type HoloHost,
  type HoloRect,
} from './components/atoms/holo-decorator';
export {
  MapPin,
  type MapPinAlignment,
  type MapPinAnchor,
  type MapPinEvent,
  type MapPinGroundEffects,
  type MapPinHost,
  type MapPinInteraction,
  type MapPinOrientation,
  type MapPinProps,
} from './components/atoms/map-pin';
export {
  formatMapPinAlignment,
  hasMapPinCoordinates,
  hasMapPinGround,
  hasMapPinRadar,
  hasMapPinShadow,
  isMapPinActivationKey,
  isMapPinInteractive,
  resolveMapPinClasses,
  resolveMapPinColor,
  resolveMapPinCustomAria,
  resolveMapPinIconName,
} from './theme/map-pin-spatial';
export {
  Switch,
  type SwitchHandleBase,
  type SwitchHost,
  type SwitchIconsMode,
  type SwitchInteraction,
  type SwitchProps,
  type SwitchShadowRoot,
} from './components/atoms/switch';
export { VerticalAppBar } from './components/molecules/vertical-app-bar';
export type { VerticalAppBarProps } from './components/molecules/vertical-app-bar';
export {
  verticalAppBarShadow,
  type ScrollEnvironment,
  type VerticalAppBarBaseNode,
  type VerticalAppBarChildHost,
  type VerticalAppBarHost,
  type VerticalAppBarShadowRoot,
} from './theme/vertical-app-bar-shadow';
export {
  verticalAppBarState,
  type VerticalAppBarItem,
  type VerticalAppBarMode,
  type VerticalAppBarRailCtx,
  type VerticalAppBarSide,
  type VerticalAppBarSpec,
} from './theme/vertical-app-bar-state';
export {
  ErrorBoundaryView,
  resolveErrorInfo,
  StrategicSectionBoundary,
  type ErrorBoundaryViewProps,
  type ErrorInfo,
  type ErrorSeverity,
  type StrategicBoundaryId,
  type StrategicSectionBoundaryProps,
} from './components/organisms/error-boundary';

// Internationalization (i18n)
export { DEFAULT_LOCALE, isSupportedLocale } from './i18n/locales';
export { resolveLocale, SUPPORTED_LOCALES, type Locale } from './i18n/locales';
export { A11Y_STRINGS, i18n, resolveA11yString } from './i18n/strings';
export type { A11yDictionary, A11yStringKey } from './i18n/strings';

// Multi-Theme Engine
export { applyTheme, debugTheme, defineTheme } from './theme/theme-engine';
export { getThemeDefinition, getThemePaletteHexes } from './theme/theme-engine';
export { resolveThemeMode, resolveThemeName } from './theme/theme-engine';
export { solarizedTheme, THEMES } from './theme/theme-engine';
export { toThemeCssVariables } from './theme/theme-engine';

// Material Design 3, Solarized & Debug Neon Design Tokens
export { debugNeonPalette, DEFAULT_THEME } from './tokens/md3';
export { DEFAULT_THEME_MODE, md3Breakpoints, md3Recipes } from './tokens/md3';
export { md3SemanticTokens, md3Tokens, solarizedPalette } from './tokens/md3';
export { STANDARD_SEMANTIC_TOKENS, THEME_MODES } from './tokens/md3';
export { THEME_NAMES, type DebugNeonColorHex } from './tokens/md3';
export type { HexPalette, SemanticColorToken } from './tokens/md3';
export type { SolarizedColorHex, ThemeDefinition } from './tokens/md3';
export type { ThemeInput, ThemeMode, ThemeName } from './tokens/md3';
export type { ThemeSemanticPalette, ThemeTargetElement } from './tokens/md3';
