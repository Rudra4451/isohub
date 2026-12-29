import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { formatDate, getSupportInfo } from '../../src/lib/os';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const httpsUrl = z.string().url().refine((u) => u.startsWith('https://'));

const schema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  vendor: z.string().min(1),
  version: z.string().min(1),
  releaseDate: isoDate,
  endOfSupport: isoDate.nullable(),
  officialUrl: httpsUrl,
  lastVerified: isoDate,
  downloadOptions: z.array(z.object({ url: httpsUrl })).min(1),
});

describe('OS content files', () => {
  const dir = join(process.cwd(), 'src', 'content', 'os');
  const files = readdirSync(dir).filter((f) => f.endsWith('.json'));

  it('contains all 5 primary OSes and 8 Linux distributions', () => {
    expect(files.length).toBe(13);
  });

  it('every JSON file passes schema checks and contains no em dashes', () => {
    for (const file of files) {
      const raw = readFileSync(join(dir, file), 'utf-8');
      expect(raw, `${file} should not contain em dash`).not.toContain('—');
      const parsed = JSON.parse(raw);
      const res = schema.safeParse(parsed);
      expect(res.success, `${file} failed validation`).toBe(true);
    }
  });

  it('Linux Mint 27 is marked 64-bit only', () => {
    const mint = JSON.parse(readFileSync(join(dir, 'linux-mint.json'), 'utf-8'));
    expect(mint.architecture).toEqual(['x86_64']);
    expect(mint.version).toBe('27');
  });

  it('macOS 27 Golden Gate is Apple silicon only', () => {
    const mac = JSON.parse(readFileSync(join(dir, 'macos.json'), 'utf-8'));
    expect(mac.version).toBe('27');
    expect(mac.codename).toBe('Golden Gate');
    expect(mac.architecture.join(' ')).toMatch(/Apple silicon/i);
  });
});

describe('date and end-of-support logic', () => {
  const ref = new Date('2026-12-29T00:00:00Z');

  it('marks Windows 10 as ended after 2025-10-14', () => {
    const info = getSupportInfo({ version: '22H2', endOfSupport: '2025-10-14' }, ref);
    expect(info.status).toBe('ended');
    expect(info.daysRemaining).toBeLessThan(0);
  });

  it('marks Fedora 45 as ending soon (<365 days from 2026-12-29)', () => {
    const info = getSupportInfo({ version: '45', endOfSupport: '2027-12-07' }, ref);
    expect(info.status).toBe('ending-soon');
  });

  it('marks Ubuntu 26.04 LTS as supported', () => {
    const info = getSupportInfo({ version: '26.04 LTS', endOfSupport: '2031-04-30' }, ref);
    expect(info.status).toBe('supported');
  });

  it('marks rolling releases accurately', () => {
    const info = getSupportInfo({ version: 'Rolling', endOfSupport: null }, ref);
    expect(info.status).toBe('rolling');
  });

  it('formats dates consistently in UTC', () => {
    expect(formatDate('2026-12-18')).toBe('Dec 18, 2026');
    expect(formatDate(null)).toBe('Rolling / unscheduled');
  });
});
