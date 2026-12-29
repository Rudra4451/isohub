import type { OsEntryData } from '../content.config';

export type SupportStatus = 'supported' | 'ending-soon' | 'ended' | 'rolling' | 'unscheduled';

export interface SupportInfo {
  status: SupportStatus;
  label: string;
  daysRemaining: number | null;
}

const MS_PER_DAY = 86_400_000;

export function parseIsoDateUtc(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function formatDate(dateStr: string | null): string {
  if (!dateStr) return 'Rolling / unscheduled';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function getSupportInfo(
  entry: Pick<OsEntryData, 'version' | 'endOfSupport'>,
  referenceDate: Date = new Date()
): SupportInfo {
  if (!entry.endOfSupport) {
    if (entry.version.toLowerCase() === 'rolling') {
      return { status: 'rolling', label: 'Rolling release', daysRemaining: null };
    }
    return { status: 'unscheduled', label: 'No fixed end date', daysRemaining: null };
  }

  const endMs = parseIsoDateUtc(entry.endOfSupport);
  const refMs = Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate()
  );
  const daysRemaining = Math.ceil((endMs - refMs) / MS_PER_DAY);

  if (daysRemaining < 0) {
    return { status: 'ended', label: 'Standard support ended', daysRemaining };
  }
  if (daysRemaining <= 365) {
    return {
      status: 'ending-soon',
      label: `Ends in ${daysRemaining} day${daysRemaining === 1 ? '' : 's'}`,
      daysRemaining,
    };
  }
  return { status: 'supported', label: 'Supported', daysRemaining };
}

export function sortPrimaryFirst<T extends { data: OsEntryData }>(entries: T[]): T[] {
  const primaryOrder = ['windows-11', 'ubuntu', 'linux-mint', 'macos', 'windows-10'];
  return [...entries].sort((a, b) => {
    if (a.data.tier !== b.data.tier) {
      return a.data.tier === 'primary' ? -1 : 1;
    }
    if (a.data.tier === 'primary') {
      const ia = primaryOrder.indexOf(a.data.id);
      const ib = primaryOrder.indexOf(b.data.id);
      if (ia !== -1 || ib !== -1) {
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      }
    }
    return a.data.name.localeCompare(b.data.name);
  });
}

export function ratingLabel(score: number): string {
  switch (score) {
    case 5:
      return 'Strong';
    case 4:
      return 'Good';
    case 3:
      return 'Moderate';
    case 2:
      return 'Limited';
    default:
      return 'Weak';
  }
}

export function withBase(path: string, base: string = '/isohub/'): string {
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = path.replace(/^\/+/, '');
  return `${normalizedBase}${cleanPath}`;
}
