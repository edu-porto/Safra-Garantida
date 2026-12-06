/** Farmer form state and validation. Pure, so it is unit-tested without a browser. */
import { PRICING, type CoverageLevel } from '@safra/engine';

export interface FarmerForm {
  locationId: string;
  /** Kept as text so the field can be empty and show its placeholder. */
  areaHa: string;
  sumInsuredPerHa: string;
  level: CoverageLevel;
  practices: string[];
  acceptedBasisRisk: boolean;
}

export const EMPTY_FARMER_FORM: FarmerForm = {
  locationId: '',
  areaHa: '',
  sumInsuredPerHa: String(PRICING.defaultSumInsuredPerHa),
  level: 'standard',
  practices: [],
  acceptedBasisRisk: false,
};

/** A one-click example so evaluators can walk the flow quickly. */
export const EXAMPLE_FARM: Partial<FarmerForm> = { locationId: 'passo_fundo', areaHa: '120' };

export type FarmerErrors = Partial<Record<'locationId' | 'areaHa' | 'sumInsuredPerHa' | 'acceptedBasisRisk', string>>;

export function parsePositive(text: string): number | null {
  if (text.trim() === '') return null;
  const value = Number(text);
  return Number.isFinite(value) ? value : null;
}

export function farmErrors(form: FarmerForm): FarmerErrors {
  const errors: FarmerErrors = {};
  if (!form.locationId) errors.locationId = 'Choose the municipality where the farm is.';
  const area = parsePositive(form.areaHa);
  if (area === null) errors.areaHa = 'Enter the planted area in hectares.';
  else if (area < PRICING.minAreaHa || area > PRICING.maxAreaHa)
    errors.areaHa = `Enter between ${PRICING.minAreaHa} and ${PRICING.maxAreaHa.toLocaleString('en-US')} ha.`;
  return errors;
}

export function coverErrors(form: FarmerForm): FarmerErrors {
  const value = parsePositive(form.sumInsuredPerHa);
  if (value === null || value < 100) return { sumInsuredPerHa: 'Enter at least R$100 per hectare.' };
  return {};
}

export function reviewErrors(form: FarmerForm): FarmerErrors {
  return form.acceptedBasisRisk ? {} : { acceptedBasisRisk: 'Please confirm you understand how payouts work.' };
}

/** True when the inputs are complete enough to price. */
export function canPrice(form: FarmerForm): boolean {
  return Object.keys(farmErrors(form)).length === 0 && Object.keys(coverErrors(form)).length === 0;
}
