import mongoose from 'mongoose';

const ValuationRuleSchema = new mongoose.Schema(
  {
    vehicleType: {
      type: String,
      enum: ['two_wheeler', 'hatchback', 'sedan', 'suv', 'commercial', 'other'],
      required: [true, 'Vehicle type is required'],
      unique: true
    },
    baseScrapRatePerKg: {
      type: Number,
      required: [true, 'Base scrap rate per kg is required'],
      min: [1, 'Base rate must be at least 1']
    },
    conditionMultipliers: {
      running: { type: Number, required: true, min: 0.1, default: 1.15 },
      non_running: { type: Number, required: true, min: 0.1, default: 1.0 },
      accident_damaged: { type: Number, required: true, min: 0.1, default: 0.85 },
      rusted_scrap: { type: Number, required: true, min: 0.1, default: 0.7 }
    },
    fuelMultipliers: {
      petrol: { type: Number, required: true, min: 0.1, default: 1.0 },
      diesel: { type: Number, required: true, min: 0.1, default: 1.05 },
      cng: { type: Number, required: true, min: 0.1, default: 1.02 },
      electric: { type: Number, required: true, min: 0.1, default: 1.12 },
      hybrid: { type: Number, required: true, min: 0.1, default: 1.08 }
    },
    ageDepreciationPerYear: {
      type: Number,
      required: true,
      min: 0,
      max: 0.2,
      default: 0.015
    },
    maxAgeDepreciation: {
      type: Number,
      required: true,
      min: 0,
      max: 0.8,
      default: 0.3
    },
    roadTaxRebatePercent: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
      default: 15
    },
    minOfferVariancePercent: {
      type: Number,
      default: -15
    },
    maxOfferVariancePercent: {
      type: Number,
      default: 35
    },
    isActive: {
      type: Boolean,
      default: true
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model('ValuationRule', ValuationRuleSchema);
