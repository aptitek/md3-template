#!/usr/bin/env node
/**
 * Strategic Error Boundary Validator for Component Library
 *
 * Enforces that:
 * 1. `src/components/error-boundary.tsx` exists and exports `ErrorBoundaryView`,
 *    `StrategicSectionBoundary`, and `resolveErrorInfo`.
 * 2. `ErrorBoundaryView` renders `role="alert"` and `data-error-boundary` diagnostic attributes,
 *    and guards stack traces behind `isDev`.
 * 3. `src/index.ts` re-exports the strategic error boundary primitives for consuming React apps.
 */

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';
import { extractBarrelAstInfo } from './ts-ast-helpers.ts';

function hasExportModifier(node: ts.Node): boolean {
  if (!ts.canHaveModifiers(node)) return false;
  const modifiers = ts.getModifiers(node);
  return (
    modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword) ?? false
  );
}

function isNamedExportNode(node: ts.Node, functionName: string): boolean {
  if (!hasExportModifier(node)) return false;
  if (ts.isFunctionDeclaration(node)) {
    return node.name?.text === functionName;
  }
  if (ts.isVariableStatement(node)) {
    return node.declarationList.declarations.some(
      (decl) => ts.isIdentifier(decl.name) && decl.name.text === functionName
    );
  }
  return false;
}

export function hasExportedFunction(
  sourceText: string,
  fileName: string,
  functionName: string
): boolean {
  const sf = ts.createSourceFile(
    fileName,
    sourceText,
    ts.ScriptTarget.Latest,
    true
  );
  let found = false;

  ts.forEachChild(sf, (node) => {
    if (isNamedExportNode(node, functionName)) {
      found = true;
    }
  });

  return found;
}

const REQUIRED_BOUNDARY_EXPORTS = [
  'ErrorBoundaryView',
  'StrategicSectionBoundary',
  'resolveErrorInfo',
] as const;

function checkComponentBoundary(rootDir: string, errors: string[]): void {
  const componentBoundaryPath = resolve(
    rootDir,
    'src/components/error-boundary.tsx'
  );
  if (!existsSync(componentBoundaryPath)) {
    errors.push(
      '❌ [Error Boundaries] Missing src/components/error-boundary.tsx'
    );
    return;
  }
  const compContent = readFileSync(componentBoundaryPath, 'utf-8');
  for (const fn of REQUIRED_BOUNDARY_EXPORTS) {
    if (
      !hasExportedFunction(compContent, 'src/components/error-boundary.tsx', fn)
    ) {
      errors.push(
        `❌ [Error Boundaries] 'src/components/error-boundary.tsx' must export '${fn}'.`
      );
    }
  }
  if (
    !compContent.includes('data-error-boundary') ||
    !compContent.includes('role="alert"')
  ) {
    errors.push(
      '❌ [Error Boundaries] \'src/components/error-boundary.tsx\' must render `role="alert"` and `data-error-boundary` attributes.'
    );
  }
  if (!compContent.includes('isDev ? error.stack : undefined')) {
    errors.push(
      "❌ [Error Boundaries] 'src/components/error-boundary.tsx' must redact `error.stack` when `isDev` is false."
    );
  }
}

function checkBarrelBoundaryExports(rootDir: string, errors: string[]): void {
  const indexPath = resolve(rootDir, 'src/index.ts');
  if (!existsSync(indexPath)) {
    errors.push('❌ [Error Boundaries] Missing src/index.ts');
    return;
  }
  const indexContent = readFileSync(indexPath, 'utf-8');
  const sf = ts.createSourceFile(
    'src/index.ts',
    indexContent,
    ts.ScriptTarget.Latest,
    true
  );
  const { exportedSymbols } = extractBarrelAstInfo(sf);
  for (const fn of REQUIRED_BOUNDARY_EXPORTS) {
    if (!exportedSymbols.has(fn)) {
      errors.push(
        `❌ [Error Boundaries] 'src/index.ts' must re-export '${fn}'.`
      );
    }
  }
}

export function validateStrategicErrorBoundaries(
  rootDir: string = process.cwd()
): {
  readonly exportedBoundaries: readonly string[];
  readonly errors: string[];
} {
  const errors: string[] = [];
  checkComponentBoundary(rootDir, errors);
  checkBarrelBoundaryExports(rootDir, errors);

  return { exportedBoundaries: REQUIRED_BOUNDARY_EXPORTS, errors };
}

function runCli(): void {
  const { exportedBoundaries, errors } = validateStrategicErrorBoundaries();

  if (errors.length > 0) {
    for (const err of errors) {
      console.error(err);
    }
    process.exit(1);
  }

  console.log(
    `✅ Strategic error boundaries verified across Component & Library Barrel (${exportedBoundaries.join(', ')}).`
  );
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === resolve(import.meta.filename)
) {
  runCli();
}
