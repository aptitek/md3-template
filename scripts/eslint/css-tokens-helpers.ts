/**
 * Typed AST Helpers for Material Design 3 CSS Token & Native Preservation Plugin
 */
import {
  DEBUG_NEON_HEX_COLORS,
  SOLARIZED_HEX_COLORS,
  STANDARD_SEMANTIC_COLOR_TOKENS,
} from './ast-helpers.ts';

export interface CssAstNode {
  readonly type: string;
  readonly name?: string | { readonly name?: string };
  readonly value?: string | { readonly children?: readonly CssAstNode[] };
  readonly property?: string;
  readonly important?: boolean;
  readonly prelude?: { readonly children?: readonly CssAstNode[] };
  readonly block?: { readonly children?: readonly CssAstNode[] };
  readonly children?: readonly CssAstNode[];
}

export interface CssRuleContext {
  readonly sourceCode: {
    getText(node?: CssAstNode | object): string;
  };
  report(descriptor: {
    readonly node: CssAstNode;
    readonly messageId: string;
    readonly data?: Readonly<Record<string, string>>;
  }): void;
}

export const COLOR_FUNCS: ReadonlySet<string> = new Set(
  'rgb,rgba,hsl,hsla,hwb,lab,lch,oklab,oklch,color'.split(',')
);

export const COLOR_PROPS: ReadonlySet<string> = new Set(
  'color,background-color,border-color,outline-color,fill,stroke'.split(',')
);

export const ALLOWED_COLOR_IDS: ReadonlySet<string> = new Set(
  'transparent,currentcolor,inherit,initial,unset,none'.split(',')
);

const THEME_TOKEN_PREFIXES: readonly string[] =
  '--theme-,--colors-,--md-sys-color-,--m3e-,--fancy-switch-,--switch-,--vertical-nav-bar-,--vertical-app-bar-,--map-pin-,--ticker-,--print-page-,--shape-,--number-picker-,--email-field-,--segmented-chip-,--pill-chip-,--hold-button-,--hold-,--mesh-,--holo-,--aurora-,--color-,--social-,--shadows-'.split(
    ','
  );

export function getNodeName(node: CssAstNode): string {
  if (typeof node.name === 'string') return node.name;
  return node.name?.name ?? '';
}

function isOverrideSelectorChild(child: CssAstNode): boolean {
  const n = getNodeName(child);
  if (child.type === 'ClassSelector') {
    return (
      n === 'override' || n.startsWith('override-') || n.endsWith('-override')
    );
  }
  return (
    child.type === 'AttributeSelector' &&
    (n === 'data-override' || n === 'override')
  );
}

export function isOverrideSelector(selector?: CssAstNode): boolean {
  return selector?.children?.some(isOverrideSelectorChild) ?? false;
}

export function isNativeComponent(name: string): boolean {
  return name.startsWith('m3e-') || name.startsWith('md-');
}

function checkSelectorChild(child: CssAstNode, context: CssRuleContext): void {
  const childName = getNodeName(child);
  if (child.type === 'TypeSelector' && isNativeComponent(childName)) {
    context.report({
      node: child,
      messageId: 'unscopedComponent',
      data: { name: childName },
    });
  } else if (child.type === 'PseudoElementSelector' && childName === 'part') {
    const firstArg = child.children?.[0];
    const name = (
      typeof firstArg?.value === 'string' ? firstArg.value : 'unknown'
    ).trim();
    context.report({ node: child, messageId: 'unscopedPart', data: { name } });
  }
}

export function checkRuleSelectors(
  node: CssAstNode,
  context: CssRuleContext
): void {
  for (const s of node.prelude?.children ?? []) {
    if (s.type === 'Selector' && !isOverrideSelector(s)) {
      for (const c of s.children ?? []) checkSelectorChild(c, context);
    }
  }
}

export function isUniversalSelector(selector: CssAstNode): boolean {
  return Boolean(
    selector.children?.some(
      (c) => c.type === 'TypeSelector' && getNodeName(c) === '*'
    )
  );
}

export function isThemeTokenVar(varName: string): boolean {
  return THEME_TOKEN_PREFIXES.some((prefix) => varName.startsWith(prefix));
}

export function isColorProperty(prop: string): boolean {
  return (
    COLOR_PROPS.has(prop) ||
    prop.endsWith('-color') ||
    prop.startsWith('border') ||
    prop.startsWith('outline') ||
    prop === 'box-shadow' ||
    prop === 'background'
  );
}

export function getDeclarationValueChildren(
  node: CssAstNode
): readonly CssAstNode[] {
  return node.value && typeof node.value === 'object' && node.value.children
    ? node.value.children
    : [];
}

function parseCssVarText(
  varText: string
): { readonly varName: string; readonly fallback: string } | null {
  const t = varText.trim();
  if (!t.startsWith('var(') || !t.endsWith(')')) return null;
  const [rawVar = '', ...rest] = t.slice(4, -1).split(',');
  const varName = rawVar.trim();
  return varName.startsWith('--')
    ? { varName, fallback: rest.join(',').trim() }
    : null;
}

function reportVarViolations(
  child: CssAstNode,
  prop: string,
  context: CssRuleContext
): void {
  const parsed = parseCssVarText(context.sourceCode.getText(child));
  if (!parsed) return;
  if (
    !isThemeTokenVar(parsed.varName) &&
    (COLOR_PROPS.has(prop) || prop.endsWith('-color'))
  ) {
    context.report({
      node: child,
      messageId: 'invalidThemeColor',
      data: { value: parsed.varName },
    });
  }
  if (
    parsed.fallback &&
    (parsed.fallback.startsWith('#') || /^(rgb|hsl)/i.test(parsed.fallback))
  ) {
    context.report({
      node: child,
      messageId: 'rawColorFallback',
      data: { value: parsed.fallback },
    });
  }
}

function checkThemeFunctionNode(
  child: CssAstNode,
  prop: string,
  context: CssRuleContext
): void {
  const rawName = getNodeName(child);
  if (COLOR_FUNCS.has(rawName.toLowerCase())) {
    context.report({
      node: child,
      messageId: 'invalidThemeColor',
      data: { value: `${rawName}(...)` },
    });
  } else if (rawName.toLowerCase() === 'var') {
    reportVarViolations(child, prop, context);
  }
}

export function checkThemeChildNode(
  child: CssAstNode,
  prop: string,
  context: CssRuleContext
): void {
  if (child.type === 'Hash') {
    const val = typeof child.value === 'string' ? child.value : '';
    context.report({
      node: child,
      messageId: 'invalidThemeColor',
      data: { value: `#${val}` },
    });
    return;
  }
  if (child.type === 'Function') {
    checkThemeFunctionNode(child, prop, context);
    return;
  }
  const rawName = getNodeName(child);
  if (
    child.type === 'Identifier' &&
    COLOR_PROPS.has(prop) &&
    !ALLOWED_COLOR_IDS.has(rawName.toLowerCase())
  ) {
    context.report({
      node: child,
      messageId: 'invalidThemeColor',
      data: { value: rawName },
    });
  }
}

export const STANDARD_THEME_TOKEN_SUFFIXES: readonly string[] =
  STANDARD_SEMANTIC_COLOR_TOKENS.map((token) =>
    token.replaceAll(/[A-Z]/g, (ch) => `-${ch.toLowerCase()}`)
  );

const CANONICAL_SOLARIZED_VARS: ReadonlySet<string> = new Set(
  '--colors-base03,--colors-base02,--colors-base01,--colors-base00,--colors-base0,--colors-base1,--colors-base2,--colors-base3,--colors-yellow,--colors-orange,--colors-red,--colors-magenta,--colors-violet,--colors-blue,--colors-cyan,--colors-green'.split(
    ','
  )
);

export function isAllowedPaletteHexDeclaration(
  prop: string,
  hexWithHash: string
): boolean {
  const hex = hexWithHash.toLowerCase();
  if (CANONICAL_SOLARIZED_VARS.has(prop)) return SOLARIZED_HEX_COLORS.has(hex);
  return prop.startsWith('--colors-neon-') && DEBUG_NEON_HEX_COLORS.has(hex);
}

export function checkExhaustiveCssRule(
  node: CssAstNode,
  context: CssRuleContext,
  seenModes: Set<string>
): void {
  const selector = node.prelude
    ? context.sourceCode.getText(node.prelude).trim()
    : ':root';
  const props = new Set(
    (node.block?.children ?? [])
      .map((decl) => decl.property?.toLowerCase() ?? '')
      .filter(Boolean)
  );
  if ([...props].some((p) => p.startsWith('--theme-'))) {
    recordSeenThemeModes(selector, seenModes);
  }
  for (const prefix of ['--theme-', '--md-sys-color-']) {
    if (![...props].some((p) => p.startsWith(prefix))) continue;
    const missing = STANDARD_THEME_TOKEN_SUFFIXES.map(
      (s) => `${prefix}${s}`
    ).filter((token) => !props.has(token));
    if (missing.length > 0) {
      context.report({
        node,
        messageId: 'missingThemeTokens',
        data: { selector, missing: missing.slice(0, 5).join(', ') },
      });
    }
  }
}

function recordSeenThemeModes(selector: string, seenModes: Set<string>): void {
  seenModes.add('any');
  for (const key of ['solarized', 'debug', 'light', 'dark']) {
    if (selector.includes(key)) seenModes.add(key);
  }
}
