import { describe, expect, it } from 'vitest';
import {
  FEES,
  INVESTMENT,
  contractPayoutBRL,
  poolLedger,
  priceContract,
  totalLedger,
  waterfall,
  type Contract,
  type Deposit,
} from '../src';
import { BASELINE, syntheticHistory } from './fixtures';

const histories = new Map([['test_town', syntheticHistory()]]);

const contract = (over: Partial<Contract> = {}): Contract => ({
  id: 'C1',
  poolId: 'p',
  locationId: 'test_town',
  farmName: 'Fazenda Teste',
  farmerName: 'Placeholder farmer #001',
  areaHa: 100,
  sumInsuredPerHa: 1500,
  level: 'standard',
  practices: [],
  season: '2026/27',
  source: 'demo',
  createdAt: '2026-01-01',
  ...over,
});

const deposit = (over: Partial<Deposit> = {}): Deposit => ({
  id: 'D1',
  poolId: 'p',
  tier: 'senior',
  amountBRL: 1000,
  investorName: 'Investor A',
  source: 'demo',
  createdAt: '2026-01-01',
  ...over,
});

const priced = priceContract(contract(), histories, BASELINE);
const droughtSeason = '2000/01'; // driest synthetic season: full payout

describe('waterfall', () => {
  it('pays senior its target first and gives junior the rest', () => {
    const r = waterfall(100, 100, 50, 0.07);
    expect(r.seniorEnd).toBeCloseTo(107);
    expect(r.juniorEnd).toBeCloseTo(143);
  });
  it('takes losses from junior first, then senior, never below zero', () => {
    expect(waterfall(100, 100, -60, 0.07)).toEqual({ seniorEnd: 100 * 1.07, juniorEnd: 140 - 107 });
    expect(waterfall(100, 100, -150, 0.07)).toEqual({ seniorEnd: 50, juniorEnd: 0 });
    expect(waterfall(100, 100, -500, 0.07)).toEqual({ seniorEnd: 0, juniorEnd: 0 });
  });
  it('rejects negative capital', () => {
    expect(() => waterfall(-1, 0, 0)).toThrow(RangeError);
  });
});

describe('fees', () => {
  it('platform and fronting shares add up to the fee used by the pool model', () => {
    expect(FEES.platformShareOfPremium + FEES.frontingShareOfPremium).toBeCloseTo(INVESTMENT.feeShareOfPremium);
  });
});

describe('priceContract', () => {
  it('prices with the same engine as the farmer quote and keeps per-season payouts', () => {
    expect(priced.sumInsuredBRL).toBe(150_000);
    expect(priced.premiumBRL).toBeGreaterThan(0);
    expect(priced.payoutBySeason[droughtSeason]).toBe(1);
    expect(priced.municipality).toBe('Test Town');
  });
  it('fails loudly on an unknown location', () => {
    expect(() => priceContract(contract({ locationId: 'nowhere' }), histories, BASELINE)).toThrow(/unknown location/);
  });
});

describe('poolLedger', () => {
  const deposits = [deposit(), deposit({ id: 'D2', tier: 'junior', investorName: 'Investor B' })];

  it('platform revenue is the platform share of premiums, whatever the weather', () => {
    const expected = poolLedger('p', [priced], deposits, 'expected');
    const drought = poolLedger('p', [priced], deposits, droughtSeason);
    expect(expected.platformRevenueBRL).toBeCloseTo(priced.premiumBRL * FEES.platformShareOfPremium);
    expect(drought.platformRevenueBRL).toBe(expected.platformRevenueBRL);
  });

  it('in a total drought investors lose at most the attachment layer, the reinsurer pays the rest', () => {
    const l = poolLedger('p', [priced], deposits, droughtSeason);
    expect(l.claimsBRL).toBe(150_000);
    expect(l.retainedClaimsBRL).toBeCloseTo(INVESTMENT.reinsuranceAttachment * 150_000);
    expect(l.reinsuranceRecoveryBRL).toBeCloseTo(150_000 * (1 - INVESTMENT.reinsuranceAttachment));
    expect(l.investorResultBRL).toBeGreaterThanOrEqual(-2000);
    expect(l.juniorReturn).toBe(-1);
  });

  it('in a wet season there are no claims and investors gain', () => {
    const l = poolLedger('p', [priced], deposits, '2009/10');
    expect(l.claimsBRL).toBe(0);
    expect(l.investorResultBRL).toBeGreaterThan(0);
    expect(l.seniorReturn).toBeCloseTo(INVESTMENT.seniorTargetReturn);
  });

  it('expected claims equal the burn cost times cover', () => {
    const l = poolLedger('p', [priced], deposits, 'expected');
    expect(l.claimsBRL).toBeCloseTo(priced.burnCost * priced.sumInsuredBRL);
    expect(contractPayoutBRL(priced, 'expected')).toBeCloseTo(l.claimsBRL);
  });

  it('an under-funded pool shows the claims its deposits could not cover', () => {
    const l = poolLedger('p', [priced], deposits, droughtSeason);
    // 45k retained, 2k of capital plus the premium margin: the rest is a shortfall.
    expect(l.shortfallBRL).toBeGreaterThan(0);
    expect(l.investorResultBRL).toBe(-2000);
    const funded = poolLedger('p', [priced], [deposit({ amountBRL: 45_000 })], droughtSeason);
    expect(funded.shortfallBRL).toBe(0);
  });

  it('reports funding against the capital the pool needs', () => {
    const l = poolLedger('p', [priced], deposits, 'expected');
    expect(l.requiredCapitalBRL).toBeCloseTo(45_000);
    expect(l.funding).toBeCloseTo(2000 / 45_000);
    expect(l.depositors).toBe(2);
  });

  it('only counts its own pool and handles an empty pool', () => {
    const empty = poolLedger('other', [priced], deposits, 'expected');
    expect(empty).toMatchObject({ contracts: 0, sumInsuredBRL: 0, funding: 0, investorResultBRL: 0 });
  });

  it('rejects an unknown season', () => {
    expect(() => poolLedger('p', [priced], deposits, '1800/01')).toThrow(RangeError);
  });

  it('totals add up across pools', () => {
    const a = poolLedger('p', [priced], deposits, 'expected');
    const t = totalLedger([a, a]);
    expect(t.platformRevenueBRL).toBeCloseTo(2 * a.platformRevenueBRL);
    expect(t.capitalBRL).toBe(4000);
  });
});
