import { describe, expect, it } from 'vitest';
import { clamp, mean, percentile } from '../src';

describe('percentile', () => {
  // Expected values from numpy.percentile (linear interpolation).
  it.each([
    [0, 100],
    [5, 120],
    [20, 180],
    [50, 300],
    [100, 500],
  ])('P%d of [100..500] is %d', (p, expected) => {
    expect(percentile([500, 100, 300, 200, 400], p)).toBeCloseTo(expected, 10);
  });

  it('does not mutate its input', () => {
    const values = [3, 1, 2];
    percentile(values, 50);
    expect(values).toEqual([3, 1, 2]);
  });

  it('rejects empty input and out-of-range percentiles', () => {
    expect(() => percentile([], 50)).toThrow();
    expect(() => percentile([1], 101)).toThrow(RangeError);
  });
});

describe('mean and clamp', () => {
  it('computes the mean', () => expect(mean([1, 2, 3, 4])).toBe(2.5));
  it('clamps to bounds', () => {
    expect(clamp(5, 0, 1)).toBe(1);
    expect(clamp(-5, 0, 1)).toBe(0);
    expect(clamp(0.3, 0, 1)).toBe(0.3);
  });
});
