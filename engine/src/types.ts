/** Shapes of data/results/backtest.json (produced by /backtest) that the engine consumes. */

export interface SeasonRecord {
  /** Season labelled by its start year: 2021 = the 2021/22 season. */
  season: number;
  label: string;
  rainfall_mm: number;
  /** Payout at the backtest's default strike/exit, computed in Python. */
  payout_fraction: number;
}

export interface LocationHistory {
  id: string;
  name: string;
  state: string;
  lat: number;
  lon: number;
  pool: string;
  window: string;
  median_mm: number;
  strike_mm: number;
  exit_mm: number;
  seasons: SeasonRecord[];
}

export interface Baseline {
  firstSeason: number;
  lastSeason: number;
}
