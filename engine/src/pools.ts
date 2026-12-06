/**
 * Harvest pools and investor tranches. ILLUSTRATIVE structure on REAL rainfall history.
 *
 * Per R$1 of sum insured in the pool:
 *   premium       = pool burn cost x (1 + loading)
 *   fees          = feeShareOfPremium x premium            (insurer fronting + platform)
 *   reinsurance   = costMultiple x E[max(0, payout - attachment)]
 *   retained loss = min(payout, attachment)                  (borne by investors)
 *   capital       = attachment                               (fully collateralised)
 * End-of-season capital V = capital + premium - fees - reinsurance - retained loss.
 * Senior is paid first, up to capital x (1 + target); junior takes the rest and loses first.
 */

import { INVESTMENT, PRICING, type CoverageLevel, type Tier } from './config';
import { mean, percentile } from './stats';
import { payoutFraction, thresholdsForLevel } from './trigger';
import type { Baseline, LocationHistory } from './types';

export interface PoolSeason {
  season: number;
  label: string;
  /** Pool payout as a share of total sum insured (equal cover per member location). */
  payout: number;
}

/** Equal-weighted pool payout per season, at a given coverage level. */
export function poolHistory(
  members: readonly LocationHistory[],
  baseline: Baseline,
  level: CoverageLevel,
): PoolSeason[] {
  if (members.length === 0) throw new Error('a pool needs at least one location');
  const perMember = members.map((m) => {
    const t = thresholdsForLevel(m, baseline, level);
    return new Map(m.seasons.map((s) => [s.season, { label: s.label, fraction: payoutFraction(s.rainfall_mm, t) }]));
  });
  const seasons = [...perMember[0]!.keys()].filter((season) => perMember.every((m) => m.has(season)));
  return seasons.map((season) => ({
    season,
    label: perMember[0]!.get(season)!.label,
    payout: mean(perMember.map((m) => m.get(season)!.fraction)),
  }));
}

export interface PoolEconomics {
  premium: number;
  fees: number;
  reinsurance: number;
  capital: number;
  burnCost: number;
}

/** Per R$1 of sum insured. */
export function poolEconomics(history: readonly PoolSeason[]): PoolEconomics {
  const payouts = history.map((h) => h.payout);
  const burnCost = mean(payouts);
  const premium = burnCost * (1 + PRICING.loading);
  const layerLoss = mean(payouts.map((p) => Math.max(0, p - INVESTMENT.reinsuranceAttachment)));
  return {
    premium,
    fees: premium * INVESTMENT.feeShareOfPremium,
    reinsurance: layerLoss * INVESTMENT.reinsuranceCostMultiple,
    capital: INVESTMENT.reinsuranceAttachment,
    burnCost,
  };
}

export interface WaterfallResult {
  seniorEnd: number;
  juniorEnd: number;
}

/**
 * Split end-of-season value between tranches. Senior is paid first, up to its target;
 * junior takes the rest. Losses therefore hit junior first. Value never goes below zero.
 */
export function waterfall(
  seniorCapital: number,
  juniorCapital: number,
  result: number,
  seniorTarget: number = INVESTMENT.seniorTargetReturn,
): WaterfallResult {
  if (seniorCapital < 0 || juniorCapital < 0) throw new RangeError('capital cannot be negative');
  const endValue = Math.max(0, seniorCapital + juniorCapital + result);
  const seniorEnd = Math.min(endValue, seniorCapital * (1 + seniorTarget));
  return { seniorEnd, juniorEnd: endValue - seniorEnd };
}

/** Rate of return, defined as 0 when nothing was invested. */
export function returnRate(start: number, end: number): number {
  return start > 0 ? end / start - 1 : 0;
}

/** Return on capital for each tranche in a season with the given pool payout (per R$1 of cover). */
export function trancheReturns(econ: PoolEconomics, payout: number): Record<Tier, number> {
  const retained = Math.min(payout, INVESTMENT.reinsuranceAttachment);
  const result = econ.premium - econ.fees - econ.reinsurance - retained;
  const seniorCapital = econ.capital * INVESTMENT.seniorShareOfCapital;
  const juniorCapital = econ.capital - seniorCapital;
  const { seniorEnd, juniorEnd } = waterfall(seniorCapital, juniorCapital, result);
  return { senior: returnRate(seniorCapital, seniorEnd), junior: returnRate(juniorCapital, juniorEnd) };
}

export type ScenarioKey = 'normal' | 'bad' | 'extreme';

export interface Scenario {
  key: ScenarioKey;
  title: string;
  description: string;
  payout: number;
  returnRate: number;
  endValueBRL: number;
}

export interface InvestmentOutlook {
  economics: PoolEconomics;
  scenarios: Scenario[];
  /** Average return over every historical season (backtested). */
  historicalAverageReturn: number;
  /** Share of historical seasons in which this tranche lost money. */
  lossFrequency: number;
  worstSeason: { label: string; returnRate: number };
}

export function investmentOutlook(history: readonly PoolSeason[], tier: Tier, amountBRL: number): InvestmentOutlook {
  if (!(amountBRL >= INVESTMENT.minimumBRL)) throw new RangeError(`minimum investment is R$${INVESTMENT.minimumBRL}`);
  const economics = poolEconomics(history);
  const returns = history.map((h) => ({ label: h.label, r: trancheReturns(economics, h.payout)[tier] }));
  const payouts = history.map((h) => h.payout);
  const worstPool = history.reduce((a, b) => (b.payout > a.payout ? b : a));

  const scenario = (key: ScenarioKey, title: string, description: string, payout: number): Scenario => {
    const returnRate = trancheReturns(economics, payout)[tier];
    return { key, title, description, payout, returnRate, endValueBRL: amountBRL * (1 + returnRate) };
  };
  const worst = returns.reduce((a, b) => (b.r < a.r ? b : a));

  return {
    economics,
    scenarios: [
      scenario('normal', 'Normal season', 'Median season in the record: rain is adequate.', percentile(payouts, 50)),
      scenario('bad', 'Bad season', 'A 1-in-5 dry season (80th percentile of pool payouts).', percentile(payouts, 80)),
      scenario(
        'extreme',
        'Extreme season',
        `The worst season on record for this pool (${worstPool.label}).`,
        worstPool.payout,
      ),
    ],
    historicalAverageReturn: mean(returns.map((r) => r.r)),
    lossFrequency: returns.filter((r) => r.r < 0).length / returns.length,
    worstSeason: { label: worst.label, returnRate: worst.r },
  };
}

/** Pools underwrite the farmers' default product. */
export const COVERAGE_LEVEL_FOR_POOLS: CoverageLevel = 'standard';
