/**
 * Every tunable number in the engine, in one place.
 *
 * Values marked ILLUSTRATIVE are product assumptions for this prototype, not market
 * data or quotes. A real product would calibrate them with an insurer, reinsurer
 * and agronomists.
 */

/** Coverage levels: strike and exit as percentiles of baseline seasonal rainfall. */
export const COVERAGE_LEVELS = {
  essential: {
    label: 'Essential',
    blurb: 'Pays only in severe droughts (about 1 season in 10).',
    strikePercentile: 10,
    exitPercentile: 2,
  },
  standard: {
    label: 'Standard',
    blurb: 'Pays in serious droughts (about 1 season in 7).',
    strikePercentile: 15,
    exitPercentile: 3,
  },
  plus: {
    label: 'Plus',
    blurb: 'Pays in any notably dry season (about 1 season in 5). Same design as the backtest.',
    strikePercentile: 20,
    exitPercentile: 5,
  },
} as const;

export type CoverageLevel = keyof typeof COVERAGE_LEVELS;

export const PRICING = {
  /** ILLUSTRATIVE. Premium = burn cost x (1 + loading): expenses, capital, reinsurance. Matches backtest/config.py. */
  loading: 0.5,
  /** ILLUSTRATIVE default for the farmer form: maximum payout per hectare, in BRL. Farmers set their own. */
  defaultSumInsuredPerHa: 1500,
  /** Guard rails for the farmer form. */
  minAreaHa: 1,
  maxAreaHa: 5000,
} as const;

/** Days from the end of the crop window to money in the account. ILLUSTRATIVE operational target. */
export const PARAMETRIC_SETTLEMENT_DAYS = 7;

/**
 * ILLUSTRATIVE split of the fees taken from every premium.
 * The platform's revenue (our profit line) is its share; the licensed insurer earns a fronting fee.
 */
export const FEES = {
  platformShareOfPremium: 0.07, // Safra Garantida: technology, distribution, data
  frontingShareOfPremium: 0.05, // licensed insurer that issues the policies
} as const;

export const INVESTMENT = {
  /** Minimum ticket in BRL (from the product brief). */
  minimumBRL: 100,
  /**
   * ILLUSTRATIVE pool structure. Investors fully collateralise losses up to the
   * reinsurance attachment; a reinsurer pays losses above it.
   */
  reinsuranceAttachment: 0.3, // pool payout (share of sum insured) where reinsurance starts
  reinsuranceCostMultiple: 1.3, // reinsurance premium = multiple x expected loss in its layer
  /** All fees as a share of premium: platform + insurer fronting. */
  feeShareOfPremium: FEES.platformShareOfPremium + FEES.frontingShareOfPremium,
  /** Tranches split the investor capital. Senior is paid first and loses last. */
  seniorShareOfCapital: 0.5,
  seniorTargetReturn: 0.07, // ILLUSTRATIVE target, capped: senior never earns more than this
} as const;

export type Tier = 'senior' | 'junior';
