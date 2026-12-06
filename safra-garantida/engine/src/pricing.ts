/** Price a farmer's cover from the location's real seasonal rainfall history. */

import { adaptationDiscount } from './adaptation';
import { COVERAGE_LEVELS, PRICING, type CoverageLevel } from './config';
import { mean } from './stats';
import { describeTrigger, payoutFraction, thresholdsForLevel, type Thresholds } from './trigger';
import type { Baseline, LocationHistory } from './types';

export interface CoverRequest {
  history: LocationHistory;
  baseline: Baseline;
  level: CoverageLevel;
  areaHa: number;
  sumInsuredPerHa: number;
  practices: readonly string[];
}

export interface SeasonPayout {
  label: string;
  rainfallMm: number;
  fraction: number;
  amountBRL: number;
}

export interface Quote {
  thresholds: Thresholds;
  triggerText: string;
  sumInsuredBRL: number;
  /** Average share of sum insured paid per season over the whole history. */
  burnCost: number;
  /** Share of seasons with any payout. */
  triggerFrequency: number;
  /** Premium rate before the adaptation discount. */
  technicalRate: number;
  discount: number;
  premiumRate: number;
  premiumBeforeDiscountBRL: number;
  premiumBRL: number;
  savingsBRL: number;
  history: SeasonPayout[];
}

export function validateRequest(req: CoverRequest): void {
  if (!(req.areaHa >= PRICING.minAreaHa && req.areaHa <= PRICING.maxAreaHa)) {
    throw new RangeError(`area must be between ${PRICING.minAreaHa} and ${PRICING.maxAreaHa} ha`);
  }
  if (!(req.sumInsuredPerHa > 0)) throw new RangeError('sum insured per hectare must be positive');
  if (!(req.level in COVERAGE_LEVELS)) throw new RangeError(`unknown coverage level ${req.level}`);
}

export function quoteCover(req: CoverRequest): Quote {
  validateRequest(req);
  const thresholds = thresholdsForLevel(req.history, req.baseline, req.level);
  const sumInsuredBRL = req.areaHa * req.sumInsuredPerHa;

  const history = req.history.seasons.map((s) => {
    const fraction = payoutFraction(s.rainfall_mm, thresholds);
    return { label: s.label, rainfallMm: s.rainfall_mm, fraction, amountBRL: fraction * sumInsuredBRL };
  });
  const fractions = history.map((h) => h.fraction);
  const burnCost = mean(fractions);
  const technicalRate = burnCost * (1 + PRICING.loading);
  const discount = adaptationDiscount(req.practices);
  const premiumRate = technicalRate * (1 - discount);

  const premiumBeforeDiscountBRL = technicalRate * sumInsuredBRL;
  const premiumBRL = premiumRate * sumInsuredBRL;
  return {
    thresholds,
    triggerText: describeTrigger(req.history, thresholds),
    sumInsuredBRL,
    burnCost,
    triggerFrequency: fractions.filter((f) => f > 0).length / fractions.length,
    technicalRate,
    discount,
    premiumRate,
    premiumBeforeDiscountBRL,
    premiumBRL,
    savingsBRL: premiumBeforeDiscountBRL - premiumBRL,
    history,
  };
}
