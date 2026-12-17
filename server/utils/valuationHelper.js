import ValuationRule from '../models/ValuationRule.js';

// Fallback baseline used only if admin has not yet configured a rule for a vehicleType
const FALLBACK_RULE = {
  baseScrapRatePerKg: 35,
  conditionMultipliers: {
    running: 1.15,
    non_running: 1.0,
    accident_damaged: 0.85,
    rusted_scrap: 0.7
  },
  fuelMultipliers: {
    petrol: 1.0,
    diesel: 1.05,
    cng: 1.02,
    electric: 1.12,
    hybrid: 1.08
  },
  ageDepreciationPerYear: 0.015,
  maxAgeDepreciation: 0.3,
  roadTaxRebatePercent: 15,
  minOfferVariancePercent: -15,
  maxOfferVariancePercent: 35
};

/**
 * Fetches active valuation rule for a given vehicleType, falling back gracefully.
 */
export const getActiveValuationRule = async (vehicleType) => {
  const rule =
    (await ValuationRule.findOne({ vehicleType, isActive: true })) ||
    (await ValuationRule.findOne({ vehicleType: 'other', isActive: true }));

  return rule || FALLBACK_RULE;
};

/**
 * Shared deterministic valuation formula used across clients, companies, and claims.
 */
export const calculateVehicleValuation = (vehicleInput, ruleInput) => {
  const rule = ruleInput || FALLBACK_RULE;
  const weightKg = Number(vehicleInput.weightKg) || 0;
  const year = Number(vehicleInput.year) || new Date().getFullYear();
  const condition = vehicleInput.condition || 'non_running';
  const fuelType = vehicleInput.fuelType || 'petrol';

  const baseScrapRatePerKg = Number(rule.baseScrapRatePerKg) || FALLBACK_RULE.baseScrapRatePerKg;
  const baseValue = Math.round(weightKg * baseScrapRatePerKg);

  const conditionMultiplier =
    rule.conditionMultipliers?.[condition] ??
    FALLBACK_RULE.conditionMultipliers[condition] ??
    1.0;

  const fuelMultiplier =
    rule.fuelMultipliers?.[fuelType] ??
    FALLBACK_RULE.fuelMultipliers[fuelType] ??
    1.0;

  const currentYear = new Date().getFullYear();
  const ageYears = Math.max(0, currentYear - year);
  const rawDepreciation = ageYears * (rule.ageDepreciationPerYear ?? FALLBACK_RULE.ageDepreciationPerYear);
  const cappedDepreciation = Math.min(
    rule.maxAgeDepreciation ?? FALLBACK_RULE.maxAgeDepreciation,
    rawDepreciation
  );
  const ageFactor = Number((1 - cappedDepreciation).toFixed(4));

  const formulaValuation = Math.max(
    500,
    Math.round(baseValue * conditionMultiplier * fuelMultiplier * ageFactor)
  );

  const roadTaxRebatePercent = rule.roadTaxRebatePercent ?? FALLBACK_RULE.roadTaxRebatePercent;
  const estimatedRoadTaxRebate = Math.round((formulaValuation * roadTaxRebatePercent) / 100);

  const minVariance = rule.minOfferVariancePercent ?? FALLBACK_RULE.minOfferVariancePercent;
  const maxVariance = rule.maxOfferVariancePercent ?? FALLBACK_RULE.maxOfferVariancePercent;

  const minAllowedOffer = Math.max(500, Math.round(formulaValuation * (1 + minVariance / 100)));
  const maxAllowedOffer = Math.round(formulaValuation * (1 + maxVariance / 100));

  return {
    baseScrapRatePerKg,
    baseValue,
    conditionMultiplier,
    fuelMultiplier,
    ageYears,
    ageFactor,
    formulaValuation,
    roadTaxRebatePercent,
    estimatedRoadTaxRebate,
    minAllowedOffer,
    maxAllowedOffer
  };
};
