import mongoose from 'mongoose';

const ScrapRequestSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    vehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vehicle',
      required: [true, 'Vehicle is required']
    },
    pickupAddress: {
      type: String,
      required: [true, 'Pickup address is required'],
      trim: true
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true
    },
    pincode: {
      type: String,
      required: [true, 'Pincode is required'],
      trim: true
    },
    preferredPickupDate: {
      type: Date,
      required: [true, 'Preferred pickup date is required']
    },
    notes: {
      type: String,
      trim: true,
      default: ''
    },
    estimatedValue: {
      type: Number,
      required: true,
      min: 0
    },
    valuationBreakdown: {
      baseScrapRatePerKg: Number,
      baseValue: Number,
      conditionMultiplier: Number,
      fuelMultiplier: Number,
      ageYears: Number,
      ageFactor: Number,
      formulaValuation: Number,
      roadTaxRebatePercent: Number,
      estimatedRoadTaxRebate: Number,
      minAllowedOffer: Number,
      maxAllowedOffer: Number
    },
    status: {
      type: String,
      enum: ['open', 'offer_accepted', 'in_progress', 'completed', 'cancelled'],
      default: 'open'
    },
    acceptedOffer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Offer',
      default: null
    },
    assignedCompany: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    assignedCompanyProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CompanyProfile',
      default: null
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model('ScrapRequest', ScrapRequestSchema);
