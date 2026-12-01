import { createServer, type Server } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import {
  getThemePaletteHexes,
  toThemeCssVariables,
} from '../../src/theme/theme-engine.ts';
import {
  THEME_MODES,
  THEME_NAMES,
  type ThemeMode,
  type ThemeName,
} from '../../src/tokens/md3.ts';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

interface StorybookIndexEntry {
  readonly id: string;
  readonly type: string;
  readonly title: string;
  readonly name: string;
}

const THEME_MODE_COMBINATIONS: ReadonlyArray<{
  readonly theme: ThemeName;
  readonly mode: ThemeMode;
}> = THEME_NAMES.flatMap((theme) =>
  THEME_MODES.map((mode) => ({ theme, mode }))
);

function getAllStorybookStories(staticDir: string): StorybookIndexEntry[] {
  const indexJsonPath = resolve(staticDir, 'index.json');
  const raw = JSON.parse(readFileSync(indexJsonPath, 'utf-8')) as {
    readonly entries?: Readonly<Record<string, StorybookIndexEntry>>;
  };
  return Object.values(raw.entries ?? {}).filter(
    (entry) => entry.type === 'story'
  );
}

function resolveStaticFilePath(
  normalizedRoot: string,
  rawUrl: string = '/'
): string | null {
  const cleanUrl = rawUrl.split('?')[0] || '/';
  const relativeTarget = cleanUrl === '/' ? 'index.html' : cleanUrl.slice(1);
  const fullPath = resolve(normalizedRoot, relativeTarget);
  if (!fullPath.startsWith(`${normalizedRoot}${sep}`)) {
    return null;
  }
  return existsSync(fullPath) && statSync(fullPath).isFile() ? fullPath : null;
}

function startStaticServer(rootDir: string): Promise<{
  server: Server;
  baseUrl: string;
}> {
  const normalizedRoot = resolve(rootDir);
  return new Promise((resolvePromise) => {
    const server = createServer((req, res) => {
      const fullPath = resolveStaticFilePath(normalizedRoot, req.url);
      if (!fullPath) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = extname(fullPath);
      void readFile(fullPath).then((content) => {
        res.writeHead(200, {
          'Content-Type': MIME_TYPES[ext] ?? 'application/octet-stream',
        });
        res.end(content);
      });
    });

    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      resolvePromise({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

const toHexByte = (n: number): string =>
  Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, '0');

function parseNumericChannels(nums: number[], scale: number): string | null {
  if (nums.length < 3 || (nums.length >= 4 && nums[3] === 0)) return null;
  return `#${toHexByte(nums[0] * scale)}${toHexByte(nums[1] * scale)}${toHexByte(nums[2] * scale)}`;
}

function parseComputedColorToHex(raw: string): string | null {
  const val = raw.trim().toLowerCase();
  if (!val || val === 'none' || val === 'transparent') return null;
  const nums = (val.match(/[\d.]+/g) ?? []).map(Number);
  if (val.startsWith('rgb')) return parseNumericChannels(nums, 1);
  if (val.startsWith('color(srgb')) return parseNumericChannels(nums, 255);
  return val;
}

function formatPaletteViolation(
  target: { readonly ctx: string; readonly tag: string },
  entry: readonly [string, string],
  allowedSet: ReadonlySet<string>
): string | null {
  const hex = parseComputedColorToHex(entry[1]);
  if (!hex || allowedSet.has(hex)) return null;
  const kind =
    hex === '#ffffff' || hex === '#000000'
      ? 'Forbidden pure white/black'
      : 'Non-theme color';
  return `${target.ctx} ${kind} ${hex} on <${target.tag}>.${entry[0]}`;
}

async function collectStoryElementColors(
  page: Page,
  target: { readonly theme: ThemeName; readonly mode: ThemeMode },
  themeVars: Readonly<Record<string, string>>
): Promise<Array<{ tag: string; entries: Array<[string, string]> }>> {
  return page.evaluate(
    ({ activeTheme, activeMode, vars }) => {
      document.documentElement.dataset.theme = activeTheme;
      document.documentElement.dataset.colorMode = activeMode;
      document.documentElement.style.setProperty('color-scheme', activeMode);
      for (const [k, v] of Object.entries(vars)) {
        document.documentElement.style.setProperty(k, v);
      }
      const collect = (root: ParentNode): Element[] =>
        Array.from(root.querySelectorAll('*')).flatMap((el) =>
          el.shadowRoot ? [el, ...collect(el.shadowRoot)] : [el]
        );
      const rootEl = document.querySelector('#storybook-root');
      const all = [
        document.documentElement,
        document.body,
        ...(rootEl ? collect(rootEl) : []),
      ];
      return all.map((el) => {
        const s = globalThis.getComputedStyle(el);
        const entries: Array<[string, string]> = [
          ['color', s.color],
          ['backgroundColor', s.backgroundColor],
        ];
        if (s.borderTopStyle !== 'none' && s.borderTopWidth !== '0px') {
          entries.push(['borderTopColor', s.borderTopColor]);
        }
        if (el instanceof SVGElement) {
          entries.push(['fill', s.fill], ['stroke', s.stroke]);
        }
        return { tag: el.tagName.toLowerCase(), entries };
      });
    },
    { activeTheme: target.theme, activeMode: target.mode, vars: themeVars }
  );
}

async function auditStoryPaletteAndContrast(
  page: Page,
  storyId: string,
  target: { readonly theme: ThemeName; readonly mode: ThemeMode }
): Promise<string[]> {
  const allowedSet = new Set(
    getThemePaletteHexes(target.theme).map((h) => h.toLowerCase())
  );
  const cssVars = toThemeCssVariables(target.theme, target.mode);
  const elements = await collectStoryElementColors(page, target, cssVars);
  const ctx = `[${storyId}][${target.theme}:${target.mode}]`;
  return elements.flatMap(({ tag, entries }) =>
    entries
      .map((entry) => formatPaletteViolation({ ctx, tag }, entry, allowedSet))
      .filter((msg): msg is string => Boolean(msg))
  );
}

async function readHoverChipOpacity(page: Page): Promise<string> {
  return page
    .locator('[data-testid="vertical-app-bar-chip-space"]')
    .evaluate((el) => getComputedStyle(el).opacity);
}

async function readLeftHoverSeamPx(page: Page): Promise<number> {
  return page.evaluate(() => {
    const entry = document.querySelector(
      '[data-testid="vertical-app-bar-item-space"]'
    );
    const chipEl = document.querySelector(
      '[data-testid="vertical-app-bar-chip-space"]'
    );
    const ind = entry
      ?.querySelector('m3e-nav-item')
      ?.shadowRoot?.querySelector('.indicator');
    if (!chipEl || !ind) return 99;
    return Math.abs(
      chipEl.getBoundingClientRect().left - ind.getBoundingClientRect().right
    );
  });
}

async function analyzeAccessibility(page: Page) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      return await new AxeBuilder({ page })
        .include('#storybook-root')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
    } catch (error) {
      if (
        attempt === 4 ||
        !(error instanceof Error) ||
        !error.message.includes('Axe is already running')
      ) {
        throw error;
      }
      await page.waitForTimeout(150);
    }
  }
  return { violations: [] };
}

test.describe('Component Library Build & Storybook E2E WCAG 2.2 AA & Theme Palette Gates', () => {
  test('emits ESM library bundle, CSS stylesheet, and TypeScript declarations into dist/', () => {
    const distDir = resolve(process.cwd(), 'dist');
    expect(existsSync(resolve(distDir, 'index.js'))).toBe(true);
    expect(existsSync(resolve(distDir, 'style.css'))).toBe(true);
    expect(existsSync(resolve(distDir, 'index.d.ts'))).toBe(true);
  });

  test('verifies all Storybook stories across debug and solarized themes (light and dark modes) for WCAG 2.2 AA contrast and zero non-theme or pure white/black colors', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const staticDir = resolve(process.cwd(), 'storybook-static');
    const stories = getAllStorybookStories(staticDir);
    expect(stories.length).toBeGreaterThanOrEqual(7);

    const { server, baseUrl } = await startStaticServer(staticDir);

    try {
      for (const story of stories) {
        for (const target of THEME_MODE_COMBINATIONS) {
          await page.goto(
            `${baseUrl}/iframe.html?id=${story.id}&viewMode=story&theme=${target.theme}&mode=${target.mode}&globals=theme:${target.theme};colorMode:${target.mode}`
          );
          await expect(page.locator('#storybook-root')).toBeAttached();

          const paletteViolations = await auditStoryPaletteAndContrast(
            page,
            story.id,
            target
          );
          expect(paletteViolations).toEqual([]);

          const axeResults = await analyzeAccessibility(page);
          expect(axeResults.violations).toEqual([]);
        }
      }
    } finally {
      server.close();
    }
  });

  test('verifies VerticalAppBar compact hover flyout pill chip fuses seamlessly on left and right rails', async ({
    page,
  }) => {
    const staticDir = resolve(process.cwd(), 'storybook-static');
    const { server, baseUrl } = await startStaticServer(staticDir);

    try {
      await page.goto(
        `${baseUrl}/iframe.html?id=molecules-verticalappbar--default-compact&viewMode=story&theme=solarized&mode=light`
      );
      const chip = page.locator('[data-testid="vertical-app-bar-chip-space"]');
      await expect(chip).toHaveAttribute('role', 'tooltip');
      expect(await readHoverChipOpacity(page)).toBe('0');

      await page.locator('[data-testid="vertical-app-bar-item-space"]').hover();
      await expect.poll(() => readHoverChipOpacity(page)).toBe('1');
      expect(await readLeftHoverSeamPx(page)).toBeLessThanOrEqual(0.5);

      await page.goto(
        `${baseUrl}/iframe.html?id=molecules-verticalappbar--right-docked&viewMode=story&theme=solarized&mode=dark`
      );
      await page.locator('[data-testid="vertical-app-bar-item-space"]').hover();
      await expect.poll(() => readHoverChipOpacity(page)).toBe('1');
    } finally {
      server.close();
    }
  });
});
