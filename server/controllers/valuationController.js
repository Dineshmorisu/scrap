import ValuationRule from '../models/ValuationRule.js';
import Vehicle from '../models/Vehicle.js';
import { getActiveValuationRule, calculateVehicleValuation } from '../utils/valuationHelper.js';

// @desc    Get all shared vehicle valuation rules
// @route   GET /api/valuations/rules
// @access  Private
export const getValuationRules = async (req, res, next) => {
  try {
    const rules = await ValuationRule.find()
      .populate('updatedBy', 'name email')
      .sort({ vehicleType: 1 });

    res.json({
      success: true,
      message: 'Valuation rules retrieved successfully',
      data: rules
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create or update valuation rule for a vehicle type
// @route   PUT /api/valuations/rules/:vehicleType
// @access  Private (admin)
export const upsertValuationRule = async (req, res, next) => {
  try {
    const { vehicleType } = req.params;
    const validTypes = ['two_wheeler', 'hatchback', 'sedan', 'suv', 'commercial', 'other'];

    if (!validTypes.includes(vehicleType)) {
      res.status(400);
      throw new Error('Invalid vehicle type');
    }

    const {
      baseScrapRatePerKg,
      conditionMultipliers,
      fuelMultipliers,
      ageDepreciationPerYear,
      maxAgeDepreciation,
      roadTaxRebatePercent,
      minOfferVariancePercent,
      maxOfferVariancePercent,
      isActive
    } = req.body;

    let rule = await ValuationRule.findOne({ vehicleType });

    if (rule) {
      if (baseScrapRatePerKg !== undefined) rule.baseScrapRatePerKg = baseScrapRatePerKg;
      if (conditionMultipliers) {
        rule.conditionMultipliers = { ...rule.conditionMultipliers.toObject(), ...conditionMultipliers };
      }
      if (fuelMultipliers) {
        rule.fuelMultipliers = { ...rule.fuelMultipliers.toObject(), ...fuelMultipliers };
      }
      if (ageDepreciationPerYear !== undefined) rule.ageDepreciationPerYear = ageDepreciationPerYear;
      if (maxAgeDepreciation !== undefined) rule.maxAgeDepreciation = maxAgeDepreciation;
      if (roadTaxRebatePercent !== undefined) rule.roadTaxRebatePercent = roadTaxRebatePercent;
      if (minOfferVariancePercent !== undefined) rule.minOfferVariancePercent = minOfferVariancePercent;
      if (maxOfferVariancePercent !== undefined) rule.maxOfferVariancePercent = maxOfferVariancePercent;
      if (isActive !== undefined) rule.isActive = isActive;
      rule.updatedBy = req.user._id;
      await rule.save();
    } else {
      rule = await ValuationRule.create({
        vehicleType,
        baseScrapRatePerKg,
        conditionMultipliers,
        fuelMultipliers,
        ageDepreciationPerYear,
        maxAgeDepreciation,
        roadTaxRebatePercent,
        minOfferVariancePercent,
        maxOfferVariancePercent,
        isActive: isActive !== undefined ? isActive : true,
        updatedBy: req.user._id
      });
    }

    res.json({
      success: true,
      message: `Valuation rule for ${vehicleType} saved successfully`,
      data: rule
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Calculate shared formula valuation preview for a vehicle or spec payload
// @route   POST /api/valuations/calculate
// @access  Private
export const calculateValuationPreview = async (req, res, next) => {
  try {
    let vehicleInput = req.body;

    if (req.body.vehicleId) {
      const vehicle = await Vehicle.findById(req.body.vehicleId);
      if (!vehicle) {
        res.status(404);
        throw new Error('Vehicle not found');
      }
      if (req.user.role === 'user' && !vehicle.owner.equals(req.user._id)) {
        res.status(403);
        throw new Error('Not authorized to value this vehicle');
      }
      vehicleInput = vehicle;
    }

    if (!vehicleInput.vehicleType || !vehicleInput.weightKg) {
      res.status(400);
      throw new Error('vehicleType and weightKg are required for valuation calculation');
    }

    const rule = await getActiveValuationRule(vehicleInput.vehicleType);
    const breakdown = calculateVehicleValuation(vehicleInput, rule);

    res.json({
      success: true,
      message: 'Valuation calculated successfully',
      data: breakdown
    });
  } catch (error) {
    next(error);
  }
};
