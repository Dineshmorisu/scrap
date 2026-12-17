import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Vehicle from '../models/Vehicle.js';
import ScrapRequest from '../models/ScrapRequest.js';
import CompanyProfile from '../models/CompanyProfile.js';
import { getPagination, formatPaginatedResponse } from '../utils/pagination.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// @desc    Get vehicles (own vehicles for user, all for admin)
// @route   GET /api/vehicles
// @access  Private (user, admin)
export const getVehicles = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { search, status, vehicleType } = req.query;

    const filter = {};
    if (req.user.role !== 'admin') {
      filter.owner = req.user._id;
    }
    if (status) filter.status = status;
    if (vehicleType) filter.vehicleType = vehicleType;
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { registrationNumber: regex },
        { make: regex },
        { model: regex },
        { chassisNumber: regex }
      ];
    }

    const [items, total] = await Promise.all([
      Vehicle.find(filter)
        .populate('owner', 'name email phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Vehicle.countDocuments(filter)
    ]);

    res.json({
      success: true,
      message: 'Vehicles retrieved successfully',
      data: formatPaginatedResponse(items, total, page, limit)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single vehicle by ID
// @route   GET /api/vehicles/:id
// @access  Private (owner, approved company with open/assigned request, admin)
export const getVehicleById = async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id).populate('owner', 'name email phone');
    if (!vehicle) {
      res.status(404);
      throw new Error('Vehicle not found');
    }

    const isOwner = vehicle.owner._id.equals(req.user._id);
    const isAdmin = req.user.role === 'admin';

    let isAuthorizedCompany = false;
    if (req.user.role === 'company') {
      const companyProfile = await CompanyProfile.findOne({ user: req.user._id, approvalStatus: 'approved' });
      if (companyProfile) {
        const linkedRequest = await ScrapRequest.findOne({
          vehicle: vehicle._id,
          $or: [{ status: 'open' }, { assignedCompany: req.user._id }]
        });
        isAuthorizedCompany = Boolean(linkedRequest);
      }
    }

    if (!isOwner && !isAdmin && !isAuthorizedCompany) {
      res.status(403);
      throw new Error('Not authorized to view this vehicle');
    }

    res.json({
      success: true,
      message: 'Vehicle retrieved successfully',
      data: vehicle
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Register a new vehicle
// @route   POST /api/vehicles
// @access  Private (user)
export const createVehicle = async (req, res, next) => {
  try {
    const {
      registrationNumber,
      make,
      model,
      year,
      vehicleType,
      fuelType,
      chassisNumber,
      engineNumber,
      weightKg,
      mileageKm,
      condition
    } = req.body;

    const vehicle = await Vehicle.create({
      owner: req.user._id,
      registrationNumber,
      make,
      model,
      year,
      vehicleType,
      fuelType,
      chassisNumber,
      engineNumber,
      weightKg,
      mileageKm,
      condition,
      status: 'active'
    });

    res.status(201).json({
      success: true,
      message: 'Vehicle registered successfully',
      data: vehicle
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update vehicle details
// @route   PUT /api/vehicles/:id
// @access  Private (user owner)
export const updateVehicle = async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) {
      res.status(404);
      throw new Error('Vehicle not found');
    }

    if (!vehicle.owner.equals(req.user._id) && req.user.role !== 'admin') {
      res.status(403);
      throw new Error('Not authorized to update this vehicle');
    }

    if (['in_scrapping', 'scrapped'].includes(vehicle.status)) {
      res.status(400);
      throw new Error('Cannot modify a vehicle that is currently in scrapping or already scrapped');
    }

    const allowedFields = [
      'registrationNumber',
      'make',
      'model',
      'year',
      'vehicleType',
      'fuelType',
      'chassisNumber',
      'engineNumber',
      'weightKg',
      'mileageKm',
      'condition'
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        vehicle[field] = req.body[field];
      }
    });

    await vehicle.save();

    res.json({
      success: true,
      message: 'Vehicle updated successfully',
      data: vehicle
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete vehicle (only when active/unlisted)
// @route   DELETE /api/vehicles/:id
// @access  Private (user owner)
export const deleteVehicle = async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) {
      res.status(404);
      throw new Error('Vehicle not found');
    }

    if (!vehicle.owner.equals(req.user._id) && req.user.role !== 'admin') {
      res.status(403);
      throw new Error('Not authorized to delete this vehicle');
    }

    if (vehicle.status !== 'active') {
      res.status(400);
      throw new Error('Only active vehicles without active scrap requests can be deleted');
    }

    await vehicle.deleteOne();

    res.json({
      success: true,
      message: 'Vehicle deleted successfully',
      data: { _id: vehicle._id }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload vehicle document (RC book, insurance, ID proof, PUC)
// @route   POST /api/vehicles/:id/documents
// @access  Private (user owner)
export const uploadVehicleDocument = async (req, res, next) => {
  try {
    if (!req.file) {
      res.status(400);
      throw new Error('Please upload a document file (PDF, JPG, PNG, WEBP)');
    }

    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) {
      res.status(404);
      throw new Error('Vehicle not found');
    }

    if (!vehicle.owner.equals(req.user._id)) {
      res.status(403);
      throw new Error('Not authorized to upload documents for this vehicle');
    }

    const docType = req.body.docType || 'rc_book';
    vehicle.documents.push({
      docType,
      fileName: req.file.originalname,
      fileUrl: `/uploads/${req.file.filename}`
    });

    await vehicle.save();

    res.status(201).json({
      success: true,
      message: 'Vehicle document uploaded successfully',
      data: vehicle
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a document from a vehicle
// @route   DELETE /api/vehicles/:id/documents/:docId
// @access  Private (user owner)
export const deleteVehicleDocument = async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) {
      res.status(404);
      throw new Error('Vehicle not found');
    }

    if (!vehicle.owner.equals(req.user._id)) {
      res.status(403);
      throw new Error('Not authorized to modify this vehicle');
    }

    const doc = vehicle.documents.id(req.params.docId);
    if (!doc) {
      res.status(404);
      throw new Error('Document not found');
    }

    // Best-effort cleanup of local uploaded file
    if (doc.fileUrl && doc.fileUrl.startsWith('/uploads/')) {
      const filePath = path.join(__dirname, '..', doc.fileUrl.replace(/^\//, ''));
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    doc.deleteOne();
    await vehicle.save();

    res.json({
      success: true,
      message: 'Document removed successfully',
      data: vehicle
    });
  } catch (error) {
    next(error);
  }
};
