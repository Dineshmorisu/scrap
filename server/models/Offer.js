import mongoose from 'mongoose';

const OfferSchema = new mongoose.Schema(
  {
    scrapRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ScrapRequest',
      required: true
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    companyProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CompanyProfile',
      required: true
    },
    formulaBaseAmount: {
      type: Number,
      required: true,
      min: 0
    },
    bonusOrAdjustment: {
      type: Number,
      default: 0
    },
    offeredAmount: {
      type: Number,
      required: [true, 'Offered amount is required'],
      min: [1, 'Offered amount must be positive']
    },
    pickupWindow: {
      type: String,
      required: [true, 'Pickup window is required'],
      trim: true
    },
    validUntil: {
      type: Date,
      required: [true, 'Offer validity date is required']
    },
    remarks: {
      type: String,
      trim: true,
      default: ''
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'withdrawn'],
      default: 'pending'
    }
  },
  {
    timestamps: true
  }
);

OfferSchema.index({ scrapRequest: 1, company: 1 });

export default mongoose.model('Offer', OfferSchema);
