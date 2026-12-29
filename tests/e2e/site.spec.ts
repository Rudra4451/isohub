import { expect, test } from '@playwright/test';

const ROUTES = [
  '',
  'os/windows-11/',
  'os/windows-10/',
  'os/ubuntu/',
  'os/linux-mint/',
  'os/macos/',
  'os/fedora/',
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

test.describe('isohub routes, strict CSP, and external link safety', () => {
  for (const route of ROUTES) {
    test(`loads /${route} with no console/CSP errors and safe external links`, async ({ page }) => {
      const errors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text());
      });
      page.on('pageerror', (err) => errors.push(err.message));

      const res = await page.goto(route);
      expect(res?.status()).toBe(200);
      await expect(page.locator('h1')).toBeVisible();

      const unsafeLinks = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('a[target="_blank"]'))
          .filter((a) => !((a.getAttribute('rel') || '').includes('noopener')))
          .map((a) => a.getAttribute('href'));
      });
      expect(unsafeLinks).toEqual([]);
      expect(errors).toEqual([]);
    });
  }
});

test('signature drive selector updates panel, accent, CTA label, checksum link, and URL state', async ({ page }) => {
  await page.goto('');
  await expect(page.locator('#panel-name')).toContainText('Windows 11');
  await expect(page.locator('#panel-cta')).toContainText('Get Windows 11 ISO or tool');

  await page.locator('#tab-ubuntu').click();
  await expect(page).toHaveURL(/\?os=ubuntu/);
  await expect(page.locator('#panel-name')).toContainText('Ubuntu');
  await expect(page.locator('#panel-cta')).toContainText('Download Ubuntu ISO');
  await expect(page.locator('#drive-panel')).toHaveAttribute('data-os-theme', 'ubuntu');
  await expect(page.locator('#panel-checksum')).toBeVisible();

  await page.locator('#tab-macos').click();
  await expect(page).toHaveURL(/\?os=macos/);
  await expect(page.locator('#panel-name')).toContainText('macOS Golden Gate');
  await expect(page.locator('#panel-cta')).toContainText('Open Apple Support');
  await expect(page.locator('#panel-checksum')).toBeHidden();

  // Keyboard navigation
  await page.locator('#tab-windows-11').focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#tab-ubuntu')).toHaveAttribute('aria-selected', 'true');
});

test('Ctrl+K search dialog opens, filters safely, and closes on Escape', async ({ page }) => {
  await page.goto('');
  await page.keyboard.press('Control+k');
  const dialog = page.locator('#search-dialog');
  await expect(dialog).toBeVisible();

  const input = page.locator('#search-dialog-input');
  await input.fill('<img src=x onerror=alert(1)>');
  await expect(page.locator('#search-dialog-empty')).toContainText('No results found');
  expect(await page.locator('#search-dialog-results img').count()).toBe(0);

  await input.fill('fedora');
  await expect(page.locator('#search-dialog-results a').first()).toContainText('Fedora');

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('compare page supports 3 systems, URL state, and differences-only toggle', async ({ page }) => {
  await page.goto('compare/?ids=windows-11,ubuntu,linux-mint');
  await expect(page.locator('#compare-thead')).toContainText('Windows 11');
  await expect(page.locator('#compare-thead')).toContainText('Ubuntu');
  await expect(page.locator('#compare-thead')).toContainText('Linux Mint');

  const allRows = await page.locator('#compare-tbody tr').count();
  await page.locator('#diff-only').check();
  const diffRows = await page.locator('#compare-tbody tr').count();
  expect(diffRows).toBeLessThanOrEqual(allRows);
  expect(diffRows).toBeGreaterThan(2);
});

test('quiz enforces hard hardware filters and supports Back', async ({ page }) => {
  await page.goto('quiz/');
  await page.getByText('Older PC (no TPM 2.0 or legacy BIOS)').click();
  await page.getByRole('button', { name: 'Next question' }).click();
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.locator('input[value="older-pc"]')).toBeChecked();
  await page.getByRole('button', { name: 'Next question' }).click();

  await page.getByText('Browsing, office work, and daily use').click();
  await page.getByRole('button', { name: 'Next question' }).click();

  await page.getByText('Prefer familiar defaults').click();
  await page.getByRole('button', { name: 'Next question' }).click();

  await page.getByText('Very important').click();
  await page.getByRole('button', { name: 'Next question' }).click();

  await page.getByText('Free software only').click();
  await page.getByRole('button', { name: 'See recommendations' }).click();

  await expect(page.locator('#quiz-results')).toContainText('Linux Mint');
  await expect(page.locator('#quiz-results')).toContainText('Excluded by hardware filters');
  await expect(page.locator('#quiz-results')).toContainText('Windows 11');
});

test('SHA-256 verifier detects match and mismatch locally', async ({ page }) => {
  await page.goto('verify/');
  await page.locator('#iso-file').setInputFiles({
    name: 'sample.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('abc', 'utf-8'),
  });

  await page.locator('#expected-hash').fill(
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
  );
  await page.getByRole('button', { name: 'Compute SHA-256' }).click();
  await expect(page.locator('#hash-status')).toContainText('Match');

  await page.locator('#expected-hash').fill(
    '0000000000000000000000000000000000000000000000000000000000000000'
  );
  await expect(page.locator('#hash-status')).toContainText('Mismatch');
});

test('no horizontal overflow across 320, 390, 768, 1440, 1920px and theme toggle works', async ({ page }) => {
  for (const w of [320, 390, 768, 1440, 1920]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto('');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflow, `overflow at ${w}px`).toBe(false);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('[data-theme-toggle]').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.locator('[data-menu-toggle]').click();
  await expect(page.locator('#mobile-nav')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#mobile-nav')).toBeHidden();
});
