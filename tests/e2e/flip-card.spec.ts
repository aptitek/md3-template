import { createServer, type Server } from 'node:http';
import { existsSync, statSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { expect, test } from '@playwright/test';

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

function startStaticServer(rootDir: string): Promise<{
  server: Server;
  baseUrl: string;
}> {
  const root = resolve(rootDir);
  return new Promise((done) => {
    const server = createServer((req, res) => {
      const clean = (req.url ?? '/').split('?')[0] || '/';
      const rel = clean === '/' ? 'index.html' : clean.slice(1);
      const full = resolve(root, rel);
      if (
        !full.startsWith(`${root}${sep}`) ||
        !existsSync(full) ||
        !statSync(full).isFile()
      ) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      void readFile(full).then((buf) => {
        res.writeHead(200, {
          'Content-Type': MIME[extname(full)] ?? 'application/octet-stream',
        });
        res.end(buf);
      });
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      done({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

test.describe('FlipCard Holographic Trading Card E2E Interactions', () => {
  test('syncs HoloDecorator layers, guards inner interactive elements, tilts on hover, and flips between independent front/back masks', async ({
    page,
  }) => {
    const { server, baseUrl } = await startStaticServer(
      resolve(process.cwd(), 'storybook-static')
    );

    try {
      await page.goto(
        `${baseUrl}/iframe.html?id=molecules-flipcard--holo-trading-card&viewMode=story&theme=solarized&mode=dark&globals=theme:solarized;colorMode:dark`
      );
      const card = page.locator('[data-testid="flip-card"]');
      await expect(card).toBeVisible();
      await expect(card).toHaveAttribute('data-flipped', 'false');

      const syncInfo = await page.evaluate(() => {
        const crest = document.querySelector(
          '[data-testid="card-holo-crest"]'
        ) as HTMLElement;
        const frontHolo = document.querySelector(
          '[data-testid="flip-card-front-holo"]'
        ) as HTMLElement;
        const backHolo = document.querySelector(
          '[data-testid="flip-card-back-holo"]'
        ) as HTMLElement;
        return {
          bgX: crest.style.getPropertyValue('--holo-bg-size-x'),
          frontMask:
            getComputedStyle(frontHolo).maskImage ||
            getComputedStyle(frontHolo).webkitMaskImage,
          backMask:
            getComputedStyle(backHolo).maskImage ||
            getComputedStyle(backHolo).webkitMaskImage,
        };
      });
      expect(syncInfo.bgX.endsWith('px')).toBe(true);
      expect(Number.parseFloat(syncInfo.bgX)).toBeGreaterThan(0);
      expect(syncInfo.frontMask).toContain('radial-gradient');
      expect(syncInfo.backMask).toContain('data:image/svg+xml');
      expect(syncInfo.frontMask).not.toBe(syncInfo.backMask);

      const box = await card.boundingBox();
      expect(box).not.toBeNull();
      if (!box) return;

      await page.mouse.move(
        box.x + box.width * 0.85,
        box.y + box.height * 0.15
      );
      await expect(card).toHaveAttribute('data-hovering', 'true');
      const tiltX = await card.evaluate((el: HTMLElement) =>
        el.style.getPropertyValue('--flip-card-rotate-x')
      );
      expect(tiltX).not.toBe('0.00deg');

      await page.locator('[data-testid="card-no-flip-action"]').click();
      await expect(card).toHaveAttribute('data-flipped', 'false');

      await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.5);
      await expect(card).toHaveAttribute('data-flipped', 'true');

      await page.mouse.move(2, 2);
      await expect(card).toHaveAttribute('data-hovering', 'false');
    } finally {
      server.close();
    }
  });
});
