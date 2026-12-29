import { describe, expect, it } from 'vitest';
import {
  decodeQuizParams,
  encodeQuizParams,
  evaluateQuiz,
  isCompleteAnswers,
  type QuizAnswers,
} from '../../src/lib/quiz';

describe('quiz rules engine', () => {
  it('excludes macOS for non-Mac PCs', () => {
    const res = evaluateQuiz({
      hardware: 'modern-pc',
      primaryUse: 'creative',
      experience: 'beginner',
      privacy: 'medium',
      budget: 'flexible',
    });
    expect(res.ranked.some((r) => r.id === 'macos')).toBe(false);
    expect(res.excluded.some((e) => e.id === 'macos')).toBe(true);
  });

  it('excludes macOS 27 for Intel Macs', () => {
    const res = evaluateQuiz({
      hardware: 'intel-mac',
      primaryUse: 'general',
      experience: 'beginner',
      privacy: 'medium',
      budget: 'free-only',
    });
    expect(res.ranked.some((r) => r.id === 'macos')).toBe(false);
    expect(res.excluded.find((e) => e.id === 'macos')?.reason).toMatch(/Intel/i);
  });

  it('recommends macOS on Apple silicon Mac for creative work', () => {
    const res = evaluateQuiz({
      hardware: 'apple-silicon-mac',
      primaryUse: 'creative',
      experience: 'beginner',
      privacy: 'medium',
      budget: 'flexible',
    });
    expect(res.winners.map((w) => w.id)).toContain('macos');
    expect(res.isTie).toBe(false);
  });

  it('excludes Windows 11 on older PC without TPM 2.0', () => {
    const res = evaluateQuiz({
      hardware: 'older-pc',
      primaryUse: 'general',
      experience: 'beginner',
      privacy: 'high',
      budget: 'free-only',
    });
    expect(res.ranked.some((r) => r.id === 'windows-11')).toBe(false);
    expect(res.excluded.find((e) => e.id === 'windows-11')?.reason).toMatch(/TPM 2\.0/i);
    expect(res.winners[0].id).toBe('linux-mint');
  });

  it('reports ties explicitly instead of picking arbitrarily', () => {
    const res = evaluateQuiz({
      hardware: 'intel-mac',
      primaryUse: 'general',
      experience: 'intermediate',
      privacy: 'high',
      budget: 'free-only',
    });
    // Both Ubuntu and Linux Mint are equally eligible free Linux options for Intel Mac general use
    expect(res.ranked.length).toBeGreaterThanOrEqual(2);
    expect(res.winners.length).toBeGreaterThanOrEqual(1);
    expect(res.isTie).toBe(res.winners.length > 1);
  });

  it('round-trips URL query parameters safely', () => {
    const answers: QuizAnswers = {
      hardware: 'modern-pc',
      primaryUse: 'gaming',
      experience: 'intermediate',
      privacy: 'low',
      budget: 'has-windows-key',
    };
    const qs = encodeQuizParams(answers);
    const decoded = decodeQuizParams(`?${qs}`);
    expect(decoded).not.toBeNull();
    expect(isCompleteAnswers(decoded!)).toBe(true);
    expect(decoded).toEqual(answers);
  });

  it('ignores invalid query parameters', () => {
    const decoded = decodeQuizParams('?hw=toaster&use=<script>');
    expect(decoded).toBeNull();
  });
});
