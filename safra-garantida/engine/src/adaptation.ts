/**
 * Premium discounts for farms that adapt.
 *
 * In a pure rainfall index the payout does not depend on farm practices, so these
 * discounts are not "lower expected payout". They are an incentive funded by an
 * adaptation budget (impact-investor tranche, redirected public subsidy, or lenders),
 * justified because adapted farms lose less in real terms, default less on credit,
 * and suffer less basis risk. Precedent: Plano Safra 2026/27 cuts loan interest
 * by up to 1 percentage point, up to 0.5 of it for a regular CAR.
 */

import { clamp } from './stats';

export type Verification = 'satellite' | 'registry' | 'declaration';

export interface Practice {
  id: string;
  label: string;
  why: string;
  /** ILLUSTRATIVE share of the premium removed. */
  discount: number;
  verifiedBy: Verification;
}

export const PRACTICES: readonly Practice[] = [
  {
    id: 'no_till',
    label: 'No-till with permanent soil cover',
    why: 'Covered soil holds more water through dry spells.',
    discount: 0.08,
    verifiedBy: 'satellite',
  },
  {
    id: 'cover_crops',
    label: 'Cover crops in the off-season',
    why: 'Builds organic matter and water-holding capacity.',
    discount: 0.06,
    verifiedBy: 'satellite',
  },
  {
    id: 'rotation',
    label: 'Crop rotation',
    why: 'Breaks pest cycles and improves soil structure.',
    discount: 0.05,
    verifiedBy: 'satellite',
  },
  {
    id: 'staggered_planting',
    label: 'Staggered planting dates',
    why: 'Not all fields flower in the same dry week.',
    discount: 0.04,
    verifiedBy: 'satellite',
  },
  {
    id: 'efficient_irrigation',
    label: 'Efficient irrigation (drip or pivot with scheduling)',
    why: 'Bridges dry spells with less water.',
    discount: 0.04,
    verifiedBy: 'declaration',
  },
  {
    id: 'car_regular',
    label: 'Up-to-date environmental registration (CAR)',
    why: 'Same requirement Plano Safra rewards; checked against SICAR.',
    discount: 0.03,
    verifiedBy: 'registry',
  },
] as const;

/** ILLUSTRATIVE cap so the discount can never exceed what the adaptation budget funds. */
export const MAX_ADAPTATION_DISCOUNT = 0.25;

export function adaptationDiscount(selectedIds: readonly string[]): number {
  const unknown = selectedIds.filter((id) => !PRACTICES.some((p) => p.id === id));
  if (unknown.length > 0) throw new Error(`unknown practice: ${unknown.join(', ')}`);
  const total = PRACTICES.filter((p) => selectedIds.includes(p.id)).reduce((sum, p) => sum + p.discount, 0);
  return clamp(total, 0, MAX_ADAPTATION_DISCOUNT);
}
