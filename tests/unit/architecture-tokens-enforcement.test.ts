import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

describe('MUI Deprecation & Token Enforcement', () => {
  const eslint = new ESLint({ overrideConfigFile: 'eslint.config.js' });

  it('rejects deprecated MUI, Emotion, and Tailwind imports', async () => {
    const code = `
import { Button } from '@mui/material';
import styled from '@emotion/styled';
import tailwindcss from '@tailwindcss/vite';
export { Button, styled, tailwindcss };
`;
    const results = await eslint.lintText(code, {
      filePath: 'src/MuiComponent.tsx',
    });
    const messages = results[0]?.messages.map((m) => m.message) ?? [];
    expect(messages.some((m) => m.includes('MUI is deprecated'))).toBe(true);
    expect(messages.some((m) => m.includes('Emotion is prohibited'))).toBe(
      true
    );
    expect(messages.some((m) => m.includes('Tailwind CSS is disallowed'))).toBe(
      true
    );
  });

  it('prohibits inline style attributes', async () => {
    const code = `
import { Flex } from 'styled-system/jsx';
export function StyledComp() {
  return <Flex style={{ padding: 10 }} />;
}
`;
    const results = await eslint.lintText(code, {
      filePath: 'src/StyledComp.tsx',
    });
    const messages = results[0]?.messages.map((m) => m.message) ?? [];
    expect(
      messages.some((m) =>
        m.includes('Inline `style` attributes are prohibited')
      )
    ).toBe(true);
  });

  it('prohibits hardcoded colors and shape radii in both objects and JSX attributes outside token variables', async () => {
    const code = `
import { Box } from 'styled-system/jsx';
export const badStyles = { color: '#ff00aa' };
export function BadTokensJsx() {
  return <Box bg="#ff00aa" rounded="99px" />;
}
`;
    const results = await eslint.lintText(code, {
      filePath: 'src/badStyles.tsx',
    });
    const messages = results[0]?.messages.map((m) => m.message) ?? [];
    expect(messages.filter((m) => m.includes('Hardcoded color'))).toHaveLength(
      2
    );
    expect(
      messages.some((m) => m.includes("Non-standard corner radius '99px'"))
    ).toBe(true);
  });

  it('enforces downward-only Atomic Design hierarchy via eslint-plugin-atomic-design and boundaries', async () => {
    const code = `
import { ErrorBoundaryView } from '../components/organisms/error-boundary.tsx';
export { ErrorBoundaryView };
`;
    const results = await eslint.lintText(code, {
      filePath: 'src/tokens/badToken.ts',
    });
    const ruleIds = results[0]?.messages.map((m) => m.ruleId) ?? [];
    expect(ruleIds).toContain('atomic-design/hierarchical-import');
    expect(ruleIds).toContain('boundaries/dependencies');
  });

  it('enforces Panda CSS recipes over conditional style props, >3 inline style props, JSXSpreadAttribute, css={{ ... }} / css() abuse, styled-system/patterns imports, and incomplete recipe configs', async () => {
    const code = `
import { css, cva, sva } from 'styled-system/css';
import { Box, Grid, HStack } from 'styled-system/jsx';
import { flex } from 'styled-system/patterns';

export const badCva = cva({
  base: { bg: 'surface' },
  variants: { tone: { primary: { bg: 'primary' } } },
});

export const badSva = sva({
  slots: ['root', 'orphanSlot'],
  base: { root: { padding: '4' } },
  variants: { size: { sm: { root: { padding: '2' } } } },
  defaultVariants: { size: 'sm' },
});

export function BadInlineStyles({
  active,
  extraProps,
}: {
  readonly active: boolean;
  readonly extraProps: Record<string, unknown>;
}) {
  const inlineClass = css({
    padding: '4',
    margin: '2',
    bg: active ? 'primary' : 'surface',
    color: 'onSurface',
  });
  const varBypass = css(extraProps);
  return (
    <Grid
      className={flex()}
      padding="4"
      margin="2"
      bg={active ? 'primary' : 'surface'}
      color="onSurface"
    >
      <HStack className={inlineClass} data-bypass={varBypass} {...extraProps} />
      <Box
        css={{
          padding: '4',
          margin: '2',
          bg: active ? 'primary' : 'surface',
          color: 'onSurface',
        }}
      />
    </Grid>
  );
}
`;
    const results = await eslint.lintText(code, {
      filePath: 'src/BadRecipeComp.tsx',
    });
    const messages = results[0]?.messages.map((m) => m.message) ?? [];
    expect(
      messages.some((m) =>
        m.includes(
          'Importing pattern functions from styled-system/patterns is prohibited'
        )
      )
    ).toBe(true);
    expect(
      messages.some((m) =>
        m.includes("defines 'variants' without 'defaultVariants'")
      )
    ).toBe(true);
    expect(
      messages.some((m) =>
        m.includes("Slot 'orphanSlot' in slot recipe has no styles")
      )
    ).toBe(true);
    expect(
      messages.some((m) =>
        m.includes("Conditional expression in style prop 'bg' is forbidden")
      )
    ).toBe(true);
    expect(
      messages.filter((m) =>
        m.includes("Conditional expression in style prop 'css.bg' is forbidden")
      )
    ).toHaveLength(2);
    expect(
      messages.filter((m) =>
        m.includes('JSX spread attributes are forbidden on Panda layout')
      )
    ).toHaveLength(2);
    expect(
      messages.filter((m) => m.includes('JSX element has 4 inline style props'))
    ).toHaveLength(3);
  });
});
