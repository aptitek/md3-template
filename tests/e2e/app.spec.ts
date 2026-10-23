import { createServer, type Server } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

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
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] ?? 'application/octet-stream',
      });
      res.end(readFileSync(fullPath));
    });

    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      resolvePromise({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

test.describe('Component Library Build & Storybook E2E WCAG 2.2 AA Gates', () => {
  test('emits ESM library bundle, CSS stylesheet, and TypeScript declarations into dist/', () => {
    const distDir = resolve(process.cwd(), 'dist');
    expect(existsSync(resolve(distDir, 'index.js'))).toBe(true);
    expect(existsSync(resolve(distDir, 'style.css'))).toBe(true);
    expect(existsSync(resolve(distDir, 'index.d.ts'))).toBe(true);
  });

  test('renders ErrorBoundaryView stories in Storybook with zero axe WCAG 2.2 AA accessibility violations', async ({
    page,
  }) => {
    const staticDir = resolve(process.cwd(), 'storybook-static');
    const { server, baseUrl } = await startStaticServer(staticDir);

    try {
      await page.goto(
        `${baseUrl}/iframe.html?id=components-errorboundaryview--component-error&viewMode=story`
      );
      await expect(page.locator('#storybook-root h1')).toContainText('Error');

      const enScanResults = await new AxeBuilder({ page })
        .include('#storybook-root')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();

      expect(enScanResults.violations).toEqual([]);

      await page.goto(
        `${baseUrl}/iframe.html?id=components-errorboundaryview--root-error-french&viewMode=story`
      );
      await expect(page.locator('#storybook-root h1')).toContainText('Erreur');

      const frScanResults = await new AxeBuilder({ page })
        .include('#storybook-root')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();

      expect(frScanResults.violations).toEqual([]);
    } finally {
      server.close();
    }
  });
});
