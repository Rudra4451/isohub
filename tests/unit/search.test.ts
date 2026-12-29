import { describe, expect, it } from 'vitest';
import { filterSearchItems, type SearchItem } from '../../src/lib/search';

const sample: SearchItem[] = [
  { id: 'win11', title: 'Windows 11', subtitle: '26H2 · Microsoft', href: '/os/windows-11/', category: 'OS', keywords: 'gaming tpm' },
  { id: 'mint', title: 'Linux Mint', subtitle: '27 · Linux Mint Team', href: '/os/linux-mint/', category: 'OS', keywords: 'beginner old pc' },
  { id: 'verify', title: 'SHA-256 Verifier', subtitle: 'Local hashing', href: '/verify/', category: 'Tool', keywords: 'checksum iso' },
];

describe('filterSearchItems', () => {
  it('returns all items on empty query', () => {
    expect(filterSearchItems(sample, '')).toHaveLength(3);
  });

  it('matches multi-word queries across title and keywords', () => {
    const res = filterSearchItems(sample, 'windows gaming');
    expect(res.map((r) => r.id)).toEqual(['win11']);
  });

  it('returns empty array when nothing matches', () => {
    expect(filterSearchItems(sample, 'nonexistent-os')).toEqual([]);
  });
});
