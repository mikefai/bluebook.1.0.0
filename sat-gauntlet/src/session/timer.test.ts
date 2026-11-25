import { describe, expect, it } from 'vitest';
import { remainingSeconds } from './timer';

describe('remainingSeconds', () => {
  it('rounds partial seconds up so an active deadline never displays zero early', () => {
    expect(remainingSeconds(61_000, 1_000)).toBe(60);
    expect(remainingSeconds(61_000, 1_001)).toBe(60);
    expect(remainingSeconds(61_001, 1_000)).toBe(61);
    expect(remainingSeconds(61_000, 60_999)).toBe(1);
  });

  it('returns zero at and after the exact deadline', () => {
    expect(remainingSeconds(61_000, 61_000)).toBe(0);
    expect(remainingSeconds(61_000, 61_001)).toBe(0);
    expect(remainingSeconds(1_921_000, 1_921_000)).toBe(0);
  });

  it('rejects non-finite or negative timestamps', () => {
    for (const timestamp of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => remainingSeconds(timestamp, 0)).toThrow(/finite, nonnegative/i);
      expect(() => remainingSeconds(1_000, timestamp)).toThrow(/finite, nonnegative/i);
    }
  });
});
