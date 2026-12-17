import mongoose from 'mongoose';

export const SCRAP_JOB_STAGES = [
  'document_verification',
  'pickup_scheduled',
  'vehicle_inspection',
  'depollution',
  'dismantling',
  'certificate_generated'
];

const StageEntrySchema = new mongoose.Schema(
  {
    stage: {
      type: String,
      enum: SCRAP_JOB_STAGES,
      required: true
    },
    notes: {
      type: String,
      trim: true,
      default: ''
    },
    inspectionDetails: {
      odometerReading: { type: Number, default: null },
      chassisVerified: { type: Boolean, default: false },
      batteryRemoved: { type: Boolean, default: false },
      fluidsDrained: { type: Boolean, default: false },
      salvageWeightKg: { type: Number, default: null },
      remarks: { type: String, trim: true, default: '' }
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    updatedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: true }
);

const ScrapJobSchema = new mongoose.Schema(
  {
    scrapRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ScrapRequest',
      required: true,
      unique: true
    },
    offer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Offer',
      required: true
    },
    vehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vehicle',
      required: true
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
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
    currentStage: {
      type: String,
      enum: SCRAP_JOB_STAGES,
      default: 'document_verification'
    },
    scheduledPickupDate: {
      type: Date,
      default: null
    },
    stageHistory: {
      type: [StageEntrySchema],
      default: []
    },
    completedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model('ScrapJob', ScrapJobSchema);
