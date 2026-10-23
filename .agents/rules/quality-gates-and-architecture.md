---
trigger: always_on
description: Mandatory architectural guardrails, Haskell-grade functional purity rules, and first-time-right quality gate instructions for the Reapt React component library.
---

# Architectural Guardrails & First-Time-Right Quality Gates

This repository (`reapt`) enforces a zero-tolerance, Haskell-grade architectural fortress for a framework-agnostic React component library. Every commit and push is gated by 20 static analysis checks (`pnpm run lint`), strict Conventional Commits (`commitlint.config.mjs`), and 4 test suites (`pnpm run test`: unit 100% coverage, StrykerJS mutation testing `>= 95%`, Storybook browser tests, and Playwright Storybook WCAG 2.2 AA E2E tests).

Attempting to bypass rules with AST hacks, key permutations, type casts, linter suppression comments, config edits, or tautological tests will immediately fail the build. Follow this guide to write code that passes every quality gate on the first attempt.

---

## 1. Absolute Prohibitions (Never Attempt These)

1. **Never use ESLint suppression comments**:
   * `@eslint-community/eslint-comments/no-use` is configured with `allow: []` across `src/`, `tests/`, and `scripts/`.
   * `/* eslint-disable */`, `// eslint-disable-next-line`, and `// eslint-enable` are strictly forbidden. Fix the underlying code instead.
2. **Never tamper with quality gates, linter scripts, or configs to make a build pass**:
   * Modifying `scripts/**`, `eslint.config.js`, `commitlint.config.mjs`, `stryker.config.mjs`, `.dependency-cruiser.cjs`, or `knip.json` is blocked by the pre-commit hook (`scripts/verify-config-lock.ts`) unless explicitly requested and approved by the user (`ALLOW_CONFIG_EDIT=1`).
   * All guardian scripts and ESLint plugins in `scripts/**` must be written in strict TypeScript (`.ts`). Untyped `.js`, `.mjs`, and `.cjs` files in `scripts/` are forbidden.
3. **Never add unused dependencies or unpinned version specifiers**:
   * `knip` enforces zero unused files, exports, or dependencies. Do not dump unused packages into `knip.json`.
   * `scripts/lint-deprecated-deps.ts` forbids deprecated packages (direct or transitive in `pnpm-lock.yaml`) and forbids unpinned version specifiers (`"latest"`, `"*"`, `"next"`) in `package.json`.
4. **Never leak secrets or production stack traces**:
   * `scripts/lint-secrets.ts` and `secretlint` scan the workspace for credentials, tokens, and private keys.
   * Error boundaries must never render `error.stack` in production; always guard stack traces behind `isDev = import.meta.env.DEV`.
5. **Never write lazy or unscoped commit messages (`commitlint.config.mjs`)**:
   * Every commit message must follow `<type>(<scope>): <subject>` with a non-empty architectural scope (`scope-empty: [2, 'never']`) from `ARCHITECTURAL_SCOPES`: `ui`, `tokens`, `exports`, `lib`, `i18n`, `ci`, `lint`, `theme`, `test`, `docs`, `deps`, `config`, `security`, `a11y`, `storybook`.
   * The commit `subject` must be at least **15 characters** (`subject-min-length: [2, 'always', 15]`) and the header at most 100 characters.

---

## 2. The 6 Formal Haskell-Grade Architectural Locks

### Lock 1: `no-as-cast-and-type-predicates` & Referential Transparency (`src/`)

`scripts/eslint/restricted-rules.ts` and `eslint.config.js` enforce pure functional programming and total functions across `src/`:

* **Zero Unsafe Type Coercions (`unsafeCoerce` Ban)**:
  * `as T` (`TSAsExpression`, except `as const`), angle-bracket casts (`<T>x`), and non-null assertions (`x!`) are strictly forbidden in `src/`.
  * Manual type predicates (`x is T` / `TSTypePredicate`) are forbidden in `src/` to prevent unsound type narrowing. Use discriminated unions or total conversion functions (e.g., `resolveLocale(value: string): Locale`).
* **Immutability & Pure Control Flow**:
  * Mutable variable bindings (`let`, `var`) and variable/property reassignments (`AssignmentExpression`) are forbidden in `src/`. Use `const` bindings exclusively.
  * Imperative loops (`for`, `for..in`, `for..of`, `while`, `do..while`) are forbidden in `src/`. Use declarative functional transformations (`.map()`, `.filter()`, `.reduce()`).
  * Mutating collection methods (`.push()`, `.pop()`, `.shift()`, `.unshift()`, `.splice()`, `.sort()`, `.reverse()`, `.fill()`, `.copyWithin()`) are forbidden in `src/`. Use immutable alternatives (`.toSorted()`, `.toSpliced()`, `.toReversed()`, `.concat()`).
  * `else` and `else if` branches (`IfStatement[alternate!=null]` and `no-else-return`) are forbidden in `src/`. Use early returns or declarative expressions.
* **Total Functions (Zero Runtime Exceptions in Pure Modules)**:
  * `throw` (`ThrowStatement`) and `try / catch` (`TryStatement`) are forbidden across `src/`.

### Lock 2: `strict-i18n-strings` & Translation Entropy (`en` <-> `fr`)

* **Total Ban on Hardcoded User-Facing Strings in `.tsx` (Inside & Outside JSX/Functions)**:
  * `scripts/eslint/restricted-rules.ts` (`restrictedSyntaxRules` and `tsxStrictI18nSyntaxRules`) blocks:
    * Raw JSX text (`<Box>Hello</Box>`), JSX string literals (`<Box>{'Hello'}</Box>`), and JSX template literals (`<Box>{`Hello`}</Box>`).
    * String expressions in JSX (`{'Hello ' + name}`, `{String('Hello')}`, `{['Hello']}`).
    * Prose strings or capitalized UI literals (`'Bonjour'`, `'Submit'`, `'Mon texte'`) assigned to variables, object properties, array elements, return statements, or default parameters **anywhere** in a `.tsx` file — including module-scope constants outside functions.
    * Hardcoded strings in `alt`, `aria-label`, `aria-placeholder`, `aria-roledescription`, `aria-valuetext`, or `title`.
* **Translation Entropy Verification (`scripts/lint-mdx-purity.ts`)**:
  * `parseA11yStringsFromSource` and `validateI18nDictionaryEntropy` parse the AST of `src/i18n/strings.ts` and verify that:
    1. Every key in `A11Y_STRINGS.en` exists in `A11Y_STRINGS.fr` (and vice-versa) with non-empty values.
    2. No alphabetical phrase (`/[a-zA-Z]{3,}/`) is copy-pasted untranslated between `en` and `fr`.

### Lock 3: `md3-color-pairing` (Algebraic Material Design 3 Color Pairing)

The `m3-tokens/enforce-color-pairing` rule in `scripts/eslint/m3-tokens-plugin.ts` (backed by `MD3_COLOR_PAIRINGS` in `scripts/eslint/ast-helpers.ts`) enforces Material Design 3 color algebra:

* Whenever a `cva()` or `sva()` recipe `base` block sets `bg` or `backgroundColor` to an MD3 container/surface token, it **must** explicitly declare the paired `color` token in the same block:
  * `primary` -> `onPrimary`
  * `primaryContainer` -> `onPrimaryContainer`
  * `secondary` -> `onSecondary`
  * `secondaryContainer` -> `onSecondaryContainer`
  * `tertiary` -> `onTertiary`
  * `tertiaryContainer` -> `onTertiaryContainer`
  * `error` -> `onError`
  * `errorContainer` -> `onErrorContainer`
  * `background` -> `onBackground`
  * `surface`, `surfaceDim`, `surfaceBright`, `surfaceContainerLowest`, `surfaceContainerLow`, `surfaceContainer`, `surfaceContainerHigh`, `surfaceContainerHighest` -> `onSurface` (or `onSurfaceVariant`)
  * `surfaceVariant` -> `onSurfaceVariant` (or `onSurface`)
  * `inverseSurface` -> `inverseOnSurface`
* Any mismatched `bg` + `color` pairing on a recipe object or JSX element (e.g., `bg="surfaceContainer" color="onPrimary"`) is immediately rejected.

### Lock 4: `true-atomic-purity` (UI Primitives, Hook Bans, Atomic Design Hierarchy & Barrel Exports)

* **Ban on Intrinsic HTML Elements, `<panda.div>`, and `panda('div')` Factories**:
  * Raw lowercase HTML elements (`<div>`, `<span>`, `<button>`, etc.) are forbidden in JSX except M3 custom elements (`<m3e-*>`, `<md-*>`).
  * Generic `<panda.div>`, `<panda.span>`, `<panda.button>`, `<panda.meta>`, aliased `<p.div>`, and factory calls `panda('div', ...)` (`CallExpression[callee.name="panda"]`) are strictly forbidden.
  * Use dedicated Panda layout primitives (`<Box>`, `<Flex>`, `<Grid>`, `<Stack>`, `<HStack>`, `<VStack>`, `<Center>`, `<Container>`) from `styled-system/jsx`, semantic landmarks (`<panda.main>`, `<panda.section>`, `<panda.h1>`, `<panda.pre>`, `<panda.code>`), and `@m3e/react` components.
* **Ban on Imperative Effect Hooks in UI**:
  * Importing or calling `useEffect` or `useLayoutEffect` is forbidden across `src/components/**`.
* **Strict Downward Atomic Hierarchy (`eslint-plugin-boundaries` & `.dependency-cruiser.cjs`)**:
  * `src/components/atoms/**`: **100% stateless pure functions**. All React hooks (`useState`, `useReducer`, `useContext`, `useRef`, etc.) are forbidden in `atoms/`. May only import from `tokens`, `theme`, `i18n`, `types`.
  * `src/components/molecules/**`: May compose `atoms`, `tokens`, `theme`, `i18n`, `types`.
  * `src/components/organisms/**`: May compose `molecules` and `atoms`.
  * `src/components/templates/**`: Pure spatial geometry and `ReactNode` slots only. Forbidden from importing `src/i18n/`.
  * `src/index.ts` (`lint:exports` via `scripts/lint-exports.ts`): Must explicitly re-export 100% of public components, hooks, tokens, i18n helpers, and TypeScript types in `src/` without wildcard (`export *`) exports.

### Lock 5: `ast-recipe-dedup` (Commutative Panda CSS Recipe Deduplication)

The `panda-recipes/enforce-recipe-usage` rule in `scripts/eslint/panda-recipes-plugin.ts`:

* Limits inline style props to **max 3** per Panda JSX element or `css()` call, bans conditional expressions (ternaries/logical operators) in style props, and bans JSX prop spreading (`{...props}`).
* Requires `defaultVariants` whenever `variants` is defined in `cva()` / `sva()`, and requires every slot in `sva({ slots: [...] })` to be styled under `base`.
* **Canonical Commutative Deduplication**: Extracts and alphabetically sorts `property=token` pairs from every `cva()` and `sva()` `base` block (`extractCanonicalStylePairs`). If two recipe blocks share **3 or more identical `property=token` pairs** — even with permuted key order — ESLint reports a `duplicateRecipeBlock` violation. Reuse canonical recipes (such as `surfaceCard` from `styled-system/recipes`) instead of duplicating style definitions.

### Lock 6: `test-assertion-purity` & StrykerJS Mutation Testing (Anti-Fraud Unit & Integration Testing)

In `tests/**/*.{ts,tsx}`, `eslint.config.js` and `stryker.config.mjs` forbid:

* Skipped, focused, or todo tests (`it.skip`, `test.only`, `it.todo`).
* Hollow test blocks without an `expect(...)` call.
* **Weak or tautological assertions**: `.toBeTruthy()`, `.toBeFalsy()`, `.toBeDefined()`, `.toMatchSnapshot()`, and `.toMatchInlineSnapshot()`. Always assert concrete values (`.toBe()`, `.toEqual()`, `.toStrictEqual()`, `.toContain()`, `.toHaveLength()`).
* **Module mocking**: `vi.mock()` and `jest.mock()` are forbidden. Test real module compositions or inject dependencies explicitly via function parameters.
* **Surviving Mutants (`pnpm run test:mutation`)**: StrykerJS (`stryker.config.mjs`) mutates `src/**` with `@stryker-mutator/vitest-runner` and enforces a strict `break: 95` mutation score threshold. Every conditional branch, fallback expression, and status code in `src/` must be killed by a concrete unit test assertion.

---

## 3. Code Complexity, Size Limits & Guardian Script Constraints

Every module is subject to strict KISS and DRY (`jscpd` threshold `0`) constraints in `eslint.config.js`:

| Metric | Production Code (`src/**`) | Guardian Scripts (`scripts/**`) & Tests (`tests/**`) |
| --- | --- | --- |
| **Cyclomatic complexity (`complexity`)** | `<= 3` | `<= 8` |
| **Max nesting depth (`max-depth`)** | `<= 1` (and zero `else`) | `<= 3` |
| **Max lines per function (`max-lines-per-function`)** | `<= 28` | `<= 64` (`scripts/**`) |
| **Max lines per file (`max-lines`)** | `<= 150` (`<= 256` for `src/tokens/**`) | `<= 256` (`scripts/**`) |
| **Max parameters per function (`max-params`)** | `<= 3` | `<= 3` |

* **Guardian Script Independence & TDD (`scripts/**`)**:
  * `.dependency-cruiser.cjs` (`scripts-independence` via `depcruise src scripts`) forbids `scripts/**` from importing runtime modules from `src/` or `tests/`. Guardian scripts inspect `src/` via the TypeScript Compiler AST (`ts.createSourceFile`).
  * Both `scripts/lint-tdd-companions.ts` and `scripts/verify-tdd-staged.ts` enforce that **every module in `src/**` and `scripts/**`** has an active unit test companion in `tests/unit/*.test.{ts,tsx}` and that modifying any `src/` or `scripts/` file stages its corresponding unit test.

---

## 4. `mise` Toolchain, Shell Aliases & Task Runner (`mise.toml`)

`mise` manages the repository's runtime toolchain, interactive shell aliases, and project tasks in `mise.toml`:

* **Pinned Tools (`[tools]`)**:
  * `node = "26"` (`>=26.0.0`)
  * `pnpm = "latest"`
  * `snyk = "latest"`
* **Interactive Shell Aliases (`[shell_alias]`)** (automatically loaded on directory entry when `mise activate` is enabled in the shell):
  * `cmd <script>` -> `pnpm run <script>` (e.g., `cmd storybook`, `cmd check:quick`, `cmd test:quick`, `cmd lint`, `cmd build`)
  * `storybook` / `sb` -> `pnpm run storybook` (launches Storybook dev server on port `6006`)
* **Mise Tasks (`[tasks]`)** (runnable via `mise <task>`, `mise run <task>`, or `cmd <task>`):

| Command (`cmd`) | `mise` Task / Shorthand | Underlying `pnpm` Script | Purpose |
| --- | --- | --- | --- |
| `cmd <script>` | `mise cmd <script>` | `pnpm run <script>` | Run any script defined in `package.json` |
| `cmd storybook` (`sb`) | `mise storybook` (`mise sb`) | `pnpm run storybook` | Launch Storybook dev server on port `6006` |
| `cmd dev` | `mise dev` | `pnpm run dev` | Launch Storybook dev server on port `6006` |
| `cmd check:quick` | `mise check:quick` (`mise cq`) | `pnpm run check:quick` | **Tier 1**: Fast static checks + unit tests (~1s cached) |
| `cmd check:commit` | `mise check:commit` (`mise cc`) | `pnpm run check:commit` | **Tier 2**: Pre-commit gates + 100% unit coverage (~2s cached) |
| `cmd check:push` | `mise check:push` (`mise cp`) | `pnpm run check:push` | **Tier 3**: All 20 lint gates + all 4 test suites |
| `cmd check` | `mise check` | `pnpm run check` | Alias for `check:push` |
| `cmd test:quick` | `mise test:quick` (`mise tq`) | `pnpm run test:quick` | Run cached unit tests only (`vitest run --project=unit`) |
| `cmd test:tdd` | `mise test:tdd` | `pnpm run test:tdd` | Run unit tests in watch mode |
| `cmd test` | `mise test` | `pnpm run test` | Run all 4 test suites (`coverage`, `mutation`, `stories`, `e2e`) |
| `cmd lint` | `mise lint` | `pnpm run lint` | Run all Wireit static analysis gates |
| `cmd lint:fix` | `mise lint:fix` | `pnpm run lint:fix` | Run ESLint `--fix`, `knip --fix`, and Prettier `--write` |
| `cmd format` | `mise format` (`mise fmt`) | `pnpm run format` | Format codebase with Prettier (cached) |
| `cmd build` | `mise build` | `pnpm run build` | Build library (`dist/`) and Storybook (`storybook-static/`) |
| `cmd clean` | `mise clean` | `pnpm run clean` | Remove build, coverage, cache, and report artifacts |

---

## 5. Complete Reference of Quality Gates & 3-Tier Cached Verification

All lint, build, and test gates are orchestrated via **Wireit** (`package.json`) with fine-grained input globs, output fingerprinting (`.wireit/`), and persistent tool caches:
* **Vite & Vitest**: `node_modules/.cache/vite`
* **StrykerJS Incremental Mutation**: `node_modules/.cache/stryker/incremental.json` (`incremental: true` in `stryker.config.mjs`)
* **TypeScript Incremental**: `node_modules/.cache/tsbuildinfo/`
* **ESLint & Prettier Metadata**: `node_modules/.cache/eslint/` & `node_modules/.cache/prettier/.prettiercache`
* **Dependency Cruiser & Knip**: `node_modules/.cache/dependency-cruiser` & `node_modules/.cache/knip/`

### The 20 Static Analysis & Commit Gates

| Gate | Command / Script | Enforced Invariant |
| --- | --- | --- |
| **1. ESLint (`lint:eslint`)** | `cmd lint:eslint` | Zero warnings, 6 AST architectural locks, cognitive/cyclomatic complexity, SonarJS, unicorn, JSX-a11y |
| **2. Prettier (`lint:prettier`)** | `cmd lint:prettier` | Deterministic code formatting across all source, config, and doc files |
| **3. TypeScript (`lint:typecheck`)** | `cmd lint:typecheck` | Strict incremental typechecking across `tsconfig.app.json`, `tsconfig.node.json`, and `tsconfig.lib.json` |
| **4. Knip (`lint:knip`)** | `cmd lint:knip` | Zero unused files, unused exports, or unused dependencies |
| **5. Dependency Cruiser (`lint:depcruise`)** | `cmd lint:depcruise` | Zero circular dependencies, atomic layer hierarchy, and `scripts/` independence |
| **6. Deprecated Deps (`lint:deprecated`)** | `cmd lint:deprecated` | Zero deprecated packages in `pnpm-lock.yaml` and zero unpinned version ranges (`latest`, `*`) |
| **7. Security Audit (`lint:security`)** | `cmd lint:security` | Zero known vulnerabilities via `pnpm audit --prod` and Snyk policy check |
| **8. Secret Scanner (`lint:secrets`)** | `cmd lint:secrets` | Zero leaked credentials, private keys, or high-entropy secrets (`secretlint` + custom scanner) |
| **9. Copy-Paste Detector (`lint:jscpd`)** | `cmd lint:jscpd` | Zero code duplication (`0%` threshold in `.jscpd.json`) |
| **10. Markdown Structure (`lint:markdown`)** | `cmd lint:markdown` | Remark lint + pure Markdown validation (no raw HTML tags, balanced code fences & `:::` divs) |
| **11. MDX & i18n Entropy (`lint:mdx`)** | `cmd lint:mdx` | Zero JavaScript logic in `.mdx` files and 100% `en` <-> `fr` translation dictionary parity/entropy |
| **12. Sonar (`lint:sonar`)** | `cmd lint:sonar` | SonarQube scanner verification when `SONAR_TOKEN` / `SONAR_HOST_URL` are present |
| **13. TDD Companions (`lint:tdd`)** | `cmd lint:tdd` | Every module in `src/**` and `scripts/**` has a non-empty unit test in `tests/unit/*.test.{ts,tsx}` |
| **14. Storybook Coverage (`lint:storybook`)** | `cmd lint:storybook` | Every UI component in `src/components/**`, `src/i18n/**`, and `src/theme/**` has a `.stories.tsx` file |
| **15. Error Boundaries (`lint:boundaries`)** | `cmd lint:boundaries` | Root/composite trees wrap children in an Error Boundary and never leak `error.stack` in production |
| **16. Barrel Exports (`lint:exports`)** | `cmd lint:exports` | `src/index.ts` explicitly exports 100% of public components, hooks, tokens, i18n helpers, and types |
| **17. Bundle Size (`lint:size`)** | `cmd lint:size` | Library ESM bundle and CSS stay strictly within `.size-limit.json` budgets (`<= 50 kB` JS, `<= 25 kB` CSS) |
| **18. Config Lock (`verify-config-lock.ts`)** | Pre-commit hook | Blocks unapproved edits (`ALLOW_CONFIG_EDIT=1`) to `scripts/`, linter configs, and `.husky/` |
| **19. Staged TDD Lock (`verify-tdd-staged.ts`)** | Pre-commit hook | Requires staging the companion `tests/unit/*.test.{ts,tsx}` whenever a `src/` or `scripts/` file is staged |
| **20. Commitlint (`commitlint.config.mjs`)** | Commit-msg hook | Enforces `<type>(<scope>): <subject>` with valid architectural scope and subject `>= 15` chars |

### The 4 Test Suites (`cmd test` / `mise test` / `pnpm run test`)

| Suite | Command | Threshold / Scope |
| --- | --- | --- |
| **1. Unit & Coverage (`test:coverage`)** | `cmd test:coverage` | **100%** statements, branches, functions, and lines across `src/**` (Vitest V8) |
| **2. Mutation (`test:mutation`)** | `cmd test:mutation` | **>= 95%** mutation score (`break: 95`) via incremental StrykerJS (`stryker.config.mjs`) |
| **3. Storybook Browser (`test:stories`)** | `cmd test:stories` | Headless Chromium Playwright component tests for all `.stories.tsx` files |
| **4. Accessibility E2E (`test:e2e`)** | `cmd test:e2e` | Playwright + `@axe-core/playwright` zero-violation WCAG 2.2 AA & responsive geometry checks |

### 3-Tier Verification Workflow

1. **Tier 1 — Quick Check for AI Agents & Inner-Loop TDD (`cmd check:quick` / `mise cq` / `pnpm run check:quick`)**:
   * Runs fast static checks (`lint:eslint`, `lint:typecheck`, `lint:boundaries`, `lint:exports`, `lint:storybook`, `lint:tdd`, `lint:mdx`) + unit tests (`test:unit`) in a single parallel Wireit graph (~1s cached).
   * Use `cmd test:quick` (`mise tq` / `pnpm run test:quick`) when you only want to run cached unit tests (`vitest run --project=unit`).
2. **Tier 2 — Serious Pre-Commit Gate (`cmd check:commit` / `mise cc` / `pnpm run check:commit`)**:
   * Automatically runs on `git commit` (`.husky/pre-commit`) alongside `lint-staged`. Executes incremental `tsc`, `depcruise`, `knip`, `jscpd`, `secretlint`, `boundaries`, `exports`, `storybook`, `tdd`, `mdx`, `markdown`, and `test:coverage` (100% unit coverage) in a single parallel Wireit graph (~2s cached).
3. **Tier 3 — Full Pre-Push & CI Fortress (`cmd check:push` / `mise cp` / `pnpm run check:push`)**:
   * Automatically runs on `git push` (`.husky/pre-push`). Executes all 20 static analysis gates (`pnpm run lint`, including `lint:size`, `lint:deprecated`, and `lint:security`) and all 4 test suites (`pnpm run test`: unit coverage, incremental StrykerJS mutation testing `>= 95%`, Storybook headless Chromium, and Playwright Storybook axe WCAG 2.2 AA).

```bash
# Launch Storybook dev server (port 6006)
cmd storybook        # or: sb | mise sb | pnpm run storybook

# Rapid iteration during coding (Tier 1 quick check)
cmd check:quick      # or: mise cq | pnpm run check:quick

# Fast unit tests only
cmd test:quick       # or: mise tq | pnpm run test:quick

# Pre-commit serious verification (format + Tier 2 commit checks)
cmd format && cmd check:commit   # or: mise fmt && mise cc

# Full pre-push verification (Tier 3: all 20 lint gates + all 4 test suites)
cmd check:push       # or: mise cp | pnpm run check:push
```
