import { describe, expect, it } from 'vitest';
import { PRICING, quoteCover, type CoverRequest } from '../src';
import { BASELINE, syntheticHistory } from './fixtures';

const base: CoverRequest = {
  history: syntheticHistory(),
  baseline: BASELINE,
  level: 'plus',
  areaHa: 100,
  sumInsuredPerHa: 1000,
  practices: [],
};

describe('quoteCover', () => {
  it('prices from the historical burn cost plus the loading', () => {
    // Strike 280, exit 145: 100 mm -> 1, 200 mm -> 80/135, all others 0.
    const quote = quoteCover(base);
    const expectedBurn = (1 + 80 / 135) / 10;
    expect(quote.burnCost).toBeCloseTo(expectedBurn);
    expect(quote.technicalRate).toBeCloseTo(expectedBurn * (1 + PRICING.loading));
    expect(quote.triggerFrequency).toBeCloseTo(0.2);
  });

  it('computes sum insured and premium in BRL', () => {
    const quote = quoteCover(base);
    expect(quote.sumInsuredBRL).toBe(100_000);
    expect(quote.premiumBRL).toBeCloseTo(quote.premiumRate * 100_000);
  });

  it('scales the premium linearly with area', () => {
    const small = quoteCover(base);
    const large = quoteCover({ ...base, areaHa: 300 });
    expect(large.premiumBRL).toBeCloseTo(small.premiumBRL * 3);
  });

  it('lowers the premium for adaptive practices and reports the saving', () => {
    const plain = quoteCover(base);
    const adapted = quoteCover({ ...base, practices: ['no_till', 'cover_crops'] });
    expect(adapted.discount).toBeCloseTo(0.14);
    expect(adapted.premiumBRL).toBeCloseTo(plain.premiumBRL * 0.86);
    expect(adapted.savingsBRL).toBeCloseTo(plain.premiumBRL - adapted.premiumBRL);
  });

  it('costs more for broader cover', () => {
    const essential = quoteCover({ ...base, level: 'essential' });
    const plus = quoteCover(base);
    expect(plus.premiumRate).toBeGreaterThan(essential.premiumRate);
  });

  it('shows what each historical season would have paid', () => {
    const quote = quoteCover(base);
    expect(quote.history).toHaveLength(10);
    expect(quote.history[0]).toMatchObject({ label: '2000/01', fraction: 1, amountBRL: 100_000 });
    expect(quote.history[9]!.amountBRL).toBe(0);
  });

  it('validates inputs', () => {
    expect(() => quoteCover({ ...base, areaHa: 0 })).toThrow(RangeError);
    expect(() => quoteCover({ ...base, areaHa: PRICING.maxAreaHa + 1 })).toThrow(RangeError);
    expect(() => quoteCover({ ...base, sumInsuredPerHa: -5 })).toThrow(RangeError);
  });
});
