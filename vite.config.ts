/// <reference types="vitest/config" />
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mdx from '@mdx-js/rollup';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vite';

const dirname =
  import.meta.dirname ?? path.dirname(fileURLToPath(import.meta.url));
const isStryker =
  Boolean(process.env.STRYKER_MUTATOR_RUNNER) ||
  process.argv.some((arg) => arg.includes('stryker')) ||
  dirname.includes('.stryker-tmp');

export default defineConfig({
  cacheDir: 'node_modules/.cache/vite',
  plugins: [
    mdx(),
    ...(isStryker
      ? [
          {
            name: 'stryker-vitest-v5-testname-compat',
            configureVitest({ project }: { project: { config: object } }) {
              let pattern: RegExp | undefined;
              Object.defineProperty(project.config, 'testNamePattern', {
                configurable: true,
                enumerable: true,
                get: () => pattern,
                set: (value: RegExp | undefined) => {
                  pattern =
                    value instanceof RegExp
                      ? RegExp(
                          value.source.replace(/ /g, '(?: > | )'),
                          value.flags
                        )
                      : value;
                },
              });
            },
          },
        ]
      : []),
  ],
  resolve: {
    tsconfigPaths: true,
    alias: {
      'styled-system': path.resolve(dirname, './styled-system'),
      '~': path.resolve(dirname, './src'),
    },
  },
  build: {
    lib: {
      entry: path.resolve(dirname, 'src/index.ts'),
      name: 'Reapt',
      formats: ['es'],
      fileName: () => 'index.js',
      cssFileName: 'style',
    },
    rollupOptions: {
      external: [
        'react',
        'react-dom',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        /^@m3e\//,
        /^i18next/,
        'react-i18next',
      ],
    },
  },
  test: {
    passWithNoTests: false,
    ...(isStryker
      ? {
          testTimeout: 15000,
          include: ['tests/unit/**/*.test.{ts,tsx}'],
          exclude: [
            'tests/unit/architecture-enforcement.test.ts',
            'tests/unit/css-lint.test.ts',
            'tests/unit/markdown-lint.test.ts',
            'tests/unit/md3-tokens.test.ts',
            'tests/unit/security-and-deprecation.test.ts',
            'tests/unit/storybook-enforcement.test.ts',
            'tests/unit/tdd-enforcement.test.ts',
          ],
          environment: 'node',
        }
      : {
          coverage: {
            provider: 'v8',
            reporter: ['text', 'json-summary', 'html'],
            include: ['src/**/*.{ts,tsx}'],
            exclude: [
              'src/index.ts',
              'src/**/*.d.ts',
              'src/**/*.stories.{ts,tsx}',
              'src/types/**',
              'src/content/**',
              'src/**/types.ts',
              'src/**/*.types.ts',
            ],
            thresholds: {
              lines: 95,
              branches: 90,
              functions: 95,
              statements: 95,
              perFile: true,
            },
          },
          projects: [
            {
              resolve: {
                alias: {
                  'styled-system': path.resolve(dirname, './styled-system'),
                  '~': path.resolve(dirname, './src'),
                },
              },
              test: {
                name: 'unit',
                testTimeout: 15000,
                include: [
                  'src/**/*.{test,spec}.{ts,tsx}',
                  'tests/unit/**/*.{test,spec}.{ts,tsx}',
                ],
                environment: 'node',
              },
            },
            {
              extends: true,
              optimizeDeps: {
                include: [
                  '@m3e/react/button',
                  '@m3e/react/chips',
                  '@m3e/react/icon',
                  '@m3e/react/shape',
                  '@m3e/react/switch',
                ],
              },
              plugins: [
                storybookTest({
                  configDir: path.join(dirname, '.storybook'),
                  disableAddonDocs: false,
                }),
              ],
              test: {
                name: 'storybook',
                browser: {
                  enabled: true,
                  headless: true,
                  provider: playwright({}),
                  instances: [
                    {
                      browser: 'chromium',
                    },
                  ],
                },
              },
            },
          ],
        }),
  },
});
