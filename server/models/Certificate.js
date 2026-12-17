import mongoose from 'mongoose';

const CertificateSchema = new mongoose.Schema(
  {
    certificateNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    verificationHash: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    scrapJob: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ScrapJob',
      required: true,
      unique: true
    },
    scrapRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ScrapRequest',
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
    scrapValueAgreed: {
      type: Number,
      required: true
    },
    vehicleSnapshot: {
      registrationNumber: String,
      make: String,
      model: String,
      year: Number,
      vehicleType: String,
      fuelType: String,
      chassisNumber: String,
      engineNumber: String,
      weightKg: Number
    },
    companySnapshot: {
      companyName: String,
      registrationNumber: String,
      licenseNumber: String,
      city: String
    },
    issuedAt: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['issued', 'claimed', 'revoked'],
      default: 'issued'
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model('Certificate', CertificateSchema);
