/// <reference types="vite/client" />
import '@m3e/icons/outlined/account_circle';
import '@m3e/icons/outlined/check';
import '@m3e/icons/outlined/dark_mode';
import '@m3e/icons/outlined/home';
import '@m3e/icons/outlined/light_mode';
import '@m3e/icons/outlined/person';
import '@m3e/icons/outlined/rocket_launch';
import '@m3e/icons/outlined/school';
import '@m3e/icons/outlined/settings';
import '@m3e/icons/outlined/touch_app';
import '@m3e/icons/rounded/flag';
import '@m3e/icons/rounded/location_on';
import '@m3e/icons/rounded/pin_drop';
import '@m3e/icons/sharp/pin_drop';
import type { Preview } from '@storybook/react-vite';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import {
  applyTheme,
  resolveThemeMode,
  resolveThemeName,
} from '../src/theme/theme-engine.ts';

if (typeof window !== 'undefined') {
  maplibregl.setWorkerUrl(maplibreWorkerUrl);
}
import {
  THEME_MODES,
  THEME_NAMES,
  type ThemeMode,
  type ThemeName,
} from '../src/tokens/md3.ts';
import '../src/index.css';

function resolveActiveTheme(rawTheme: unknown): ThemeName {
  if (typeof window !== 'undefined') {
    const param = new URLSearchParams(window.location.search).get('theme');
    if (param) return resolveThemeName(param);
  }
  return typeof rawTheme === 'string'
    ? resolveThemeName(rawTheme)
    : 'solarized';
}

function resolveActiveColorMode(rawMode: unknown): ThemeMode {
  if (typeof window !== 'undefined') {
    const param = new URLSearchParams(window.location.search).get('mode');
    if (param) return resolveThemeMode(param);
  }
  return typeof rawMode === 'string' ? resolveThemeMode(rawMode) : 'light';
}

function applyRootTheme(theme: ThemeName, mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  applyTheme(document.documentElement, theme, mode);
}

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Active design token theme palette',
      toolbar: {
        title: 'Theme',
        items: THEME_NAMES.map((name) => ({
          value: name,
          title: `Theme: ${name}`,
        })),
        dynamicTitle: true,
      },
    },
    colorMode: {
      description: 'Active color mode (light or dark)',
      toolbar: {
        title: 'Mode',
        items: THEME_MODES.map((mode) => ({
          value: mode,
          title: `Mode: ${mode}`,
        })),
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    theme: 'solarized',
    colorMode: 'light',
  },
  decorators: [
    (Story, context) => {
      applyRootTheme(
        resolveActiveTheme(context.globals?.theme),
        resolveActiveColorMode(context.globals?.colorMode)
      );
      return <Story />;
    },
  ],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    a11y: {
      test: 'error',
    },
  },
};

export default preview;
