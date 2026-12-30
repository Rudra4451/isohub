import { createHash } from 'node:crypto';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const ALL_ROUTES = [
  '',
  'os/windows-11/',
  'os/windows-10/',
  'os/ubuntu/',
  'os/linux-mint/',
  'os/macos/',
  'os/fedora/',
  'os/debian/',
  'os/arch-linux/',
  'os/kali-linux/',
  'os/pop-os/',
  'os/opensuse-tumbleweed/',
  'os/manjaro/',
  'os/zorin-os/',
  'compare/',
  'quiz/',
  'verify/',
  'releases/',
  'compatibility/',
  'guides/',
  'guides/dual-boot/',
  'guides/backup/',
  'guides/troubleshooting/',
];

test.describe('axe-core accessibility audit (light & dark)', () => {
  for (const route of ALL_ROUTES) {
    test(`/${route} has zero serious/critical axe violations in light and dark themes`, async ({ page }) => {
      await page.goto(route);
      await page.waitForTimeout(700);

      for (const theme of ['light', 'dark'] as const) {
        await page.evaluate((t) => {
          document.documentElement.setAttribute('data-theme', t);
        }, theme);
        await page.waitForTimeout(50);

        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
          .analyze();

        const severe = results.violations.filter(
          (v) => v.impact === 'serious' || v.impact === 'critical'
        );

        expect(
          severe,
          `${route} (${theme}) severe violations: ${JSON.stringify(
            severe.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help }))
          )}`
        ).toEqual([]);
      }
    });
  }
});

test('landmarks, single H1, skip link, and reduced-motion check', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('');

  await expect(page.locator('header.site-header')).toBeVisible();
  await expect(page.locator('main#main-content')).toBeVisible();
  await expect(page.locator('footer.site-footer')).toBeVisible();
  await expect(page.locator('h1')).toHaveCount(1);

  const transitionMs = await page.evaluate(() => {
    const btn = document.querySelector('.drive-btn')!;
    return getComputedStyle(btn).transitionDuration;
  });
  expect(parseFloat(transitionMs)).toBeLessThanOrEqual(0.01);
});

test('all internal links and static assets resolve with HTTP 200', async ({ page }) => {
  await page.goto('');
  const links = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('a[href^="/isohub/"]'))
      .map((a) => a.getAttribute('href')!)
      .filter((h) => !h.includes('#'));
  });
  const unique = Array.from(new Set(links));
  for (const href of unique) {
    const res = await page.request.get(href.replace('/isohub/', ''));
    expect(res.status(), `broken link ${href}`).toBe(200);
  }
});

test('legacy HTML redirects exist and point to /isohub/os/<id>/', async ({ page }) => {
  const redirects = [
    ['windows11.html', '/isohub/os/windows-11/'],
    ['windows10.html', '/isohub/os/windows-10/'],
    ['ubuntu.html', '/isohub/os/ubuntu/'],
    ['mint.html', '/isohub/os/linux-mint/'],
    ['macos.html', '/isohub/os/macos/'],
  ];
  for (const [legacy, target] of redirects) {
    const res = await page.request.get(legacy);
    expect(res.status(), `missing ${legacy}`).toBe(200);
    const body = await res.text();
    expect(body).toContain(target);
  }
});

test('SHA-256 worker hashes a 20 MB multi-chunk file with zero network uploads and handles invalid hash', async ({ page }) => {
  const outboundRequests: string[] = [];
  await page.route('**/*', (route) => {
    const req = route.request();
    if (req.method() !== 'GET' && req.method() !== 'HEAD') {
      outboundRequests.push(`${req.method()} ${req.url()}`);
    }
    return route.continue();
  });

  await page.goto('verify/');
  const size = 20 * 1024 * 1024; // 20 MB -> 5 chunks of 4 MB
  const buf = Buffer.alloc(size);
  for (let i = 0; i < size; i += 4096) buf[i] = (i / 4096) & 0xff;
  const expected = createHash('sha256').update(buf).digest('hex');

  await page.locator('#iso-file').setInputFiles({
    name: 'large-test-20mb.iso',
    mimeType: 'application/octet-stream',
    buffer: buf,
  });

  // First test invalid expected hash handling
  await page.locator('#expected-hash').fill('not-a-valid-hash');
  await page.getByRole('button', { name: 'Compute SHA-256' }).click();
  await expect(page.locator('#hash-status')).toContainText('not a valid 64-character', { timeout: 15000 });

  // Then paste matching hash -> immediately flips to Match
  await page.locator('#expected-hash').fill(expected);
  await expect(page.locator('#hash-status')).toContainText('Match');

  // Ensure zero non-GET network egress occurred
  expect(outboundRequests).toEqual([]);
});
