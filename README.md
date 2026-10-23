# Reapt

Material Design 3, Solarized, and Panda CSS React component library with strict Haskell-grade architectural quality gates.

## Usage in Any React Project

Install the library and import components, tokens, or error boundaries alongside the bundled stylesheet:

```tsx
import { ErrorBoundaryView, StrategicSectionBoundary, md3Tokens } from 'reapt';
import 'reapt/style.css';
```

## Quality Gates

- **ESLint v10**: Strict TypeScript, React, ARIA (`eslint-plugin-jsx-a11y`), Security, Atomic Design Hierarchy (`eslint-plugin-atomic-design`), Architectural Boundaries (`eslint-plugin-boundaries`), Panda CSS (`@pandacss/eslint-plugin`), CSS Tokens (`@eslint/css` + `css-tokens`), and MD3 Tokens (`m3-tokens`).
- **TypeScript**: Strict incremental composite type-checking across library, node, and `.d.ts` declaration configs (`--incremental` `.tsbuildinfo` cached in `node_modules/.cache/tsbuildinfo/`).
- **Library Barrel Exports**: Mechanically enforces that 100% of public components, hooks, i18n utilities, tokens, and types in `src/` are explicitly re-exported from `src/index.ts` and that `package.json` declares canonical ESM + CSS entrypoints (`lint:exports` via `scripts/lint-exports.ts`).
- **Strategic Error Boundaries**: Mechanically enforces that `ErrorBoundaryView`, `StrategicSectionBoundary`, and `resolveErrorInfo` are implemented with `role="alert"` and `data-error-boundary`, redact stack traces in production, and are exported from the library barrel (`lint:boundaries` via `scripts/lint-error-boundaries.ts`).
- **Dependency Cruiser**: Zero circular dependencies, zero orphans, and strict Atomic Design layer isolation (`--cache node_modules/.cache/dependency-cruiser`).
- **Zero Deprecated Dependencies**: Enforces zero deprecated direct or transitive dependencies across `package.json` and `pnpm-lock.yaml` (`lint:deprecated` via `scripts/lint-deprecated-deps.ts`).
- **Security & Vulnerability Audit (Snyk + pnpm audit)**: Enforces zero vulnerabilities via `pnpm audit` and Snyk CLI (`lint:security` / `lint:snyk` via `scripts/lint-security.ts` and `mise.toml`).
- **Knip**: Zero unused files, exports, or dependencies (`--cache`).
- **JSCPD**: Zero code duplication (`threshold: 0`).
- **Size Limit**: Library ESM (`dist/index.js`) and CSS (`dist/style.css`) bundle size budgets.
- **Markdown & MDX Purity**: `remark-lint` + structural validator (`lint-markdown-structure.ts`) and MDX styling / i18n translation entropy validator (`lint-mdx-purity.ts`).
- **TDD & Storybook Coverage**: 100% source module test companion enforcement (`lint-tdd-companions.ts`), pre-commit TDD staging verification (`verify-tdd-staged.ts`), and 100% component CSF3 Storybook coverage (`lint-storybook-coverage.ts`).
- **Testing, Coverage & Mutation**: Vitest unit tests (95% line/function/statement, 90% branch per-file coverage), incremental StrykerJS mutation testing (`>= 95%` threshold), Storybook browser tests, and Playwright E2E + Axe WCAG 2.2 AA accessibility verification.
- **3-Tier Cached Verification**: Wireit input/output fingerprinting paired with Vite/Vitest (`node_modules/.cache/vite`), Stryker incremental (`node_modules/.cache/stryker/incremental.json`), ESLint, Prettier, TypeScript, Knip, and Dependency Cruiser caches across `check:quick` (AI agents), `check:commit` (pre-commit), and `check:push` (pre-push/CI).

## Commands

```bash
pnpm run dev
pnpm run check:quick
pnpm run check:commit
pnpm run check:push
pnpm run lint
pnpm run test
pnpm run build
```
