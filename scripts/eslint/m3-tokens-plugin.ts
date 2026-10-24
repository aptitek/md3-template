/**
 * Material Design 3 Design Tokens Enforcement Plugin
 * Enforces tokenized motion, shape corner radii, typography, color tokens,
 * and exhaustive multi-theme semantic token definitions.
 */
import type { ESLint, Rule } from 'eslint';
import {
  checkJsxColorPairing,
  checkObjectColorPairing,
  createPropAndJsxListener,
  DEBUG_NEON_HEX_COLORS,
  type EstreeAstNode,
  getCalleeIdentifierName,
  getPropertyByName,
  getPropertyKeyName,
  type PropTarget,
  REQUIRED_THEME_CONDITIONS,
  SOLARIZED_HEX_COLORS,
  STANDARD_SEMANTIC_COLOR_TOKENS,
  type TypedRuleContext,
  unwrapTsExpression,
} from './ast-helpers.ts';

const APPROVED_NUM_CORNERS = [0, 4, 8, 12, 16, 20, 28, 32, 48, 9999];
const APPROVED_SHAPE_CORNERS: ReadonlySet<string | number> = new Set([
  ...APPROVED_NUM_CORNERS,
  ...APPROVED_NUM_CORNERS.flatMap((n) => [String(n), `${n}px`]),
  ...'50%,100%,none,extraSmall,small,medium,large,extraLarge,full,inherit,initial,unset'.split(
    ','
  ),
]);
const CORNER_PROPERTIES: ReadonlySet<string> = new Set(
  'borderRadius,borderTopLeftRadius,borderTopRightRadius,borderBottomLeftRadius,borderBottomRightRadius,borderStartStartRadius,borderStartEndRadius,borderEndStartRadius,borderEndEndRadius,rounded,roundedTop,roundedBottom,roundedLeft,roundedRight'.split(
    ','
  )
);
const TIMING_KEYS: ReadonlySet<string> = new Set(
  'ease,easing,transitionTimingFunction'.split(',')
);
const DURATION_KEYS: ReadonlySet<string> = new Set(
  'duration,transitionDuration'.split(',')
);
const ALLOWED_COLOR_KEYWORDS: ReadonlySet<string> = new Set(
  'transparent,inherit,currentColor'.split(',')
);
const HEX_REGEX = /^#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const FN_REGEX = /^(rgb|hsl|oklch|lab|lch)a?\s*\(/i;

function isApprovedPaletteHex(file: string, lowerHex: string): boolean {
  return (
    /src[\\/](tokens|theme)[\\/]/.test(file) &&
    (SOLARIZED_HEX_COLORS.has(lowerHex) || DEBUG_NEON_HEX_COLORS.has(lowerHex))
  );
}

function checkColorLiteral(node: EstreeAstNode, ctx: TypedRuleContext): void {
  const trimmed = typeof node.value === 'string' ? node.value.trim() : '';
  if (
    !trimmed ||
    trimmed.startsWith('var(--') ||
    ALLOWED_COLOR_KEYWORDS.has(trimmed) ||
    isApprovedPaletteHex(ctx.filename, trimmed.toLowerCase())
  ) {
    return;
  }
  if (HEX_REGEX.test(trimmed) || FN_REGEX.test(trimmed)) {
    ctx.report({ node, messageId: 'noRawColor', data: { value: trimmed } });
  }
}

function isDurationValue(val: unknown): boolean {
  return (
    typeof val === 'number' ||
    (typeof val === 'string' && /^\d+(ms|s)$/.test(val))
  );
}

const reportTargetValue = (
  ctx: TypedRuleContext,
  target: PropTarget,
  messageId: string
): void =>
  ctx.report({
    node: target.targetNode,
    messageId,
    data: { value: String(target.val) },
  });

function checkMotionProp(target: PropTarget, ctx: TypedRuleContext): void {
  const { propName, val } = target;
  if (
    TIMING_KEYS.has(propName) &&
    typeof val === 'string' &&
    /cubic-bezier/i.test(val)
  ) {
    reportTargetValue(ctx, target, 'noHardcodedBezier');
  } else if (DURATION_KEYS.has(propName) && isDurationValue(val)) {
    reportTargetValue(ctx, target, 'noHardcodedDuration');
  }
}

function checkCornerProp(target: PropTarget, ctx: TypedRuleContext): void {
  const { propName, val } = target;
  if (!CORNER_PROPERTIES.has(propName) || val === undefined) return;
  const ok =
    (typeof val === 'string' && val.startsWith('var(--')) ||
    ((typeof val === 'string' || typeof val === 'number') &&
      APPROVED_SHAPE_CORNERS.has(val));
  if (!ok) reportTargetValue(ctx, target, 'invalidCorner');
}

function checkFontFamilyProp(target: PropTarget, ctx: TypedRuleContext): void {
  const { propName, val } = target;
  if (
    (propName === 'fontFamily' || propName === 'font-family') &&
    typeof val === 'string' &&
    !val.includes('var(--font-family-') &&
    val !== 'inherit' &&
    val !== 'initial'
  ) {
    reportTargetValue(ctx, target, 'noRawFontFamily');
  }
}

function getUnwrappedProp(
  obj: EstreeAstNode | undefined,
  key: string
): EstreeAstNode | undefined {
  return unwrapTsExpression(
    (obj ? getPropertyByName(obj, key) : undefined)?.value as
      EstreeAstNode | undefined
  );
}

function hasRequiredConditions(condObj: EstreeAstNode | undefined): boolean {
  if (condObj?.type !== 'ObjectExpression') return false;
  const keys = new Set((condObj.properties ?? []).map(getPropertyKeyName));
  return (
    !keys.has('_debug') &&
    REQUIRED_THEME_CONDITIONS.every((cond) => keys.has(cond))
  );
}

function isValidTokenThemeEntry(valNode: EstreeAstNode | undefined): boolean {
  const unwrapped = unwrapTsExpression(valNode);
  if (unwrapped?.type === 'CallExpression') {
    return getCalleeIdentifierName(unwrapped) === 'bridgeToken';
  }
  return hasRequiredConditions(getUnwrappedProp(unwrapped, 'value'));
}

function reportMissingStandardTokens(
  obj: EstreeAstNode,
  ctx: TypedRuleContext
): void {
  const keys = new Set((obj.properties ?? []).map(getPropertyKeyName));
  const missing = STANDARD_SEMANTIC_COLOR_TOKENS.filter((t) => !keys.has(t));
  if (missing.length > 0) {
    ctx.report({
      node: obj,
      messageId: 'missingStandardToken',
      data: { missing: missing.slice(0, 5).join(', ') },
    });
  }
}

function checkSemanticVarDeclarator(
  decl: EstreeAstNode,
  ctx: TypedRuleContext
): void {
  if (decl.id?.name !== 'md3SemanticTokens') return;
  const colorsObj = getUnwrappedProp(unwrapTsExpression(decl.init), 'colors');
  if (!colorsObj) return;
  for (const prop of colorsObj.properties ?? []) {
    const key = getPropertyKeyName(prop);
    if (
      key &&
      !isValidTokenThemeEntry(prop.value as EstreeAstNode | undefined)
    ) {
      ctx.report({
        node: prop,
        messageId: 'incompleteTokenThemes',
        data: { token: key },
      });
    }
  }
  reportMissingStandardTokens(colorsObj, ctx);
}

function checkThemeModeObject(
  modesObj: EstreeAstNode,
  mode: string,
  ctx: TypedRuleContext
): void {
  const modeObj = getUnwrappedProp(modesObj, mode);
  if (modeObj?.type === 'ObjectExpression') {
    reportMissingStandardTokens(modeObj, ctx);
  } else {
    ctx.report({
      node: modesObj,
      messageId: 'incompleteTokenThemes',
      data: { token: mode },
    });
  }
}

function checkDefineThemeCall(
  node: EstreeAstNode,
  ctx: TypedRuleContext
): void {
  if (getCalleeIdentifierName(node) !== 'defineTheme') return;
  const firstArg = (node.arguments ?? [])[0] ?? undefined;
  const modesObj = getUnwrappedProp(unwrapTsExpression(firstArg), 'modes');
  if (modesObj?.type !== 'ObjectExpression') return;
  for (const mode of ['light', 'dark']) {
    checkThemeModeObject(modesObj, mode, ctx);
  }
}

const M3_MESSAGES: Readonly<Record<string, string>> = {
  noRawColor:
    "Hardcoded color '{{value}}' is prohibited. Use Material Design 3 tokens, CSS variables (var(--...)), or canonical Solarized/Debug Neon hex tokens.",
  invalidColorPairing:
    "MD3 Color Pairing violation: background '{{bg}}' cannot be paired with foreground '{{color}}'. Expected {{expected}}.",
  missingColorPairing:
    "MD3 Color Pairing violation: recipe base with background '{{bg}}' must explicitly declare paired foreground color ({{expected}}).",
  noHardcodedSpring:
    'Hardcoded spring physics detected. Use tokenized motion physics (M3_SPRINGS or tokens).',
  noHardcodedBezier:
    "Hardcoded cubic-bezier '{{value}}' detected. Use Material Design 3 easing tokens.",
  noHardcodedDuration:
    "Hardcoded animation duration '{{value}}' detected in transition. Use Material Design 3 duration tokens.",
  invalidCorner:
    "Non-standard corner radius '{{value}}' detected. Adhere to M3 shape tokens (0, 4, 8, 12, 16, 20, 28, 32, 48, 9999).",
  noRawFontFamily:
    "Raw font-family '{{value}}' detected. Use design tokens (var(--font-family-*)) instead.",
  missingStandardToken:
    'Theme or semantic token definition is not exhaustive over standard semantic tokens. Missing: {{missing}}.',
  incompleteTokenThemes:
    "Semantic color token or theme mode '{{token}}' must exhaustively define all required conditions (base, _light, _dark / light, dark) without _debug mode conditions.",
};

const m3Rule = (create: (context: TypedRuleContext) => Rule.RuleListener) => ({
  meta: { type: 'problem', messages: M3_MESSAGES },
  create,
});

export const m3TokensPlugin = {
  meta: { name: 'eslint-plugin-m3-tokens' },
  rules: {
    'no-hardcoded-colors': m3Rule((ctx) => ({
      Literal: (n: unknown) => checkColorLiteral(n as EstreeAstNode, ctx),
    })),
    'enforce-color-pairing': m3Rule((ctx) => ({
      ObjectExpression: (n: unknown) =>
        checkObjectColorPairing(n as EstreeAstNode, ctx),
      JSXOpeningElement: (n: unknown) =>
        checkJsxColorPairing(n as EstreeAstNode, ctx),
    })),
    'enforce-motion-tokens': m3Rule((ctx) =>
      createPropAndJsxListener(checkMotionProp, ctx)
    ),
    'enforce-shape-tokens': m3Rule((ctx) =>
      createPropAndJsxListener(checkCornerProp, ctx)
    ),
    'enforce-typography-tokens': m3Rule((ctx) =>
      createPropAndJsxListener(checkFontFamilyProp, ctx)
    ),
    'enforce-exhaustive-themes': m3Rule((ctx) => ({
      VariableDeclarator: (n: unknown) =>
        checkSemanticVarDeclarator(n as EstreeAstNode, ctx),
      CallExpression: (n: unknown) =>
        checkDefineThemeCall(n as EstreeAstNode, ctx),
    })),
  },
} as unknown as ESLint.Plugin;
