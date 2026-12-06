import { describe, expect, it } from 'vitest';
import { describeTrigger, payoutFraction, thresholdsFor, thresholdsForLevel } from '../src';
import { BASELINE, syntheticHistory } from './fixtures';

const t = { strikeMm: 300, exitMm: 200 };

describe('payoutFraction', () => {
  it('pays nothing at or above the strike', () => {
    expect(payoutFraction(300, t)).toBe(0);
    expect(payoutFraction(800, t)).toBe(0);
  });

  it('pays in full at or below the exit', () => {
    expect(payoutFraction(200, t)).toBe(1);
    expect(payoutFraction(0, t)).toBe(1);
  });

  it('is linear between strike and exit', () => {
    expect(payoutFraction(250, t)).toBeCloseTo(0.5);
    expect(payoutFraction(275, t)).toBeCloseTo(0.25);
  });

  it('never decreases as rainfall falls', () => {
    const payouts = [400, 300, 280, 250, 210, 200, 100].map((r) => payoutFraction(r, t));
    payouts.slice(1).forEach((p, i) => expect(p).toBeGreaterThanOrEqual(payouts[i]!));
  });

  it('rejects a strike at or below the exit', () => {
    expect(() => payoutFraction(100, { strikeMm: 200, exitMm: 200 })).toThrow(RangeError);
  });
});

describe('thresholds', () => {
  it('uses only baseline seasons', () => {
    const history = syntheticHistory();
    history.seasons.push({ season: 2015, label: '2015/16', rainfall_mm: 1, payout_fraction: 1 });
    // Baseline is 100..1000 mm; the 1 mm season in 2015 must not move the strike.
    expect(thresholdsFor(history, BASELINE, 20, 5).strikeMm).toBeCloseTo(280);
    expect(thresholdsFor(history, BASELINE, 20, 5).exitMm).toBeCloseTo(145);
  });

  it('gives wider cover (higher strike) at higher coverage levels', () => {
    const history = syntheticHistory();
    const essential = thresholdsForLevel(history, BASELINE, 'essential');
    const plus = thresholdsForLevel(history, BASELINE, 'plus');
    expect(plus.strikeMm).toBeGreaterThan(essential.strikeMm);
  });

  it('rejects an exit percentile above the strike percentile', () => {
    expect(() => thresholdsFor(syntheticHistory(), BASELINE, 5, 20)).toThrow(RangeError);
  });
});

describe('describeTrigger', () => {
  it('states the rule in plain words with rounded numbers', () => {
    const text = describeTrigger(syntheticHistory(), { strikeMm: 280.4, exitMm: 145.6 });
    expect(text).toContain('Test Town');
    expect(text).toContain('less than 280 mm');
    expect(text).toContain('146 mm or less');
    expect(text).toContain('Dec 1 - Feb 28');
  });
});
