import Certificate from '../models/Certificate.js';
import { getPagination, formatPaginatedResponse } from '../utils/pagination.js';

// @desc    Get Certificates of Deposit (filtered by role)
// @route   GET /api/certificates
// @access  Private
export const getCertificates = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { search, status } = req.query;

    const filter = {};
    if (req.user.role === 'user') filter.owner = req.user._id;
    if (req.user.role === 'company') filter.company = req.user._id;
    if (status) filter.status = status;

    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { certificateNumber: regex },
        { 'vehicleSnapshot.registrationNumber': regex },
        { 'vehicleSnapshot.make': regex },
        { 'vehicleSnapshot.model': regex },
        { 'companySnapshot.companyName': regex }
      ];
    }

    const [items, total] = await Promise.all([
      Certificate.find(filter)
        .populate('owner', 'name email phone')
        .populate('companyProfile', 'companyName city licenseNumber')
        .sort({ issuedAt: -1 })
        .skip(skip)
        .limit(limit),
      Certificate.countDocuments(filter)
    ]);

    res.json({
      success: true,
      message: 'Certificates retrieved successfully',
      data: formatPaginatedResponse(items, total, page, limit)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single Certificate of Deposit by ID
// @route   GET /api/certificates/:id
// @access  Private (owner, issuing company, admin)
export const getCertificateById = async (req, res, next) => {
  try {
    const certificate = await Certificate.findById(req.params.id)
      .populate('owner', 'name email phone address')
      .populate('companyProfile', 'companyName city address licenseNumber registrationNumber contactPhone')
      .populate('scrapJob', 'currentStage completedAt stageHistory');

    if (!certificate) {
      res.status(404);
      throw new Error('Certificate of Deposit not found');
    }

    const isOwner = certificate.owner._id.equals(req.user._id);
    const isCompany = certificate.company.equals(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isCompany && !isAdmin) {
      res.status(403);
      throw new Error('Not authorized to view this certificate');
    }

    res.json({
      success: true,
      message: 'Certificate retrieved successfully',
      data: certificate
    });
  } catch (error) {
    next(error);
  }
};
