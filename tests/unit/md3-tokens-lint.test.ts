import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

describe('MD3 Design Tokens & Theme Engine ESLint Enforcement', () => {
  const eslint = new ESLint({ overrideConfigFile: 'eslint.config.js' });

  it('enforces exhaustive theme tokens and canonical Solarized/Neon hex literals via ESLint in src/tokens/ and src/theme/', async () => {
    const validFileResults = await eslint.lintFiles([
      'src/tokens/md3.ts',
      'src/theme/theme-engine.ts',
    ]);
    expect(validFileResults.flatMap((r) => r.messages)).toEqual([]);

    const incompleteTokensCode = `
export const solarizedPalette = {
  base03: '#ffffff',
} as const;
export const md3SemanticTokens = {
  colors: {
    primary: {
      value: {
        base: solarizedPalette.base03,
        _light: solarizedPalette.base03,
      },
    },
  },
} as const;
export const badTheme = defineTheme({
  name: 'bad',
  label: 'Bad',
  palette: solarizedPalette,
  modes: {
    light: {
      primary: solarizedPalette.base03,
    },
  },
});
`;
    const badResults = await eslint.lintText(incompleteTokensCode, {
      filePath: 'src/tokens/bad-tokens.ts',
    });
    const messages = badResults[0]?.messages.map((m) => m.message) ?? [];
    expect(
      messages.some((m) =>
        m.includes("Hardcoded color '#ffffff' is prohibited")
      )
    ).toBe(true);
    expect(
      messages.some((m) =>
        m.includes('is not exhaustive over standard semantic tokens')
      )
    ).toBe(true);
    expect(
      messages.some((m) =>
        m.includes(
          "Semantic color token or theme mode 'primary' must exhaustively define all required conditions"
        )
      )
    ).toBe(true);
    expect(
      messages.some((m) =>
        m.includes(
          "Semantic color token or theme mode 'dark' must exhaustively define all required conditions"
        )
      )
    ).toBe(true);
  });
});
