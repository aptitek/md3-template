#!/usr/bin/env node
/**
 * Strategic Error Boundary Validator for Component Library
 *
 * Enforces that:
 * 1. `src/components/organisms/error-boundary.tsx` exists inside the Atomic Design `organisms/` layer
 *    (and no unclassified `src/components/error-boundary.tsx` exists).
 * 2. It exports `ErrorBoundaryView`, `StrategicSectionBoundary`, and `resolveErrorInfo`.
 * 3. `ErrorBoundaryView` renders `role="alert"`, `data-error-boundary`, and `data-error-severity`
 *    attributes, and guards stack traces behind `isDev`.
 * 4. `src/index.ts` re-exports the strategic error boundary primitives for consuming React apps.
 */

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';
import { extractBarrelAstInfo } from './ts-ast-helpers.ts';

const CANONICAL_BOUNDARY_REL_PATH =
  'src/components/organisms/error-boundary.tsx';
const LEGACY_UNCLASSIFIED_REL_PATH = 'src/components/error-boundary.tsx';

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

function verifyBoundaryAttributesAndRedaction(
  compContent: string,
  errors: string[]
): void {
  if (
    !compContent.includes('data-error-boundary') ||
    !compContent.includes('data-error-severity') ||
    !compContent.includes('alert')
  ) {
    errors.push(
      `❌ [Error Boundaries] '${CANONICAL_BOUNDARY_REL_PATH}' must render \`role="alert"\`, \`data-error-boundary\`, and \`data-error-severity\` attributes.`
    );
  }
  if (!compContent.includes('isDev') || !compContent.includes('error.stack')) {
    errors.push(
      `❌ [Error Boundaries] '${CANONICAL_BOUNDARY_REL_PATH}' must redact \`error.stack\` when \`isDev\` is false.`
    );
  }
}

function checkComponentBoundary(rootDir: string, errors: string[]): void {
  const legacyPath = resolve(rootDir, LEGACY_UNCLASSIFIED_REL_PATH);
  if (existsSync(legacyPath)) {
    errors.push(
      `❌ [Error Boundaries] Unclassified '${LEGACY_UNCLASSIFIED_REL_PATH}' is forbidden outside Atomic Design folders. Move to '${CANONICAL_BOUNDARY_REL_PATH}'.`
    );
  }
  const componentBoundaryPath = resolve(rootDir, CANONICAL_BOUNDARY_REL_PATH);
  if (!existsSync(componentBoundaryPath)) {
    errors.push(`❌ [Error Boundaries] Missing ${CANONICAL_BOUNDARY_REL_PATH}`);
    return;
  }
  const compContent = readFileSync(componentBoundaryPath, 'utf-8');
  for (const fn of REQUIRED_BOUNDARY_EXPORTS) {
    if (!hasExportedFunction(compContent, CANONICAL_BOUNDARY_REL_PATH, fn)) {
      errors.push(
        `❌ [Error Boundaries] '${CANONICAL_BOUNDARY_REL_PATH}' must export '${fn}'.`
      );
    }
  }
  verifyBoundaryAttributesAndRedaction(compContent, errors);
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
    `✅ Strategic error boundaries verified across Organism & Library Barrel (${exportedBoundaries.join(', ')}).`
  );
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === resolve(import.meta.filename)
) {
  runCli();
}
