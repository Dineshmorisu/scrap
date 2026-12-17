import mongoose from 'mongoose';

const CompanyDocumentSchema = new mongoose.Schema(
  {
    docType: {
      type: String,
      enum: ['rvsf_license', 'business_registration', 'pollution_clearance', 'other'],
      required: true
    },
    fileName: {
      type: String,
      required: true,
      trim: true
    },
    fileUrl: {
      type: String,
      required: true,
      trim: true
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: true }
);

const CompanyProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true
    },
    registrationNumber: {
      type: String,
      required: [true, 'Registration number is required'],
      unique: true,
      trim: true,
      uppercase: true
    },
    licenseNumber: {
      type: String,
      required: [true, 'RVSF / Scrapping license number is required'],
      trim: true,
      uppercase: true
    },
    address: {
      type: String,
      required: [true, 'Facility address is required'],
      trim: true
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true
    },
    contactPhone: {
      type: String,
      required: [true, 'Contact phone is required'],
      trim: true
    },
    serviceAreas: {
      type: [String],
      default: []
    },
    documents: {
      type: [CompanyDocumentSchema],
      default: []
    },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending'
    },
    rejectionReason: {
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
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model('CompanyProfile', CompanyProfileSchema);
