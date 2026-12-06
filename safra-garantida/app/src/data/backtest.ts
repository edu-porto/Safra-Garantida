/**
 * Typed access to the backtest results (data/results/backtest.json).
 * These are REAL historical numbers computed from NASA POWER rainfall by /backtest.
 */
import type { Baseline, LocationHistory } from '@safra/engine';
import raw from '../../../data/results/backtest.json';

export interface ReplayDay {
  date: string;
  rain_mm: number;
  cumulative_mm: number;
  median_cumulative_mm: number;
}

export interface Replay {
  location: string;
  state: string;
  season: string;
  window: string;
  strike_mm: number;
  exit_mm: number;
  total_mm: number;
  payout_fraction: number;
  confirmation_percentile: number;
  drought_confirmed_on: string | null;
  window_end: string;
  settlement_days: number;
  payout_on: string;
  daily: ReplayDay[];
}

export interface PoolSummary {
  name: string;
  members: string[];
  burn_cost: number;
  payout_std: number;
  avg_single_location_std: number;
  volatility_reduction: number;
  worst_season: string;
  worst_payout: number;
  avg_pairwise_correlation: number | null;
}

export const meta = raw.meta;
export const locations = raw.locations as LocationHistory[];
export const pools = raw.pools as PoolSummary[];
export const keySeasons = raw.key_seasons;
export const replay = raw.replay as Replay;

export const baseline: Baseline = {
  firstSeason: raw.meta.baseline_first_season,
  lastSeason: raw.meta.baseline_last_season,
};

export function locationById(id: string): LocationHistory {
  const found = locations.find((l) => l.id === id);
  if (!found) throw new Error(`unknown location ${id}`);
  return found;
}

/** Pools offered to investors, built from the same locations the backtest used. */
export const POOL_OPTIONS = [
  {
    id: 'multi',
    name: 'Brazil Soy Multi-Region',
    blurb: 'RS, PR, GO and MT. Droughts rarely hit all four at once.',
    members: locations,
  },
  {
    id: 'rs',
    name: 'Rio Grande do Sul Soy',
    blurb: 'Five neighbouring municipalities. Shown to illustrate concentration risk.',
    members: locations.filter((l) => l.pool === 'rs'),
  },
] as const;

export type PoolId = (typeof POOL_OPTIONS)[number]['id'];
