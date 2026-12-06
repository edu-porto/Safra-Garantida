import { describe, expect, it } from 'vitest';
import {
  EMPTY_FARMER_FORM,
  EXAMPLE_FARM,
  canPrice,
  coverErrors,
  farmErrors,
  parsePositive,
  reviewErrors,
} from './farmerForm';

describe('farmer form validation', () => {
  it('starts empty and unpriceable, with helpful messages', () => {
    const errors = farmErrors(EMPTY_FARMER_FORM);
    expect(errors.locationId).toMatch(/municipality/);
    expect(errors.areaHa).toMatch(/hectares/);
    expect(canPrice(EMPTY_FARMER_FORM)).toBe(false);
  });

  it('accepts the example farm', () => {
    const form = { ...EMPTY_FARMER_FORM, ...EXAMPLE_FARM };
    expect(farmErrors(form)).toEqual({});
    expect(canPrice(form)).toBe(true);
  });

  it('rejects out-of-range areas and tiny cover', () => {
    expect(farmErrors({ ...EMPTY_FARMER_FORM, ...EXAMPLE_FARM, areaHa: '0' }).areaHa).toMatch(/between/);
    expect(coverErrors({ ...EMPTY_FARMER_FORM, sumInsuredPerHa: '50' }).sumInsuredPerHa).toBeDefined();
  });

  it('requires the basis-risk acknowledgement before confirming', () => {
    expect(reviewErrors(EMPTY_FARMER_FORM).acceptedBasisRisk).toBeDefined();
    expect(reviewErrors({ ...EMPTY_FARMER_FORM, acceptedBasisRisk: true })).toEqual({});
  });

  it('parses numbers, treating blank as missing', () => {
    expect(parsePositive('')).toBeNull();
    expect(parsePositive('abc')).toBeNull();
    expect(parsePositive('120')).toBe(120);
  });
});
