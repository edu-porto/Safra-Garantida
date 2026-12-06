import { describe, expect, it } from 'vitest';
import { INVESTMENT, investmentOutlook, poolEconomics, poolHistory, trancheReturns, type PoolEconomics } from '../src';
import { BASELINE, syntheticHistory } from './fixtures';

const { reinsuranceAttachment: A, seniorShareOfCapital: S, seniorTargetReturn: target } = INVESTMENT;

/** Economics with a fixed net premium margin, for testing the waterfall in isolation. */
function econWithNetPremium(net: number): PoolEconomics {
  return { premium: net, fees: 0, reinsurance: 0, capital: A, burnCost: 0 };
}

describe('trancheReturns (waterfall)', () => {
  it('in a season with no payout, senior earns its target and junior takes the rest', () => {
    const net = 0.05;
    const r = trancheReturns(econWithNetPremium(net), 0);
    expect(r.senior).toBeCloseTo(target);
    const juniorCapital = A * (1 - S);
    const expectedJunior = (A + net - A * S * (1 + target)) / juniorCapital - 1;
    expect(r.junior).toBeCloseTo(expectedJunior);
  });

  it('losses hit the junior tranche first', () => {
    const smallLoss = (A * (1 - S)) / 2; // half the junior capital
    const r = trancheReturns(econWithNetPremium(0), smallLoss);
    expect(r.junior).toBeLessThan(0);
    expect(r.senior).toBeGreaterThanOrEqual(0);
  });

  it('senior only loses after junior is wiped out', () => {
    const r = trancheReturns(econWithNetPremium(0), A);
    expect(r.junior).toBe(-1);
    expect(r.senior).toBe(-1);
    const partial = trancheReturns(econWithNetPremium(0), A * (1 - S) + 0.01);
    expect(partial.junior).toBe(-1);
    expect(partial.senior).toBeLessThan(0);
    expect(partial.senior).toBeGreaterThan(-1);
  });

  it('reinsurance caps what investors can lose: payouts above the attachment cost them nothing more', () => {
    const econ = econWithNetPremium(0.02);
    expect(trancheReturns(econ, 1)).toEqual(trancheReturns(econ, A));
  });
});

describe('poolEconomics', () => {
  it('charges reinsurance on the expected loss above the attachment', () => {
    const history = [
      { season: 1, label: 'a', payout: 0 },
      { season: 2, label: 'b', payout: A + 0.2 },
    ];
    const econ = poolEconomics(history);
    expect(econ.reinsurance).toBeCloseTo(0.1 * INVESTMENT.reinsuranceCostMultiple);
    expect(econ.fees).toBeCloseTo(econ.premium * INVESTMENT.feeShareOfPremium);
    expect(econ.capital).toBe(A);
  });
});

describe('poolHistory', () => {
  it('averages member payouts season by season', () => {
    const dry = syntheticHistory({ id: 'dry' });
    const wet = syntheticHistory({
      id: 'wet',
      seasons: dry.seasons.map((s) => ({ ...s, rainfall_mm: s.season === 2000 ? 1000 : s.rainfall_mm })),
    });
    const pool = poolHistory([dry, wet], BASELINE, 'plus');
    // 2000/01: dry location pays 100%, wet location pays 0% -> pool pays 50%.
    expect(pool[0]!.payout).toBeCloseTo(0.5);
  });

  it('rejects an empty pool', () => {
    expect(() => poolHistory([], BASELINE, 'standard')).toThrow();
  });
});

describe('investmentOutlook', () => {
  const history = poolHistory([syntheticHistory()], BASELINE, 'standard');

  it('enforces the minimum ticket', () => {
    expect(() => investmentOutlook(history, 'senior', INVESTMENT.minimumBRL - 1)).toThrow(RangeError);
  });

  it('returns normal, bad and extreme scenarios with end values in BRL', () => {
    const outlook = investmentOutlook(history, 'junior', 1000);
    expect(outlook.scenarios.map((s) => s.key)).toEqual(['normal', 'bad', 'extreme']);
    outlook.scenarios.forEach((s) => expect(s.endValueBRL).toBeCloseTo(1000 * (1 + s.returnRate)));
  });

  it('junior is riskier than senior: it loses at least as often', () => {
    const senior = investmentOutlook(history, 'senior', 1000);
    const junior = investmentOutlook(history, 'junior', 1000);
    expect(junior.lossFrequency).toBeGreaterThanOrEqual(senior.lossFrequency);
  });
});
