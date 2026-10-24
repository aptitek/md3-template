import { resolve } from 'node:path';
import { ESLint } from 'eslint';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import {
  hasExportedComponent,
  isComponentFile,
  isIgnored,
  isValidAtomicComponentPath,
  validateStorybookCoverage,
  validateStoryFile,
  validateStorySource,
} from '../../scripts/lint-storybook-coverage.ts';

describe('Storybook Coverage & Strict CSF3 Format Enforcement', () => {
  const eslint = new ESLint({ overrideConfigFile: 'eslint.config.js' });

  it('validates that 100% of repository components reside in atomic subfolders and have valid CSF3 Storybook stories', () => {
    const { errors, verified, componentFiles } = validateStorybookCoverage();
    expect(errors).toHaveLength(0);
    expect(componentFiles.length).toBeGreaterThanOrEqual(1);
    expect(verified.length).toBe(componentFiles.length);

    const componentNames = verified.map((v) => v.component);
    expect(componentNames).toContain(
      'src/components/organisms/error-boundary.tsx'
    );
    expect(
      isValidAtomicComponentPath('src/components/organisms/error-boundary.tsx')
    ).toBe(true);
    expect(isValidAtomicComponentPath('src/components/atoms/switch.tsx')).toBe(
      true
    );
    expect(
      isValidAtomicComponentPath('src/components/error-boundary.tsx')
    ).toBe(false);
  });

  it('correctly identifies React component files vs non-component files, including separate export { MyView } clauses', () => {
    expect(
      isComponentFile(resolve('src/components/organisms/error-boundary.tsx'))
    ).toBe(true);
    expect(isComponentFile(resolve('src/index.ts'))).toBe(false);
    expect(isComponentFile(resolve('src/tokens/md3.ts'))).toBe(false);

    const separateExportAst = ts.createSourceFile(
      'MyView.tsx',
      'function MyView() { return null; } export { MyView };',
      ts.ScriptTarget.Latest,
      true
    );
    expect(hasExportedComponent(separateExportAst)).toBe(true);
  });

  it('filters out ignored paths like main, stories, tests, and d.ts', () => {
    expect(isIgnored('src/main.tsx')).toBe(true);
    expect(
      isIgnored('src/components/organisms/error-boundary.stories.tsx')
    ).toBe(true);
    expect(isIgnored('src/components/organisms/error-boundary.test.tsx')).toBe(
      true
    );
    expect(isIgnored('src/types/mdx.d.ts')).toBe(true);
    expect(isIgnored('src/components/organisms/error-boundary.tsx')).toBe(
      false
    );
  });

  it('validates CSF3 structure on real stories', () => {
    const boundaryStory = validateStoryFile(
      resolve('src/components/organisms/error-boundary.stories.tsx')
    );
    expect(boundaryStory.valid).toBe(true);
    expect(boundaryStory.namedStories).toContain('ComponentError');
    expect(boundaryStory.namedStories).toContain('InfoBoundary');
    expect(boundaryStory.namedStories).toContain('RootErrorFrench');
    expect(boundaryStory.namedStories).toContain('SectionError');
  });

  it('detects failure when story file does not exist', () => {
    const result = validateStoryFile(resolve('src/NonExistent.stories.tsx'));
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/does not exist/);
  });

  it('rejects legacy storiesOf() CSF0 format, Template.bind({}) CSF2 format, and CSF1/2 function stories', () => {
    const csf0 = validateStorySource(
      `storiesOf('Button', module).add('Primary', () => <div />);`
    );
    expect(csf0.valid).toBe(false);
    expect(csf0.error).toContain('storiesOf()');

    const csf2Bind = validateStorySource(`
      const meta = { component: Comp };
      export default meta;
      const Template = (args) => <Comp {...args} />;
      export const Primary = Template.bind({});
    `);
    expect(csf2Bind.valid).toBe(false);
    expect(csf2Bind.error).toContain('Template.bind');

    const csf1Function = validateStorySource(`
      const meta = { component: Comp };
      export default meta;
      export const Primary = () => <Comp />;
    `);
    expect(csf1Function.valid).toBe(false);
    expect(csf1Function.error).toContain('CSF1/CSF2 function format');

    const missingComponentMeta = validateStorySource(`
      const meta = { title: 'MissingComponent' };
      export default meta;
      export const Primary = {};
    `);
    expect(missingComponentMeta.valid).toBe(false);
    expect(missingComponentMeta.error).toContain('component');
  });

  it('enforces CSF3 rules in ESLint for *.stories.tsx files', async () => {
    const badStory = `
const Template = () => null;
export const LegacyBound = Template.bind({});
export const LegacyArrow = () => null;
`;
    const results = await eslint.lintText(badStory, {
      filePath: 'src/components/Bad.stories.tsx',
    });
    const messages = results[0]?.messages.map((m) => m.message) ?? [];
    expect(messages.some((m) => m.includes('Template.bind'))).toBe(true);
    expect(messages.some((m) => m.includes('CSF1/CSF2 function stories'))).toBe(
      true
    );
  });
});
