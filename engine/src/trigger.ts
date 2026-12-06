/** The parametric drought trigger. Mirrors backtest/trigger.py (a parity test checks both agree). */

import { COVERAGE_LEVELS, type CoverageLevel } from './config';
import { percentile } from './stats';
import type { Baseline, LocationHistory } from './types';

export interface Thresholds {
  /** Payout starts when window rainfall falls below this (mm). */
  strikeMm: number;
  /** Payout is 100% at or below this (mm). */
  exitMm: number;
}

/** Share of the sum insured paid: 0 at/above strike, 1 at/below exit, linear in between. */
export function payoutFraction(rainfallMm: number, { strikeMm, exitMm }: Thresholds): number {
  if (strikeMm <= exitMm) throw new RangeError('strike must be above exit');
  if (rainfallMm >= strikeMm) return 0;
  if (rainfallMm <= exitMm) return 1;
  return (strikeMm - rainfallMm) / (strikeMm - exitMm);
}

export function baselineRainfall(history: LocationHistory, baseline: Baseline): number[] {
  return history.seasons
    .filter((s) => s.season >= baseline.firstSeason && s.season <= baseline.lastSeason)
    .map((s) => s.rainfall_mm);
}

export function thresholdsFor(
  history: LocationHistory,
  baseline: Baseline,
  strikePercentile: number,
  exitPercentile: number,
): Thresholds {
  if (exitPercentile >= strikePercentile) throw new RangeError('exit percentile must be below strike percentile');
  const totals = baselineRainfall(history, baseline);
  return { strikeMm: percentile(totals, strikePercentile), exitMm: percentile(totals, exitPercentile) };
}

export function thresholdsForLevel(history: LocationHistory, baseline: Baseline, level: CoverageLevel): Thresholds {
  const { strikePercentile, exitPercentile } = COVERAGE_LEVELS[level];
  return thresholdsFor(history, baseline, strikePercentile, exitPercentile);
}

/** The trigger in plain words, for the farmer. */
export function describeTrigger(history: LocationHistory, t: Thresholds): string {
  return (
    `If ${history.name} gets less than ${Math.round(t.strikeMm)} mm of rain between ${history.window} ` +
    `(a normal season brings about ${Math.round(history.median_mm)} mm), you are paid automatically. ` +
    `The drier it gets, the more you receive, up to 100% of your cover at ${Math.round(t.exitMm)} mm or less.`
  );
}
