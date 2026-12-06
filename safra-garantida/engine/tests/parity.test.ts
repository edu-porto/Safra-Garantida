/**
 * Cross-language parity: the TypeScript engine must reproduce the Python backtest
 * exactly, so the numbers in the app and in the README come from one definition.
 */
import { describe, expect, it } from 'vitest';
import results from '../../data/results/backtest.json';
import { PRICING, payoutFraction, thresholdsFor, type Baseline, type LocationHistory } from '../src';

const baseline: Baseline = {
  firstSeason: results.meta.baseline_first_season,
  lastSeason: results.meta.baseline_last_season,
};
const locations = results.locations as LocationHistory[];

describe('parity with backtest/ (Python)', () => {
  it('uses the same premium loading', () => {
    expect(PRICING.loading).toBe(results.meta.premium_loading);
  });

  it.each(locations.map((l) => [l.name, l] as const))('%s: same strike, exit and payouts', (_, location) => {
    const t = thresholdsFor(location, baseline, results.meta.strike_percentile, results.meta.exit_percentile);
    // Python exports thresholds rounded to 0.1 mm and payouts to 6 decimals.
    expect(t.strikeMm).toBeCloseTo(location.strike_mm, 1);
    expect(t.exitMm).toBeCloseTo(location.exit_mm, 1);
    for (const season of location.seasons) {
      expect(payoutFraction(season.rainfall_mm, t)).toBeCloseTo(season.payout_fraction, 5);
    }
  });
});
