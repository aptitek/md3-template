import './index.css';

// Components & Strategic Error Boundaries
export {
  ErrorBoundaryView,
  resolveErrorInfo,
  StrategicSectionBoundary,
} from './components/error-boundary';
export type {
  ErrorBoundaryViewProps,
  ErrorInfo,
  StrategicBoundaryId,
  StrategicSectionBoundaryProps,
} from './components/error-boundary';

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

// Material Design 3 & Solarized Design Tokens
export {
  md3Breakpoints,
  md3Recipes,
  md3SemanticTokens,
  md3Tokens,
} from './tokens/md3';
