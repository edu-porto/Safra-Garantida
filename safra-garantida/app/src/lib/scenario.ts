import type { LedgerScenario } from '@safra/engine';
import { locations } from '../data/backtest';

/** Every season in the record, newest first. */
export const SEASON_LABELS: string[] = (locations[0]?.seasons ?? []).map((s) => s.label).reverse();

export function scenarioLabel(s: LedgerScenario): string {
  return s === 'expected' ? 'Expected season (average of all seasons)' : `Replay of the ${s} season`;
}
