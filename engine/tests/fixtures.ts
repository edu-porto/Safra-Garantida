import type { Baseline, LocationHistory } from '../src';

/** A synthetic location: seasons 2000..2009 with rainfall 100, 200, ..., 1000 mm. */
export const BASELINE: Baseline = { firstSeason: 2000, lastSeason: 2009 };

export function syntheticHistory(overrides: Partial<LocationHistory> = {}): LocationHistory {
  return {
    id: 'test_town',
    name: 'Test Town',
    state: 'RS',
    lat: -28,
    lon: -52,
    pool: 'rs',
    window: 'Dec 1 - Feb 28',
    median_mm: 550,
    strike_mm: 0,
    exit_mm: 0,
    seasons: Array.from({ length: 10 }, (_, i) => ({
      season: 2000 + i,
      label: `${2000 + i}/${String((i + 1) % 100).padStart(2, '0')}`,
      rainfall_mm: (i + 1) * 100,
      payout_fraction: 0,
    })),
    ...overrides,
  };
}
