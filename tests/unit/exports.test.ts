import { describe, expect, it } from 'vitest';
import {
  analyzeBarrelSource,
  isIgnoredLibraryModule,
  validateLibraryExports,
  validatePackageManifestExports,
} from '../../scripts/lint-exports.ts';
import {
  A11Y_STRINGS,
  DEFAULT_LOCALE,
  ErrorBoundaryView,
  i18n,
  isSupportedLocale,
  md3Breakpoints,
  md3Recipes,
  md3SemanticTokens,
  md3Tokens,
  resolveA11yString,
  resolveErrorInfo,
  resolveLocale,
  StrategicSectionBoundary,
  SUPPORTED_LOCALES,
} from '../../src/index.ts';

describe('Library Barrel Exports & Entrypoint Gate (lint-exports.ts)', () => {
  it('re-exports all components, error boundaries, i18n helpers, and MD3 tokens from src/index.ts', () => {
    expect(typeof ErrorBoundaryView).toBe('function');
    expect(typeof StrategicSectionBoundary).toBe('function');
    expect(typeof resolveErrorInfo).toBe('function');
    expect(DEFAULT_LOCALE).toBe('en');
    expect(SUPPORTED_LOCALES).toEqual(['en', 'fr']);
    expect(isSupportedLocale('fr')).toBe(true);
    expect(resolveLocale('unknown')).toBe('en');
    expect(resolveLocale('fr')).toBe('fr');
    expect(i18n.isInitialized).toBe(true);
    expect(resolveA11yString('en', 'errorTitle')).toBe('Error');
    expect(A11Y_STRINGS.fr.errorTitle).toBe('Erreur');
    expect(md3Breakpoints.sm).toBe('600px');
    expect(md3Tokens.radii.medium.value).toBe('12px');
    expect(md3SemanticTokens.colors.primary.value.base).toBe('#859900');
    expect(md3Recipes.surfaceCard.className).toBe('md3-surface-card');
  });

  it('validates that 100% of public symbols in src/ are re-exported from src/index.ts', () => {
    const result = validateLibraryExports();
    expect(result.errors).toEqual([]);
    expect(result.moduleCount).toBeGreaterThanOrEqual(4);
    expect(result.exportedSymbolCount).toBeGreaterThanOrEqual(15);
  });

  it('identifies ignored library module paths vs public implementation modules', () => {
    expect(isIgnoredLibraryModule('src/index.ts')).toBe(true);
    expect(
      isIgnoredLibraryModule('src/components/error-boundary.stories.tsx')
    ).toBe(true);
    expect(isIgnoredLibraryModule('src/components/Button.test.tsx')).toBe(true);
    expect(isIgnoredLibraryModule('src/types/material-web.d.ts')).toBe(true);
    expect(isIgnoredLibraryModule('src/components/error-boundary.tsx')).toBe(
      false
    );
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
