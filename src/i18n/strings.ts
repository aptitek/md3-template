import i18next, { type i18n as I18nInstance } from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import {
  DEFAULT_LOCALE,
  resolveLocale,
  SUPPORTED_LOCALES,
  type Locale,
} from './locales';

export interface A11yDictionary {
  readonly appMain: string;
  readonly appTitle: string;
  readonly appDescription: string;
  readonly errorTitle: string;
  readonly errorBoundaryLabel: string;
  readonly notFoundTitle: string;
  readonly notFoundDetails: string;
  readonly unexpectedErrorDetails: string;
  readonly switchLabel: string;
  readonly accordeonLabel: string;
  readonly holdButtonLabel: string;
  readonly mapPinLabel: string;
  readonly verticalAppBarLabel: string;
  readonly verticalAppBarNavLabel: string;
  readonly galaxyLabel: string;
  readonly flipCardLabel: string;
  readonly animationDecoratorLabel: string;
}

export const A11Y_STRINGS: Record<Locale, A11yDictionary> = {
  en: {
    appMain: 'Main application content',
    appTitle: 'Reapt Component Library',
    appDescription: 'Material Design 3 & Panda CSS React Component Library',
    errorTitle: 'Error',
    errorBoundaryLabel: 'Diagnostic error boundary',
    notFoundTitle: '404',
    notFoundDetails: 'The requested resource could not be found.',
    unexpectedErrorDetails: 'An unexpected error occurred.',
    switchLabel: 'Toggle switch',
    accordeonLabel: 'Interactive 3D accordion region',
    holdButtonLabel: 'Hold to confirm action',
    mapPinLabel: 'Location map pin',
    verticalAppBarLabel: 'Application bar',
    verticalAppBarNavLabel: 'Primary navigation',
    galaxyLabel: 'Interactive starfield background',
    flipCardLabel: 'Interactive flippable card',
    animationDecoratorLabel: 'Animated vector decoration',
  },
  fr: {
    appMain: 'Contenu principal de l’application',
    appTitle: 'Bibliothèque de composants Reapt',
    appDescription:
      'Bibliothèque de composants React Material Design 3 et Panda CSS',
    errorTitle: 'Erreur',
    errorBoundaryLabel: 'Frontière d’erreur diagnostique',
    notFoundTitle: '404',
    notFoundDetails: 'La ressource demandée est introuvable.',
    unexpectedErrorDetails: 'Une erreur inattendue est survenue.',
    switchLabel: 'Interrupteur à bascule',
    accordeonLabel: 'Région pliable en accordéon 3D',
    holdButtonLabel: 'Maintenir pour valider cette opération',
    mapPinLabel: 'Repère géographique sur carte',
    verticalAppBarLabel: 'Barre latérale d’application',
    verticalAppBarNavLabel: 'Navigation principale',
    galaxyLabel: 'Arrière-plan céleste étoilé',
    flipCardLabel: 'Carte recto-verso interactive',
    animationDecoratorLabel: 'Décoration vectorielle animée',
  },
} as const;

export type A11yStringKey = keyof A11yDictionary;

export const i18n: I18nInstance = i18next.createInstance();

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: A11Y_STRINGS.en },
      fr: { translation: A11Y_STRINGS.fr },
    },
    lng: DEFAULT_LOCALE,
    fallbackLng: DEFAULT_LOCALE,
    supportedLngs: [...SUPPORTED_LOCALES],
    initAsync: false,
    interpolation: {
      escapeValue: false,
    },
  });

export function resolveA11yString(
  locale: string | undefined,
  key: A11yStringKey
): string {
  const validLocale: Locale = resolveLocale(locale);
  return i18n.getFixedT(validLocale)(key);
}
