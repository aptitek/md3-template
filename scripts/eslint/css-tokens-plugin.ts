/**
 * Material Design 3 CSS Token & Native Preservation Plugin
 * Enforces native component preservation, forbids unscoped overrides,
 * eliminates CSS anti-patterns (!important, transition: all, raw colors),
 * and bans Tailwind directives.
 */
import type { ESLint } from 'eslint';
import {
  ALLOWED_COLOR_IDS,
  checkExhaustiveCssRule,
  checkRuleSelectors,
  checkThemeChildNode,
  COLOR_FUNCS,
  COLOR_PROPS,
  type CssAstNode,
  type CssRuleContext,
  getDeclarationValueChildren,
  getNodeName,
  isAllowedPaletteHexDeclaration,
  isColorProperty,
  isOverrideSelector,
  isUniversalSelector,
} from './css-tokens-helpers.ts';

const TRANSITION_PROPS: ReadonlySet<string> = new Set([
  'transition',
  'transition-property',
]);

function checkTransitionDeclaration(
  node: CssAstNode,
  currentRuleIsUniversal: boolean,
  context: CssRuleContext
): void {
  const prop = node.property?.toLowerCase() ?? '';
  if (TRANSITION_PROPS.has(prop)) {
    if (currentRuleIsUniversal) {
      context.report({ node, messageId: 'noUniversalTransition' });
    }
    const hasAll = getDeclarationValueChildren(node).some(
      (c) => c.type === 'Identifier' && getNodeName(c).toLowerCase() === 'all'
    );
    if (hasAll) context.report({ node, messageId: 'noTransitionAll' });
    return;
  }
  if (prop === 'animation' && currentRuleIsUniversal) {
    context.report({ node, messageId: 'noUniversalTransition' });
  }
}

function reportRawColor(
  ctx: CssRuleContext,
  node: CssAstNode,
  value: string
): void {
  ctx.report({ node, messageId: 'noRawColor', data: { value } });
}

function checkCustomPropertyRawColor(
  node: CssAstNode,
  prop: string,
  context: CssRuleContext
): void {
  const rawText = node.value
    ? context.sourceCode.getText(node.value as object).trim()
    : '';
  const hexMatch = /#[0-9a-fA-F]{3,8}\b/.exec(rawText);
  if (hexMatch && !isAllowedPaletteHexDeclaration(prop, hexMatch[0])) {
    reportRawColor(context, node, hexMatch[0]);
  }
  const fnMatch = /\b(rgba?|hsla?|oklch|lab|lch)\s*\(/i.exec(rawText);
  if (fnMatch) reportRawColor(context, node, `${fnMatch[1]}(...)`);
}

function checkRawColorDeclaration(
  node: CssAstNode,
  context: CssRuleContext
): void {
  const prop = node.property?.toLowerCase() ?? '';
  if (prop.startsWith('--')) {
    checkCustomPropertyRawColor(node, prop, context);
    return;
  }
  if (!COLOR_PROPS.has(prop)) return;
  for (const child of getDeclarationValueChildren(node)) {
    const idName = getNodeName(child);
    if (
      child.type === 'Identifier' &&
      !ALLOWED_COLOR_IDS.has(idName.toLowerCase())
    ) {
      reportRawColor(context, child, idName);
    }
  }
}

function defineCssRule(
  messages: Readonly<Record<string, string>>,
  create: (
    context: CssRuleContext
  ) => Readonly<Record<string, (node: CssAstNode) => void>>
) {
  return { meta: { type: 'problem', messages }, create };
}

export const cssTokensPlugin = {
  meta: { name: 'eslint-plugin-css-tokens' },
  rules: {
    'no-unscoped-component-override': defineCssRule(
      {
        unscopedComponent:
          'Direct override of native component "<{{name}}>" is forbidden. Let native MD3 styles shine through, or scope with "[data-override]" or ".override-*".',
        unscopedPart:
          'Direct override of component shadow part "::part({{name}})" is forbidden. Scope with "[data-override]" or ".override-*".',
      },
      (context) => ({
        Rule: (node) => checkRuleSelectors(node, context),
      })
    ),
    'no-scoped-important': defineCssRule(
      {
        noImportant:
          'Anti-pattern "!important" is forbidden. Component styles must shine through without brute-force overrides. Overrides must be explicitly scoped via "[data-override]" or ".override-*".',
      },
      (context) => ({
        Rule(node) {
          if (node.prelude?.children?.some(isOverrideSelector)) return;
          for (const d of node.block?.children ?? []) {
            if (d.important)
              context.report({ node: d, messageId: 'noImportant' });
          }
        },
      })
    ),
    'no-raw-colors': defineCssRule(
      {
        noRawColor:
          'Raw color "{{value}}" detected in CSS. Use canonical Solarized/Neon palette variables or semantic design tokens (var(--...)) instead.',
      },
      (context) => ({
        Declaration: (node) => checkRawColorDeclaration(node, context),
        Hash(node) {
          const val = typeof node.value === 'string' ? node.value : '';
          reportRawColor(context, node, `#${val}`);
        },
        Function(node) {
          const fnName = getNodeName(node);
          if (COLOR_FUNCS.has(fnName.toLowerCase())) {
            reportRawColor(context, node, `${fnName}(...)`);
          }
        },
      })
    ),
    'no-unperformant-transitions': defineCssRule(
      {
        noTransitionAll:
          'Anti-pattern "transition: all" detected. Explicitly list animated properties (e.g. opacity, transform) to prevent layout thrashing.',
        noUniversalTransition:
          'Universal selector "*" cannot have transitions or animations. This degrades rendering performance and triggers layout thrashing.',
      },
      (context) => ({
        Rule(node) {
          const isUniv =
            node.prelude?.children?.some(isUniversalSelector) ?? false;
          for (const d of node.block?.children ?? []) {
            checkTransitionDeclaration(d, isUniv, context);
          }
        },
      })
    ),
    'no-raw-font-family': defineCssRule(
      {
        noRawFont:
          'Raw font-family "{{value}}" detected. Use design tokens (var(--font-family-*)) instead.',
      },
      (context) => ({
        Declaration(node) {
          const prop = node.property?.toLowerCase() ?? '';
          if (prop !== 'font-family' || !node.value) return;
          const text = context.sourceCode.getText(node.value as object).trim();
          if (
            !text.includes('var(') &&
            !['inherit', 'initial', 'unset', 'system-ui'].includes(text)
          ) {
            context.report({
              node,
              messageId: 'noRawFont',
              data: { value: text },
            });
          }
        },
      })
    ),
    'no-tailwind-directives': defineCssRule(
      {
        noTailwind:
          'Tailwind directive "@{{name}}" is forbidden. This project enforces Panda CSS and Material Design 3 tokens.',
        noTailwindImport:
          'Importing Tailwind CSS is forbidden. This project enforces Panda CSS and Material Design 3 tokens.',
      },
      (context) => ({
        Atrule(node) {
          const name = getNodeName(node).toLowerCase();
          if (name === 'theme' || name === 'apply') {
            context.report({ node, messageId: 'noTailwind', data: { name } });
          } else if (
            name === 'import' &&
            node.prelude &&
            /tailwind/i.test(context.sourceCode.getText(node.prelude))
          ) {
            context.report({ node, messageId: 'noTailwindImport' });
          }
        },
      })
    ),
    'enforce-theme': defineCssRule(
      {
        invalidThemeColor:
          'Color "{{value}}" does not conform to the theme system. Use pure Solarized theme variables (var(--theme-*), var(--colors-*), var(--md-sys-color-*), var(--m3e-*)) or allowed keywords (transparent, currentColor, inherit).',
        rawColorFallback:
          'Raw color fallback "{{value}}" detected inside theme variable. Remove raw fallbacks to ensure 100% pure Solarized theme adherence.',
      },
      (context) => ({
        Declaration(node) {
          const prop = node.property?.toLowerCase();
          if (!prop || !isColorProperty(prop)) return;
          for (const child of getDeclarationValueChildren(node)) {
            checkThemeChildNode(child, prop, context);
          }
        },
      })
    ),
    'enforce-exhaustive-themes': defineCssRule(
      {
        missingThemeTokens:
          'Theme selector "{{selector}}" is not exhaustive over standard semantic tokens. Missing: {{missing}}.',
        missingThemeMode:
          'Theme stylesheet is missing required theme mode definitions: {{modes}}.',
      },
      (context) => {
        const seenModes = new Set<string>();
        return {
          Rule: (node) => checkExhaustiveCssRule(node, context, seenModes),
          'StyleSheet:exit'(node) {
            if (seenModes.size === 0) return;
            const missing = ['solarized', 'debug', 'light', 'dark'].filter(
              (m) => !seenModes.has(m)
            );
            if (missing.length > 0) {
              context.report({
                node,
                messageId: 'missingThemeMode',
                data: { modes: missing.join(', ') },
              });
            }
          },
        };
      }
    ),
  },
} as unknown as ESLint.Plugin;
