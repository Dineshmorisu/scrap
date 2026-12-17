import mongoose from 'mongoose';

const ClaimSchema = new mongoose.Schema(
  {
    claimNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    certificate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Certificate',
      required: true
    },
    scrapJob: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ScrapJob',
      required: true
    },
    vehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vehicle',
      required: true
    },
    claimType: {
      type: String,
      enum: ['scrap_payout', 'road_tax_rebate', 'combined'],
      required: [true, 'Claim type is required']
    },
    scrapPayoutAmount: {
      type: Number,
      default: 0,
      min: 0
    },
    roadTaxRebateAmount: {
      type: Number,
      default: 0,
      min: 0
    },
    totalClaimAmount: {
      type: Number,
      required: true,
      min: [1, 'Claim amount must be greater than zero']
    },
    bankDetails: {
      accountHolderName: {
        type: String,
        required: [true, 'Account holder name is required'],
        trim: true
      },
      accountNumber: {
        type: String,
        required: [true, 'Bank account number is required'],
        trim: true
      },
      ifscCode: {
        type: String,
        required: [true, 'IFSC code is required'],
        trim: true,
        uppercase: true
      },
      bankName: {
        type: String,
        required: [true, 'Bank name is required'],
        trim: true
      }
    },
    remarks: {
      type: String,
      trim: true,
      default: ''
    },
    status: {
      type: String,
      enum: ['submitted', 'under_review', 'approved', 'rejected', 'paid'],
      default: 'submitted'
    },
    adminNotes: {
      type: String,
      trim: true,
      default: ''
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    reviewedAt: {
      type: Date,
      default: null
    },
    transactionId: {
      type: String,
      trim: true,
      default: null
    },
    paidAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model('Claim', ClaimSchema);
