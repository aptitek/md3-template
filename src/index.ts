import './index.css';

// Components & Strategic Error Boundaries
export { Accordeon, type AccordeonMode } from './components/atoms/accordeon';
export type {
  AccordeonHost,
  AccordeonProps,
} from './components/atoms/accordeon';
export type { AccordeonKeyEvent } from './components/atoms/accordeon';
export { accordeonSpatial } from './theme/accordeon-spatial';
export { easeOutCubic, stepMeshProgress } from './theme/accordeon-mesh';
export { getAccordeonMeshController } from './theme/accordeon-mesh';
export { mountAccordeonMeshCanvas } from './theme/accordeon-mesh';
export { resolveEffectiveAccordeonMode } from './theme/accordeon-mesh';
export { syncAccordeonMeshHost } from './theme/accordeon-mesh';
export type { MeshAnimationSnapshot } from './theme/accordeon-mesh';
export type { MeshHostController } from './theme/accordeon-mesh';
export { createAccordeonMeshRenderer } from './theme/accordeon-webgl';
export type { MeshRendererInstance } from './theme/accordeon-webgl';
export type { MeshRendererOptions } from './theme/accordeon-webgl';
export {
  ACCORDEON_SHADERS,
  DEFAULT_MESH_PALETTE,
} from './theme/accordeon-shaders';
export {
  computeMeshMatrices,
  measureMeshCanvas,
} from './theme/accordeon-shaders';
export { createAccordeonPlaneGeometry } from './theme/accordeon-shaders';
export { isMeshWebGLSupported } from './theme/accordeon-shaders';
export { resolveMeshThemePalette } from './theme/accordeon-shaders';
export type { MeshCanvasHost, MeshGlContext } from './theme/accordeon-shaders';
export type { MeshThemePalette } from './theme/accordeon-shaders';
export { Galaxy, type GalaxyMode } from './components/atoms/galaxy';
export { FlipCard } from './components/molecules/flip-card';
export { flipCardMotion, type FlipCardProps } from './theme/flip-card-motion';
export type { FlipCardClickEvent } from './theme/flip-card-motion';
export type { FlipCardElevation, FlipCardHost } from './theme/flip-card-motion';
export type { FlipCardKeyEvent, FlipCardRect } from './theme/flip-card-motion';
export type { FlipCardOpticalState } from './theme/flip-card-motion';
export type { FlipCardPointerEvent } from './theme/flip-card-motion';
export { DEFAULT_GALAXY_PALETTE, GALAXY_SHADERS } from './theme/galaxy-shaders';
export { galaxyShaders, type GalaxyCanvasHost } from './theme/galaxy-shaders';
export type { GalaxyConfig, GalaxyGlContext } from './theme/galaxy-shaders';
export type { GalaxyPalette, GalaxyProps } from './theme/galaxy-shaders';
export type { GalaxyForceMode, GalaxyVec3 } from './theme/galaxy-shaders';
export { galaxyWebgl, type GalaxyRenderer } from './theme/galaxy-webgl';
export type { GalaxyPointerState } from './theme/galaxy-webgl';
export type { GalaxyRendererOptions } from './theme/galaxy-webgl';
export { galaxyRuntime, type GalaxyInstance } from './theme/galaxy-runtime';
export type { GalaxyPointerEvent, GalaxyRect } from './theme/galaxy-runtime';
export {
  HoldButton,
  type HoldButtonBase,
} from './components/atoms/hold-button';
export type { HoldButtonBorderWidth } from './components/atoms/hold-button';
export type {
  HoldButtonEvent,
  HoldButtonHost,
} from './components/atoms/hold-button';
export type { HoldButtonProps } from './components/atoms/hold-button';
export { resolveHoldBorderPx } from './theme/hold-button-shadow';
export { syncHoldButtonShadowBase } from './theme/hold-button-shadow';
export {
  HoloDecorator,
  type HoloRect,
} from './components/atoms/holo-decorator';
export type { HoloCardHost, HoloHost } from './components/atoms/holo-decorator';
export type { HoloDecoratorProps } from './components/atoms/holo-decorator';
export type { HoloDecoratorType } from './components/atoms/holo-decorator';
export { MapPin, type MapPinProps } from './components/atoms/map-pin';
export type { MapPinAlignment, MapPinAnchor } from './components/atoms/map-pin';
export type { MapPinEvent, MapPinHost } from './components/atoms/map-pin';
export type { MapPinGroundEffects } from './components/atoms/map-pin';
export type { MapPinInteraction } from './components/atoms/map-pin';
export type { MapPinOrientation } from './components/atoms/map-pin';
export {
  formatMapPinAlignment,
  hasMapPinGround,
} from './theme/map-pin-spatial';
export { hasMapPinCoordinates, hasMapPinRadar } from './theme/map-pin-spatial';
export { hasMapPinShadow, isMapPinInteractive } from './theme/map-pin-spatial';
export {
  isMapPinActivationKey,
  resolveMapPinColor,
} from './theme/map-pin-spatial';
export {
  resolveMapPinClasses,
  resolveMapPinIconName,
} from './theme/map-pin-spatial';
export { resolveMapPinCustomAria } from './theme/map-pin-spatial';
export { Switch, type SwitchProps } from './components/atoms/switch';
export type { SwitchHandleBase, SwitchHost } from './components/atoms/switch';
export type {
  SwitchIconsMode,
  SwitchShadowRoot,
} from './components/atoms/switch';
export type { SwitchInteraction } from './components/atoms/switch';
export { VerticalAppBar } from './components/molecules/vertical-app-bar';
export type { VerticalAppBarProps } from './components/molecules/vertical-app-bar';
export { verticalAppBarShadow } from './theme/vertical-app-bar-shadow';
export type { ScrollEnvironment } from './theme/vertical-app-bar-shadow';
export type { VerticalAppBarBaseNode } from './theme/vertical-app-bar-shadow';
export type { VerticalAppBarChildHost } from './theme/vertical-app-bar-shadow';
export type { VerticalAppBarHost } from './theme/vertical-app-bar-shadow';
export type { VerticalAppBarShadowRoot } from './theme/vertical-app-bar-shadow';
export { verticalAppBarState } from './theme/vertical-app-bar-state';
export type { VerticalAppBarItem } from './theme/vertical-app-bar-state';
export type {
  VerticalAppBarMode,
  VerticalAppBarSide,
} from './theme/vertical-app-bar-state';
export type { VerticalAppBarRailCtx } from './theme/vertical-app-bar-state';
export type { VerticalAppBarSpec } from './theme/vertical-app-bar-state';
export {
  ErrorBoundaryView,
  resolveErrorInfo,
} from './components/organisms/error-boundary';
export { StrategicSectionBoundary } from './components/organisms/error-boundary';
export type {
  ErrorBoundaryViewProps,
  ErrorInfo,
} from './components/organisms/error-boundary';
export type {
  ErrorSeverity,
  StrategicBoundaryId,
} from './components/organisms/error-boundary';
export type { StrategicSectionBoundaryProps } from './components/organisms/error-boundary';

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
