import { describe, expect, it } from 'vitest';
import {
  analyzeBarrelSource,
  isIgnoredLibraryModule,
  validateLibraryExports,
  validatePackageManifestExports,
} from '../../scripts/lint-exports.ts';
import {
  A11Y_STRINGS,
  Map3D,
  mapRuntime,
  mapState,
  mapStyle,
  ScheduleCalendar,
  scheduleMath,
  ScheduleViews,
  Accordeon,
  ACCORDEON_SHADERS,
  accordeonSpatial,
  AnalogClock,
  analogClockMath,
  analogClockRuntime,
  ANIMATION_PRESETS,
  AnimationDecorator,
  animationDecorator,
  applyTheme,
  COMMUTE_ANIMATION_PRESETS,
  computeMeshMatrices,
  createAccordeonMeshRenderer,
  createAccordeonPlaneGeometry,
  debugNeonPalette,
  debugTheme,
  DEFAULT_GALAXY_PALETTE,
  DEFAULT_LOCALE,
  DEFAULT_MESH_PALETTE,
  DEFAULT_THEME,
  DEFAULT_THEME_MODE,
  defineTheme,
  DigitalClock,
  digitalClockState,
  easeOutCubic,
  ErrorBoundaryView,
  FlipCard,
  flipCardMotion,
  Galaxy,
  GALAXY_SHADERS,
  galaxyRuntime,
  galaxyShaders,
  galaxyWebgl,
  getAccordeonMeshController,
  getThemeDefinition,
  getThemePaletteHexes,
  HoldButton,
  HoloDecorator,
  i18n,
  isMeshWebGLSupported,
  isSupportedLocale,
  LANGUAGE_ANIMATION_PRESETS,
  MapPin,
  md3Breakpoints,
  md3Recipes,
  md3SemanticTokens,
  md3Tokens,
  measureMeshCanvas,
  mountAccordeonMeshCanvas,
  resolveA11yString,
  resolveEffectiveAccordeonMode,
  resolveErrorInfo,
  resolveLocale,
  resolveMeshThemePalette,
  resolveThemeMode,
  resolveThemeName,
  ScheduleCard,
  scheduleDrag,
  SECURITY_ANIMATION_PRESETS,
  solarizedPalette,
  solarizedTheme,
  STANDARD_SEMANTIC_TOKENS,
  stepMeshProgress,
  StrategicSectionBoundary,
  SUPPORTED_LOCALES,
  Switch,
  switchShadow,
  syncAccordeonMeshHost,
  THEME_MODES,
  THEME_NAMES,
  THEMES,
  TIME_ANIMATION_PRESETS,
  Timeline,
  analogClockPeriod,
  timelineState,
  toThemeCssVariables,
  VerticalAppBar,
  verticalAppBarShadow,
  verticalAppBarState,
} from '../../src/index.ts';

describe('Library Barrel Exports & Entrypoint Gate (lint-exports.ts)', () => {
  it('re-exports all components, error boundaries, i18n helpers, theme engine, and MD3 tokens from src/index.ts', () => {
    expect(typeof Accordeon).toBe('function');
    expect(typeof AnalogClock).toBe('function');
    expect(typeof DigitalClock).toBe('function');
    expect(typeof digitalClockState.resolveState).toBe('function');
    expect(typeof analogClockMath.buildCookiePath).toBe('function');
    expect(typeof analogClockRuntime.renderClockSvg).toBe('function');
    expect(typeof AnimationDecorator).toBe('function');
    expect(typeof animationDecorator.resolveMarkup).toBe('function');
    expect(ANIMATION_PRESETS['celestial-sky']).toContain('<svg');
    expect(LANGUAGE_ANIMATION_PRESETS['channel-map']).toContain('anim_land_fr');
    expect(COMMUTE_ANIMATION_PRESETS['commute-path']).toContain(
      'anim_footprints'
    );
    expect(SECURITY_ANIMATION_PRESETS['security-padlock']).toContain(
      'anim_padlock_shackle'
    );
    expect(TIME_ANIMATION_PRESETS['time-clock']).toContain('anim_clock_minute');
    expect(typeof switchShadow.attachSwitchSlots).toBe('function');
    expect(typeof accordeonSpatial.resolvePanelCount).toBe('function');
    expect(typeof createAccordeonMeshRenderer).toBe('function');
    expect(typeof createAccordeonPlaneGeometry).toBe('function');
    expect(typeof computeMeshMatrices).toBe('function');
    expect(typeof easeOutCubic).toBe('function');
    expect(typeof getAccordeonMeshController).toBe('function');
    expect(typeof isMeshWebGLSupported).toBe('function');
    expect(typeof measureMeshCanvas).toBe('function');
    expect(typeof mountAccordeonMeshCanvas).toBe('function');
    expect(typeof resolveEffectiveAccordeonMode).toBe('function');
    expect(typeof resolveMeshThemePalette).toBe('function');
    expect(typeof stepMeshProgress).toBe('function');
    expect(typeof syncAccordeonMeshHost).toBe('function');
    expect(ACCORDEON_SHADERS.vertex).toContain('uFoldProgress');
    expect(DEFAULT_MESH_PALETTE.land).toEqual([0.933, 0.91, 0.835]);
    expect(typeof Galaxy).toBe('function');
    expect(typeof galaxyShaders.resolveGalaxyConfig).toBe('function');
    expect(galaxyShaders.resolveGalaxyConfig({}).repulsionMode).toBe('repel');
    expect(typeof galaxyWebgl.createGalaxyRenderer).toBe('function');
    expect(typeof galaxyRuntime.mount).toBe('function');
    expect(GALAXY_SHADERS.fragment).toContain('StarSpikes');
    expect(DEFAULT_GALAXY_PALETTE.starRed).toEqual([0.863, 0.196, 0.184]);
    expect(typeof FlipCard).toBe('function');
    expect(typeof flipCardMotion.calculateOpticalState).toBe('function');
    expect(typeof HoldButton).toBe('function');
    expect(typeof HoloDecorator).toBe('function');
    expect(typeof MapPin).toBe('function');
    expect(typeof Switch).toBe('function');
    expect(typeof VerticalAppBar).toBe('function');
    expect(typeof ScheduleCalendar).toBe('function');
    expect(typeof ScheduleCard).toBe('function');
    expect(typeof ScheduleViews).toBe('function');
    expect(typeof scheduleDrag.startDrag).toBe('function');
    expect(typeof scheduleMath.layoutDayEvents).toBe('function');
    expect(typeof Timeline).toBe('function');
    expect(typeof analogClockPeriod.periodHandlePos).toBe('function');
    expect(typeof timelineState.clampIndex).toBe('function');
    expect(typeof verticalAppBarShadow.mount).toBe('function');
    expect(typeof verticalAppBarState.resolveSpec).toBe('function');
    expect(typeof ErrorBoundaryView).toBe('function');
    expect(typeof StrategicSectionBoundary).toBe('function');
    expect(typeof resolveErrorInfo).toBe('function');
    expect(typeof defineTheme).toBe('function');
    expect(typeof applyTheme).toBe('function');
    expect(typeof getThemeDefinition).toBe('function');
    expect(typeof getThemePaletteHexes).toBe('function');
    expect(typeof toThemeCssVariables).toBe('function');
    expect(DEFAULT_LOCALE).toBe('en');
    expect(SUPPORTED_LOCALES).toEqual(['en', 'fr']);
    expect(THEME_NAMES).toEqual(['solarized', 'debug']);
    expect(THEME_MODES).toEqual(['light', 'dark']);
    expect(DEFAULT_THEME).toBe('solarized');
    expect(DEFAULT_THEME_MODE).toBe('light');
    expect(resolveThemeName('debug')).toBe('debug');
    expect(resolveThemeName('solarized')).toBe('solarized');
    expect(resolveThemeName('other')).toBe('solarized');
    expect(resolveThemeMode('dark')).toBe('dark');
    expect(resolveThemeMode('light')).toBe('light');
    expect(resolveThemeMode('other')).toBe('light');
    expect(getThemeDefinition('solarized')).toBe(solarizedTheme);
    expect(getThemeDefinition('debug')).toBe(debugTheme);
    expect(getThemeDefinition(debugTheme)).toBe(debugTheme);
    expect(getThemePaletteHexes('debug')).toContain('#39ff14');
    expect(
      toThemeCssVariables('solarized')['--theme-on-primary-container']
    ).toBe('#002b36');
    expect(
      toThemeCssVariables('debug', 'dark')['--theme-on-primary-container']
    ).toBe('#39ff14');
    const attrs: Record<string, string> = {};
    const props: Record<string, string> = {};
    const mockTarget = {
      setAttribute(k: string, v: string) {
        attrs[k] = v;
      },
      style: {
        setProperty(k: string, v: string) {
          props[k] = v;
        },
      },
    };
    const custom = defineTheme({
      name: 'neon-test',
      label: 'Neon Test',
      palette: debugNeonPalette,
      modes: debugTheme.modes,
    });
    const defaultVars = applyTheme(mockTarget, 'solarized');
    expect(attrs['data-theme']).toBe('solarized');
    expect(attrs['data-color-mode']).toBe('light');
    expect(props['color-scheme']).toBe('light');
    expect(defaultVars['--theme-background']).toBe('#fdf6e3');
    const customVars = applyTheme(mockTarget, custom, 'dark');
    expect(attrs['data-theme']).toBe('neon-test');
    expect(attrs['data-color-mode']).toBe('dark');
    expect(props['color-scheme']).toBe('dark');
    expect(props['--theme-primary']).toBe('#39ff14');
    expect(customVars['--theme-background']).toBe('#0a001a');
    expect(THEMES.solarized).toBe(solarizedTheme);
    expect(THEMES.debug).toBe(debugTheme);
    expect(STANDARD_SEMANTIC_TOKENS.length).toBe(45);
    expect(solarizedPalette.base3).toBe('#fdf6e3');
    expect(debugNeonPalette.neonLime).toBe('#39ff14');
    expect(isSupportedLocale('fr')).toBe(true);
    expect(resolveLocale('unknown')).toBe('en');
    expect(resolveLocale('fr')).toBe('fr');
    expect(i18n.isInitialized).toBe(true);
    expect(resolveA11yString('en', 'errorTitle')).toBe('Error');
    expect(A11Y_STRINGS.fr.errorTitle).toBe('Erreur');
    expect(md3Breakpoints.sm).toBe('600px');
    expect(md3Tokens.radii.medium.value).toBe('12px');
    const primaryToken = md3SemanticTokens.colors.primary;
    expect(primaryToken.value.base).toBe('var(--theme-primary)');
    expect(md3Recipes.surfaceCard.className).toBe('md3-surface-card');
    expect(typeof Map3D).toBe('function');
    expect(typeof mapStyle.buildMapStyle).toBe('function');
    expect(typeof mapState.resolveState).toBe('function');
    expect(typeof mapRuntime.mountHost).toBe('function');
    expect(typeof ScheduleCalendar).toBe('function');
    expect(typeof ScheduleViews).toBe('function');
    expect(typeof scheduleMath.layoutDayEvents).toBe('function');
  });

  it('validates that 100% of public symbols in src/ are re-exported from src/index.ts', () => {
    const result = validateLibraryExports();
    expect(result.errors).toEqual([]);
    expect(result.moduleCount).toBeGreaterThanOrEqual(4);
    expect(result.exportedSymbolCount).toBeGreaterThanOrEqual(20);
  });

  it('identifies ignored library module paths vs public implementation modules', () => {
    expect(isIgnoredLibraryModule('src/index.ts')).toBe(true);
    expect(
      isIgnoredLibraryModule(
        'src/components/organisms/error-boundary.stories.tsx'
      )
    ).toBe(true);
    expect(isIgnoredLibraryModule('src/components/Button.test.tsx')).toBe(true);
    expect(isIgnoredLibraryModule('src/types/material-web.d.ts')).toBe(true);
    expect(
      isIgnoredLibraryModule('src/components/organisms/error-boundary.tsx')
    ).toBe(false);
    expect(isIgnoredLibraryModule('src/tokens/md3.ts')).toBe(false);
  });

  it('detects missing CSS import and wildcard exports in barrel AST analysis', () => {
    const missingCssAndWildcard = analyzeBarrelSource(
      `export * from './tokens/md3.ts';\nexport const extra = 1;\n`,
      'src/index.ts'
    );
    expect(missingCssAndWildcard.info.hasCssImport).toBe(false);
    expect(missingCssAndWildcard.info.hasWildcardExport).toBe(true);
    expect(missingCssAndWildcard.info.exportedSymbols.has('extra')).toBe(true);
    expect(missingCssAndWildcard.errors).toHaveLength(2);

    const validBarrel = analyzeBarrelSource(
      `import './index.css';\nexport { md3Tokens } from './tokens/md3.ts';\nexport type { Locale } from './i18n/locales.ts';\n`,
      'src/index.ts'
    );
    expect(validBarrel.errors).toEqual([]);
    expect(validBarrel.info.exportedSymbols.has('md3Tokens')).toBe(true);
    expect(validBarrel.info.exportedSymbols.has('Locale')).toBe(true);
  });

  it('validates package.json library manifest fields (main, module, types, exports)', () => {
    expect(
      validatePackageManifestExports({
        main: './dist/index.js',
        module: './dist/index.js',
        types: './dist/index.d.ts',
        exports: {
          '.': { import: './dist/index.js', types: './dist/index.d.ts' },
          './style.css': './dist/style.css',
        },
      })
    ).toEqual([]);

    const invalidManifestErrors = validatePackageManifestExports({
      main: './index.js',
      types: './index.d.ts',
      exports: {},
    });
    expect(invalidManifestErrors).toHaveLength(3);
  });
});
