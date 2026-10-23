#!/usr/bin/env node
/**
 * Library Barrel Export & Package Entrypoint Validator
 *
 * Enforces that:
 * 1. `src/index.ts` exists, imports `./index.css`, and contains zero wildcard (`export *`) exports.
 * 2. Every public symbol (component, hook, token, i18n helper, or TypeScript type) exported by a module
 *    in `src/` is explicitly re-exported from `src/index.ts`.
 * 3. `package.json` declares canonical ESM library fields (`main`, `module`, `types`, `exports`).
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import ts from 'typescript';
import {
  type BarrelAstInfo,
  extractBarrelAstInfo,
  extractModuleExports,
} from './ts-ast-helpers.ts';

export { type BarrelAstInfo, extractBarrelAstInfo, extractModuleExports };

const IGNORED_MODULE_PATTERNS: readonly RegExp[] = [
  /(?:^|\/)index\.ts$/,
  /\.d\.ts$/,
  /(?:^|\/)types\//,
  /\.stories\.(?:ts|tsx)$/,
  /\.(?:test|spec)\.(?:ts|tsx)$/,
];

export function isIgnoredLibraryModule(filePath: string): boolean {
  const normalized = filePath.replaceAll('\\', '/');
  return IGNORED_MODULE_PATTERNS.some((pattern) => pattern.test(normalized));
}

function findPublicModules(srcDir: string): string[] {
  if (!existsSync(srcDir)) return [];
  return readdirSync(srcDir, { recursive: true })
    .filter(
      (entry): entry is string =>
        typeof entry === 'string' && /\.(?:ts|tsx)$/.test(entry)
    )
    .map((entry) => join(srcDir, entry))
    .filter((fullPath) => !isIgnoredLibraryModule(fullPath));
}

export function analyzeBarrelSource(
  sourceText: string,
  fileName = 'src/index.ts'
): {
  readonly info: BarrelAstInfo;
  readonly errors: string[];
} {
  const sf = ts.createSourceFile(
    fileName,
    sourceText,
    ts.ScriptTarget.Latest,
    true
  );
  const info = extractBarrelAstInfo(sf);
  const errors: string[] = [];

  if (!info.hasCssImport) {
    errors.push(
      "❌ [Library Exports] `src/index.ts` must import `'./index.css'` so the library stylesheet is emitted."
    );
  }
  if (info.hasWildcardExport) {
    errors.push(
      '❌ [Library Exports] Wildcard barrel exports (`export * from ...`) are forbidden in `src/index.ts`. Re-export symbols explicitly.'
    );
  }

  return { info, errors };
}

interface PackageExportsShape {
  readonly main?: string;
  readonly module?: string;
  readonly types?: string;
  readonly exports?: Readonly<Record<string, unknown>>;
}

export function validatePackageManifestExports(
  pkg: PackageExportsShape
): string[] {
  const errors: string[] = [];
  if (pkg.main !== './dist/index.js' || pkg.module !== './dist/index.js') {
    errors.push(
      '❌ [Library Exports] `package.json` must set `"main": "./dist/index.js"` and `"module": "./dist/index.js"`.'
    );
  }
  if (pkg.types !== './dist/index.d.ts') {
    errors.push(
      '❌ [Library Exports] `package.json` must set `"types": "./dist/index.d.ts"`.'
    );
  }
  if (!pkg.exports?.['.'] || !pkg.exports?.['./style.css']) {
    errors.push(
      '❌ [Library Exports] `package.json` `exports` map must define `"."` and `"./style.css"` entrypoints.'
    );
  }
  return errors;
}

function checkModuleSymbolsExported(
  relPath: string,
  content: string,
  barrelSymbols: ReadonlySet<string>
): string[] {
  const sf = ts.createSourceFile(
    relPath,
    content,
    ts.ScriptTarget.Latest,
    true
  );
  const missingErrors: string[] = [];
  for (const sym of extractModuleExports(sf)) {
    if (!barrelSymbols.has(sym)) {
      missingErrors.push(
        `❌ [Library Exports] Symbol '${sym}' exported in '${relPath}' is missing from barrel 'src/index.ts'.`
      );
    }
  }
  return missingErrors;
}

export function validateLibraryExports(rootDir: string = process.cwd()): {
  readonly errors: string[];
  readonly moduleCount: number;
  readonly exportedSymbolCount: number;
} {
  const indexPath = resolve(rootDir, 'src/index.ts');
  if (!existsSync(indexPath)) {
    return {
      errors: [
        '❌ [Library Exports] Missing `src/index.ts` barrel entrypoint.',
      ],
      moduleCount: 0,
      exportedSymbolCount: 0,
    };
  }

  const indexSource = readFileSync(indexPath, 'utf-8');
  const { info, errors } = analyzeBarrelSource(indexSource, 'src/index.ts');

  const pkgPath = resolve(rootDir, 'package.json');
  if (existsSync(pkgPath)) {
    const pkg = JSON.parse(
      readFileSync(pkgPath, 'utf-8')
    ) as PackageExportsShape;
    errors.push(...validatePackageManifestExports(pkg));
  }

  const modules = findPublicModules(resolve(rootDir, 'src'));
  for (const mod of modules) {
    const relPath = relative(rootDir, mod);
    const content = readFileSync(mod, 'utf-8');
    errors.push(
      ...checkModuleSymbolsExported(relPath, content, info.exportedSymbols)
    );
  }

  return {
    errors,
    moduleCount: modules.length,
    exportedSymbolCount: info.exportedSymbols.size,
  };
}

function runCli(): void {
  const { errors, moduleCount, exportedSymbolCount } = validateLibraryExports();
  if (errors.length > 0) {
    for (const err of errors) console.error(err);
    console.error(
      `\nFatal: ${errors.length} library barrel export violation(s) detected.`
    );
    process.exit(1);
  }
  console.log(
    `✅ Library barrel exports verified (${exportedSymbolCount} symbol(s) across ${moduleCount} source module(s)).`
  );
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === resolve(import.meta.filename)
) {
  runCli();
}
