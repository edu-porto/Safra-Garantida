/**
 * The platform's book: farmer contracts and investor deposits, grouped by pool.
 *
 * This is what the admin screen reads. Everything here is pure: given contracts,
 * deposits and the rainfall history, it returns each pool's ledger for either the
 * expected season (average over every historical season) or one real season.
 *
 * Per pool and season s (SI = total sum insured):
 *   claims_s      = sum over contracts of payoutFraction_s x SI_contract
 *   recovery_s    = max(0, claims_s - attachment x SI)         (paid by the reinsurer)
 *   retained_s    = claims_s - recovery_s                       (paid by investors)
 *   result_s      = premiums - platform fee - fronting fee - reinsurance premium - retained_s
 *   tranches      = waterfall(senior deposits, junior deposits, result_s)
 * Platform revenue = platform fee share x premiums. It does not depend on the weather.
 */

import { FEES, INVESTMENT, type CoverageLevel, type Tier } from './config';
import { quoteCover } from './pricing';
import { mean } from './stats';
import { returnRate, waterfall } from './pools';
import type { Baseline, LocationHistory } from './types';

export type RecordSource = 'demo' | 'user';

export interface Contract {
  id: string;
  poolId: string;
  locationId: string;
  farmName: string;
  farmerName: string;
  areaHa: number;
  sumInsuredPerHa: number;
  level: CoverageLevel;
  practices: string[];
  season: string;
  source: RecordSource;
  createdAt: string;
}

export interface Deposit {
  id: string;
  poolId: string;
  tier: Tier;
  amountBRL: number;
  investorName: string;
  source: RecordSource;
  createdAt: string;
}

export interface PricedContract extends Contract {
  municipality: string;
  state: string;
  sumInsuredBRL: number;
  premiumBRL: number;
  /** Expected share of cover paid per season (historical average). */
  burnCost: number;
  /** Share of cover the contract would have paid in each historical season, by season label. */
  payoutBySeason: Record<string, number>;
}

export function priceContract(
  contract: Contract,
  histories: ReadonlyMap<string, LocationHistory>,
  baseline: Baseline,
): PricedContract {
  const history = histories.get(contract.locationId);
  if (!history) throw new Error(`unknown location ${contract.locationId} in contract ${contract.id}`);
  const quote = quoteCover({
    history,
    baseline,
    level: contract.level,
    areaHa: contract.areaHa,
    sumInsuredPerHa: contract.sumInsuredPerHa,
    practices: contract.practices,
  });
  return {
    ...contract,
    municipality: history.name,
    state: history.state,
    sumInsuredBRL: quote.sumInsuredBRL,
    premiumBRL: quote.premiumBRL,
    burnCost: quote.burnCost,
    payoutBySeason: Object.fromEntries(quote.history.map((h) => [h.label, h.fraction])),
  };
}

/** 'expected' = average over every historical season; otherwise a season label such as '2021/22'. */
export type LedgerScenario = 'expected' | string;

export interface PoolLedger {
  poolId: string;
  contracts: number;
  farms: number;
  hectares: number;
  sumInsuredBRL: number;
  premiumsBRL: number;
  platformRevenueBRL: number;
  frontingFeesBRL: number;
  reinsurancePremiumBRL: number;
  claimsBRL: number;
  reinsuranceRecoveryBRL: number;
  retainedClaimsBRL: number;
  investorResultBRL: number;
  /** Retained claims the deposits could not cover: the pool wrote more cover than its capital backs. */
  shortfallBRL: number;
  seniorCapitalBRL: number;
  juniorCapitalBRL: number;
  depositors: number;
  /** Capital investors must post to fully back the retained layer. */
  requiredCapitalBRL: number;
  /** Deposits / required capital. Below 1 means the pool needs more deposits. */
  funding: number;
  seniorReturn: number;
  juniorReturn: number;
}

interface SeasonFlows {
  claims: number;
  recovery: number;
  retained: number;
  result: number;
  seniorEnd: number;
  juniorEnd: number;
  shortfall: number;
}

export function poolLedger(
  poolId: string,
  contracts: readonly PricedContract[],
  deposits: readonly Deposit[],
  scenario: LedgerScenario,
): PoolLedger {
  const own = contracts.filter((c) => c.poolId === poolId);
  const money = deposits.filter((d) => d.poolId === poolId);
  const sumInsured = own.reduce((s, c) => s + c.sumInsuredBRL, 0);
  const premiums = own.reduce((s, c) => s + c.premiumBRL, 0);
  const senior = money.filter((d) => d.tier === 'senior').reduce((s, d) => s + d.amountBRL, 0);
  const junior = money.filter((d) => d.tier === 'junior').reduce((s, d) => s + d.amountBRL, 0);
  const attachmentBRL = INVESTMENT.reinsuranceAttachment * sumInsured;

  const seasons = own.length ? Object.keys(own[0]!.payoutBySeason) : [];
  const claimsIn = (season: string) => own.reduce((s, c) => s + (c.payoutBySeason[season] ?? 0) * c.sumInsuredBRL, 0);
  const expectedRecovery = seasons.length ? mean(seasons.map((s) => Math.max(0, claimsIn(s) - attachmentBRL))) : 0;

  const platformRevenue = premiums * FEES.platformShareOfPremium;
  const frontingFees = premiums * FEES.frontingShareOfPremium;
  const reinsurancePremium = expectedRecovery * INVESTMENT.reinsuranceCostMultiple;

  const flowsFor = (claims: number): SeasonFlows => {
    const recovery = Math.max(0, claims - attachmentBRL);
    const retained = claims - recovery;
    const result = premiums - platformRevenue - frontingFees - reinsurancePremium - retained;
    const { seniorEnd, juniorEnd } = waterfall(senior, junior, result);
    const shortfall = Math.max(0, -(senior + junior + result));
    return { claims, recovery, retained, result, seniorEnd, juniorEnd, shortfall };
  };

  let flows: SeasonFlows;
  if (scenario === 'expected') {
    const all = seasons.map((s) => flowsFor(claimsIn(s)));
    const avg = (key: keyof SeasonFlows) => (all.length ? mean(all.map((f) => f[key])) : 0);
    flows = {
      claims: avg('claims'),
      recovery: avg('recovery'),
      retained: avg('retained'),
      result: avg('result'),
      seniorEnd: all.length ? avg('seniorEnd') : senior,
      juniorEnd: all.length ? avg('juniorEnd') : junior,
      shortfall: avg('shortfall'),
    };
  } else {
    if (own.length && !seasons.includes(scenario)) throw new RangeError(`unknown season ${scenario}`);
    flows = flowsFor(claimsIn(scenario));
  }

  return {
    poolId,
    contracts: own.length,
    farms: new Set(own.map((c) => c.farmName + c.locationId)).size,
    hectares: own.reduce((s, c) => s + c.areaHa, 0),
    sumInsuredBRL: sumInsured,
    premiumsBRL: premiums,
    platformRevenueBRL: platformRevenue,
    frontingFeesBRL: frontingFees,
    reinsurancePremiumBRL: reinsurancePremium,
    claimsBRL: flows.claims,
    reinsuranceRecoveryBRL: flows.recovery,
    retainedClaimsBRL: flows.retained,
    investorResultBRL: flows.seniorEnd + flows.juniorEnd - senior - junior,
    shortfallBRL: flows.shortfall,
    seniorCapitalBRL: senior,
    juniorCapitalBRL: junior,
    depositors: new Set(money.map((d) => d.investorName)).size,
    requiredCapitalBRL: attachmentBRL,
    funding: attachmentBRL > 0 ? (senior + junior) / attachmentBRL : 0,
    seniorReturn: returnRate(senior, flows.seniorEnd),
    juniorReturn: returnRate(junior, flows.juniorEnd),
  };
}

/** Payout of one contract in a scenario, in BRL. */
export function contractPayoutBRL(contract: PricedContract, scenario: LedgerScenario): number {
  const fraction = scenario === 'expected' ? contract.burnCost : (contract.payoutBySeason[scenario] ?? 0);
  return fraction * contract.sumInsuredBRL;
}

/** Totals across pools. */
export function totalLedger(ledgers: readonly PoolLedger[]) {
  const sum = (key: keyof PoolLedger) => ledgers.reduce((s, l) => s + (l[key] as number), 0);
  return {
    contracts: sum('contracts'),
    hectares: sum('hectares'),
    sumInsuredBRL: sum('sumInsuredBRL'),
    premiumsBRL: sum('premiumsBRL'),
    platformRevenueBRL: sum('platformRevenueBRL'),
    claimsBRL: sum('claimsBRL'),
    investorResultBRL: sum('investorResultBRL'),
    capitalBRL: sum('seniorCapitalBRL') + sum('juniorCapitalBRL'),
    requiredCapitalBRL: sum('requiredCapitalBRL'),
  };
}
