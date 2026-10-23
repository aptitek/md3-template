/**
 * Shared TypeScript Compiler API AST Helpers for Guardian Scripts
 */
import ts from 'typescript';

export interface StoryAstCollection {
  readonly topLevelVars: Map<string, ts.Expression>;
  defaultExportExpr: ts.Expression | null;
  readonly named: string[];
  csfError: string | null;
}

export interface BarrelAstInfo {
  readonly hasCssImport: boolean;
  readonly hasWildcardExport: boolean;
  readonly exportedSymbols: ReadonlySet<string>;
}

export function unwrapExpression(expr: ts.Expression): ts.Expression {
  let current = expr;
  while (
    ts.isSatisfiesExpression(current) ||
    ts.isAsExpression(current) ||
    ts.isParenthesizedExpression(current)
  ) {
    current = current.expression;
  }
  return current;
}

export function hasModifierKind(node: ts.Node, kind: ts.SyntaxKind): boolean {
  if (!ts.canHaveModifiers(node)) return false;
  return ts.getModifiers(node)?.some((m) => m.kind === kind) ?? false;
}

const NAMED_EXPORT_DECLARATION_KINDS: ReadonlySet<ts.SyntaxKind> = new Set([
  ts.SyntaxKind.FunctionDeclaration,
  ts.SyntaxKind.InterfaceDeclaration,
  ts.SyntaxKind.TypeAliasDeclaration,
  ts.SyntaxKind.ClassDeclaration,
]);

function getDeclaredExportName(node: ts.Node): string | undefined {
  if (!NAMED_EXPORT_DECLARATION_KINDS.has(node.kind)) return undefined;
  const namedNode = node as ts.NamedDeclaration;
  return namedNode.name && ts.isIdentifier(namedNode.name)
    ? namedNode.name.text
    : undefined;
}

function collectDeclarationExportNames(node: ts.Node, names: string[]): void {
  if (!hasModifierKind(node, ts.SyntaxKind.ExportKeyword)) return;
  const directName = getDeclaredExportName(node);
  if (directName) {
    names.push(directName);
    return;
  }
  if (ts.isVariableStatement(node)) {
    for (const decl of node.declarationList.declarations) {
      if (ts.isIdentifier(decl.name)) {
        names.push(decl.name.text);
      }
    }
  }
}

export function extractModuleExports(sourceFile: ts.SourceFile): string[] {
  const names: string[] = [];
  ts.forEachChild(sourceFile, (node) => {
    if (
      ts.isExportDeclaration(node) &&
      node.exportClause &&
      ts.isNamedExports(node.exportClause)
    ) {
      for (const spec of node.exportClause.elements) {
        names.push(spec.name.text);
      }
      return;
    }
    collectDeclarationExportNames(node, names);
  });
  return names;
}

export function extractBarrelAstInfo(sourceFile: ts.SourceFile): BarrelAstInfo {
  let hasCssImport = false;
  let hasWildcardExport = false;
  const exportedSymbols = new Set<string>(extractModuleExports(sourceFile));

  ts.forEachChild(sourceFile, (node) => {
    if (
      ts.isImportDeclaration(node) &&
      ts.isStringLiteral(node.moduleSpecifier) &&
      node.moduleSpecifier.text === './index.css'
    ) {
      hasCssImport = true;
    }
    if (ts.isExportDeclaration(node) && !node.exportClause) {
      hasWildcardExport = true;
    }
  });

  return { hasCssImport, hasWildcardExport, exportedSymbols };
}

export function hasJsxSyntax(sourceFile: ts.SourceFile): boolean {
  let found = false;
  function visit(node: ts.Node): void {
    if (
      ts.isJsxElement(node) ||
      ts.isJsxSelfClosingElement(node) ||
      ts.isJsxFragment(node)
    ) {
      found = true;
      return;
    }
    ts.forEachChild(node, visit);
  }
  visit(sourceFile);
  return found;
}

function hasPascalNamedExport(node: ts.ExportDeclaration): boolean {
  if (!node.exportClause || !ts.isNamedExports(node.exportClause)) {
    return false;
  }
  return node.exportClause.elements.some((spec) =>
    /^[A-Z]/.test(spec.name.text)
  );
}

function hasPascalDeclarationExport(node: ts.Node): boolean {
  if (!hasModifierKind(node, ts.SyntaxKind.ExportKeyword)) return false;
  if (ts.isFunctionDeclaration(node) && node.name) {
    return /^[A-Z]/.test(node.name.text);
  }
  if (ts.isVariableStatement(node)) {
    return node.declarationList.declarations.some(
      (decl) => ts.isIdentifier(decl.name) && /^[A-Z]/.test(decl.name.text)
    );
  }
  return false;
}

export function hasExportedComponent(sourceFile: ts.SourceFile): boolean {
  let found = false;
  ts.forEachChild(sourceFile, (node) => {
    if (
      ts.isExportAssignment(node) ||
      (ts.isExportDeclaration(node) && hasPascalNamedExport(node)) ||
      hasPascalDeclarationExport(node)
    ) {
      found = true;
    }
  });
  return found;
}

function checkCallForLegacyStory(node: ts.CallExpression): string | null {
  if (
    ts.isIdentifier(node.expression) &&
    node.expression.text === 'storiesOf'
  ) {
    return 'Legacy storiesOf() API is prohibited; use Component Story Format (CSF3)';
  }
  if (
    ts.isPropertyAccessExpression(node.expression) &&
    node.expression.name.text === 'bind'
  ) {
    return 'Legacy CSF2 Template.bind({}) format is prohibited; use CSF3 StoryObj object notation';
  }
  return null;
}

export function detectLegacyCalls(sourceFile: ts.SourceFile): string | null {
  let legacyError: string | null = null;
  function visit(node: ts.Node): void {
    if (legacyError) return;
    if (ts.isCallExpression(node)) {
      legacyError = checkCallForLegacyStory(node);
      if (legacyError) return;
    }
    ts.forEachChild(node, visit);
  }
  visit(sourceFile);
  return legacyError;
}

function validateExportedStoryDecl(
  declName: string,
  initializer: ts.Expression
): string | null {
  const unwrapped = unwrapExpression(initializer);
  if (ts.isArrowFunction(unwrapped) || ts.isFunctionExpression(unwrapped)) {
    return `Story export '${declName}' uses legacy CSF1/CSF2 function format; stories must be CSF3 objects`;
  }
  if (!ts.isObjectLiteralExpression(unwrapped)) {
    return `Story export '${declName}' must be a CSF3 story object literal`;
  }
  if (!/^[A-Z]/.test(declName)) {
    return `Story export '${declName}' must use PascalCase naming in CSF3`;
  }
  return null;
}

function inspectVariableStatement(
  node: ts.VariableStatement,
  state: StoryAstCollection
): void {
  const isExportedNamed =
    hasModifierKind(node, ts.SyntaxKind.ExportKeyword) &&
    !hasModifierKind(node, ts.SyntaxKind.DefaultKeyword);

  for (const decl of node.declarationList.declarations) {
    if (!ts.isIdentifier(decl.name) || !decl.initializer) continue;
    const varName = decl.name.text;
    state.topLevelVars.set(varName, decl.initializer);
    if (isExportedNamed) {
      const err = validateExportedStoryDecl(varName, decl.initializer);
      if (err) {
        state.csfError = err;
        return;
      }
      state.named.push(varName);
    }
  }
}

function isExportedFunctionDeclaration(
  node: ts.Node
): node is ts.FunctionDeclaration {
  return (
    ts.isFunctionDeclaration(node) &&
    hasModifierKind(node, ts.SyntaxKind.ExportKeyword)
  );
}

function inspectStoryStatement(node: ts.Node, state: StoryAstCollection): void {
  if (state.csfError) return;
  if (ts.isVariableStatement(node)) {
    inspectVariableStatement(node, state);
    return;
  }
  if (isExportedFunctionDeclaration(node)) {
    const fnName = node.name?.text ?? 'anonymous';
    state.csfError = `Story export '${fnName}' uses legacy CSF1/CSF2 function declaration; stories must be CSF3 objects`;
    return;
  }
  if (ts.isExportAssignment(node) && !node.isExportEquals) {
    state.defaultExportExpr = node.expression;
  }
}

export function collectStoryAstInfo(
  sourceFile: ts.SourceFile
): StoryAstCollection {
  const state: StoryAstCollection = {
    topLevelVars: new Map<string, ts.Expression>(),
    defaultExportExpr: null,
    named: [],
    csfError: null,
  };
  ts.forEachChild(sourceFile, (node) => inspectStoryStatement(node, state));
  return state;
}
