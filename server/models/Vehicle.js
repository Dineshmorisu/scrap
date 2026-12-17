import mongoose from 'mongoose';

const VehicleDocumentSchema = new mongoose.Schema(
  {
    docType: {
      type: String,
      enum: ['rc_book', 'insurance', 'id_proof', 'puc', 'other'],
      required: [true, 'Document type is required']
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

const VehicleSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    registrationNumber: {
      type: String,
      required: [true, 'Registration number is required'],
      unique: true,
      trim: true,
      uppercase: true
    },
    make: {
      type: String,
      required: [true, 'Vehicle make is required'],
      trim: true
    },
    model: {
      type: String,
      required: [true, 'Vehicle model is required'],
      trim: true
    },
    year: {
      type: Number,
      required: [true, 'Manufacturing year is required'],
      min: [1970, 'Year must be 1970 or later'],
      max: [new Date().getFullYear() + 1, 'Manufacturing year cannot be in the future']
    },
    vehicleType: {
      type: String,
      enum: ['two_wheeler', 'hatchback', 'sedan', 'suv', 'commercial', 'other'],
      required: [true, 'Vehicle type is required']
    },
    fuelType: {
      type: String,
      enum: ['petrol', 'diesel', 'cng', 'electric', 'hybrid'],
      required: [true, 'Fuel type is required']
    },
    chassisNumber: {
      type: String,
      required: [true, 'Chassis / VIN number is required'],
      trim: true,
      uppercase: true
    },
    engineNumber: {
      type: String,
      trim: true,
      uppercase: true,
      default: ''
    },
    weightKg: {
      type: Number,
      required: [true, 'Vehicle weight (kg) is required'],
      min: [50, 'Weight must be at least 50 kg']
    },
    mileageKm: {
      type: Number,
      default: 0,
      min: [0, 'Mileage cannot be negative']
    },
    condition: {
      type: String,
      enum: ['running', 'non_running', 'accident_damaged', 'rusted_scrap'],
      required: [true, 'Vehicle condition is required']
    },
    documents: {
      type: [VehicleDocumentSchema],
      default: []
    },
    status: {
      type: String,
      enum: ['active', 'listed', 'in_scrapping', 'scrapped'],
      default: 'active'
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model('Vehicle', VehicleSchema);
