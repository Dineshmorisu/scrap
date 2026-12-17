import CompanyProfile from '../models/CompanyProfile.js';
import { getPagination, formatPaginatedResponse } from '../utils/pagination.js';
import { createAndEmitNotification } from '../utils/notificationHelper.js';
import { emitToUser } from '../utils/socket.js';

// @desc    Get logged-in company profile
// @route   GET /api/companies/me
// @access  Private (company)
export const getMyCompanyProfile = async (req, res, next) => {
  try {
    const profile = await CompanyProfile.findOne({ user: req.user._id });
    if (!profile) {
      res.status(404);
      throw new Error('Company profile not found');
    }

    res.json({
      success: true,
      message: 'Company profile retrieved successfully',
      data: profile
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create or update logged-in company profile
// @route   PUT /api/companies/me
// @access  Private (company)
export const upsertMyCompanyProfile = async (req, res, next) => {
  try {
    const { companyName, registrationNumber, licenseNumber, address, city, contactPhone, serviceAreas } = req.body;

    let profile = await CompanyProfile.findOne({ user: req.user._id });

    if (profile) {
      if (companyName !== undefined) profile.companyName = companyName;
      if (registrationNumber !== undefined) profile.registrationNumber = registrationNumber;
      if (licenseNumber !== undefined) profile.licenseNumber = licenseNumber;
      if (address !== undefined) profile.address = address;
      if (city !== undefined) profile.city = city;
      if (contactPhone !== undefined) profile.contactPhone = contactPhone;
      if (serviceAreas !== undefined) {
        profile.serviceAreas = Array.isArray(serviceAreas)
          ? serviceAreas
          : String(serviceAreas)
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean);
      }

      // If a rejected company updates its credentials, return to pending queue for re-review
      if (profile.approvalStatus === 'rejected') {
        profile.approvalStatus = 'pending';
        profile.rejectionReason = '';
      }

      await profile.save();
    } else {
      profile = await CompanyProfile.create({
        user: req.user._id,
        companyName,
        registrationNumber,
        licenseNumber,
        address,
        city,
        contactPhone,
        serviceAreas: Array.isArray(serviceAreas)
          ? serviceAreas
          : String(serviceAreas || '')
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
        approvalStatus: 'pending'
      });
    }

    res.json({
      success: true,
      message: 'Company profile saved successfully',
      data: profile
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload company compliance/license document
// @route   POST /api/companies/me/documents
// @access  Private (company)
export const uploadCompanyDocument = async (req, res, next) => {
  try {
    if (!req.file) {
      res.status(400);
      throw new Error('Please upload a document file (PDF, JPG, PNG, WEBP)');
    }

    const profile = await CompanyProfile.findOne({ user: req.user._id });
    if (!profile) {
      res.status(404);
      throw new Error('Company profile not found');
    }

    const docType = req.body.docType || 'rvsf_license';
    profile.documents.push({
      docType,
      fileName: req.file.originalname,
      fileUrl: `/uploads/${req.file.filename}`
    });

    await profile.save();

    res.status(201).json({
      success: true,
      message: 'Company document uploaded successfully',
      data: profile
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all companies with search/status filter & pagination
// @route   GET /api/companies
// @access  Private (admin)
export const getAllCompanies = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { search, approvalStatus } = req.query;

    const filter = {};
    if (approvalStatus) {
      filter.approvalStatus = approvalStatus;
    }
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { companyName: regex },
        { registrationNumber: regex },
        { licenseNumber: regex },
        { city: regex }
      ];
    }

    const [items, total] = await Promise.all([
      CompanyProfile.find(filter)
        .populate('user', 'name email phone isActive')
        .populate('reviewedBy', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      CompanyProfile.countDocuments(filter)
    ]);

    res.json({
      success: true,
      message: 'Companies retrieved successfully',
      data: formatPaginatedResponse(items, total, page, limit)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Approve or reject a scrapping company
// @route   PATCH /api/companies/:id/approval
// @access  Private (admin)
export const reviewCompanyApproval = async (req, res, next) => {
  try {
    const { approvalStatus, rejectionReason = '' } = req.body;

    if (!['approved', 'rejected'].includes(approvalStatus)) {
      res.status(400);
      throw new Error('Approval status must be either approved or rejected');
    }

    if (approvalStatus === 'rejected' && !rejectionReason.trim()) {
      res.status(400);
      throw new Error('Please provide a rejection reason');
    }

    const profile = await CompanyProfile.findById(req.params.id);
    if (!profile) {
      res.status(404);
      throw new Error('Company profile not found');
    }

    profile.approvalStatus = approvalStatus;
    profile.rejectionReason = approvalStatus === 'rejected' ? rejectionReason.trim() : '';
    profile.reviewedBy = req.user._id;
    profile.reviewedAt = new Date();
    await profile.save();

    await createAndEmitNotification({
      recipient: profile.user,
      title: approvalStatus === 'approved' ? 'Company Approved!' : 'Company Application Rejected',
      message:
        approvalStatus === 'approved'
          ? `${profile.companyName} is now verified. You can access the marketplace and submit offers.`
          : `${profile.companyName} application was rejected: ${profile.rejectionReason}`,
      type: 'company_approval',
      relatedId: profile._id,
      relatedModel: 'CompanyProfile'
    });

    emitToUser(profile.user, 'company:approvalUpdated', profile);

    const populated = await CompanyProfile.findById(profile._id)
      .populate('user', 'name email phone isActive')
      .populate('reviewedBy', 'name email');

    res.json({
      success: true,
      message: `Company ${approvalStatus} successfully`,
      data: populated
    });
  } catch (error) {
    next(error);
  }
};
