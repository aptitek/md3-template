/**
 * StrykerJS Mutation Testing Configuration
 * Enforces a >= 95% mutation score threshold across component library logic,
 * strategic error boundaries, and i18n layers.
 */
export default {
  testRunner: 'vitest',
  plugins: ['@stryker-mutator/vitest-runner'],
  vitest: {
    configFile: 'vite.config.ts',
    related: false,
  },
  concurrency: 4,
  ignorePatterns: [
    'dist',
    'build',
    'storybook-static',
    'coverage',
    'reports',
    'playwright-report',
    'test-results',
    '.wireit',
    '.agents',
  ],
  mutate: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.stories.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/types/**',
    '!src/tokens/**',
    '!src/index.ts',
  ],
  ignoreStatic: true,
  incremental: true,
  incrementalFile: 'node_modules/.cache/stryker/incremental.json',
  coverageAnalysis: 'perTest',
  reporters: ['clear-text', 'progress', 'json'],
  jsonReporter: {
    fileName: 'reports/mutation/mutation.json',
  },
  tempDirName: '.stryker-tmp',
  cleanTempDir: 'always',
  thresholds: {
    high: 95,
    low: 90,
    break: 95,
  },
};
