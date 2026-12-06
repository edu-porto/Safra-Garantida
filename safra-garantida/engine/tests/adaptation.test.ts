import { describe, expect, it } from 'vitest';
import { MAX_ADAPTATION_DISCOUNT, PRACTICES, adaptationDiscount } from '../src';

describe('adaptationDiscount', () => {
  it('is zero with no practices', () => expect(adaptationDiscount([])).toBe(0));

  it('adds up the selected practices', () => {
    expect(adaptationDiscount(['no_till', 'car_regular'])).toBeCloseTo(0.11);
  });

  it('is capped so it never exceeds the adaptation budget', () => {
    const all = PRACTICES.map((p) => p.id);
    expect(adaptationDiscount(all)).toBe(MAX_ADAPTATION_DISCOUNT);
  });

  it('rejects unknown practices rather than silently ignoring them', () => {
    expect(() => adaptationDiscount(['magic_beans'])).toThrow(/unknown practice/);
  });

  it('every practice declares how it is verified', () => {
    PRACTICES.forEach((p) => expect(['satellite', 'registry', 'declaration']).toContain(p.verifiedBy));
  });
});
