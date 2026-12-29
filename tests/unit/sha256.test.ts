import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  StreamingSha256,
  formatBytes,
  isValidSha256Hex,
  normalizeHexHash,
} from '../../src/lib/sha256';

function nodeSha256(buf: Uint8Array): string {
  return createHash('sha256').update(buf).digest('hex');
}

describe('StreamingSha256', () => {
  it('matches Node crypto for empty input', () => {
    const h = new StreamingSha256();
    expect(h.digestHex()).toBe(nodeSha256(new Uint8Array(0)));
  });

  it('matches Node crypto for short ASCII input', () => {
    const data = new TextEncoder().encode('abc');
    const h = new StreamingSha256();
    h.update(data);
    expect(h.digestHex()).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('matches Node crypto across block boundaries (55, 56, 63, 64, 65, 128 bytes)', () => {
    for (const len of [55, 56, 63, 64, 65, 119, 128, 1024]) {
      const data = new Uint8Array(len);
      for (let i = 0; i < len; i++) data[i] = (i * 37 + 13) & 0xff;
      const h = new StreamingSha256();
      h.update(data);
      expect(h.digestHex()).toBe(nodeSha256(data));
    }
  });

  it('produces identical hash when fed in uneven chunks', () => {
    const totalLen = 250_000;
    const data = new Uint8Array(totalLen);
    for (let i = 0; i < totalLen; i++) data[i] = (i * 73 + 19) & 0xff;

    const h = new StreamingSha256();
    const sizes = [1, 7, 63, 64, 1024, 4096, 16383, 65536];
    let offset = 0;
    let idx = 0;
    while (offset < totalLen) {
      const step = sizes[idx % sizes.length];
      h.update(data.subarray(offset, Math.min(offset + step, totalLen)));
      offset += step;
      idx++;
    }
    expect(h.digestHex()).toBe(nodeSha256(data));
  });

  it('normalizes and validates expected SHA-256 hex strings', () => {
    const valid = 'BA7816BF 8F01CFEA 414140DE 5DAE2223 B00361A3 96177A9C B410FF61 F20015AD';
    expect(normalizeHexHash(`SHA256: ${valid}`)).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
    );
    expect(isValidSha256Hex(`SHA256: ${valid}`)).toBe(true);
    expect(isValidSha256Hex('not-a-hash')).toBe(false);
    expect(isValidSha256Hex('abcd')).toBe(false);
  });

  it('formats byte counts clearly', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1024)).toBe('1.00 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.00 MB');
  });
});
