import User from '../models/User.js';
import CompanyProfile from '../models/CompanyProfile.js';
import Vehicle from '../models/Vehicle.js';
import ScrapRequest from '../models/ScrapRequest.js';
import ScrapJob from '../models/ScrapJob.js';
import Certificate from '../models/Certificate.js';
import Claim from '../models/Claim.js';
import { getPagination, formatPaginatedResponse } from '../utils/pagination.js';

// @desc    Get platform-wide analytics and KPIs for Admin Dashboard
// @route   GET /api/admin/stats
// @access  Private (admin)
export const getAdminDashboardStats = async (req, res, next) => {
  try {
    const [
      totalClients,
      totalCompanies,
      pendingCompanies,
      approvedCompanies,
      totalVehicles,
      openRequests,
      activeJobs,
      completedJobs,
      totalCertificates,
      pendingClaims,
      paidClaimsAgg
    ] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      User.countDocuments({ role: 'company' }),
      CompanyProfile.countDocuments({ approvalStatus: 'pending' }),
      CompanyProfile.countDocuments({ approvalStatus: 'approved' }),
      Vehicle.countDocuments(),
      ScrapRequest.countDocuments({ status: 'open' }),
      ScrapJob.countDocuments({ currentStage: { $ne: 'certificate_generated' } }),
      ScrapJob.countDocuments({ currentStage: 'certificate_generated' }),
      Certificate.countDocuments(),
      Claim.countDocuments({ status: { $in: ['submitted', 'under_review', 'approved'] } }),
      Claim.aggregate([
        { $match: { status: 'paid' } },
        { $group: { _id: null, totalPaidAmount: { $sum: '$totalClaimAmount' }, count: { $sum: 1 } } }
      ])
    ]);

    res.json({
      success: true,
      message: 'Admin dashboard statistics retrieved',
      data: {
        users: {
          totalClients,
          totalCompanies
        },
        companies: {
          pending: pendingCompanies,
          approved: approvedCompanies
        },
        vehicles: totalVehicles,
        marketplace: {
          openRequests,
          activeJobs,
          completedJobs,
          totalCertificates
        },
        claims: {
          pendingAction: pendingClaims,
          paidCount: paidClaimsAgg[0]?.count || 0,
          totalPaidAmount: paidClaimsAgg[0]?.totalPaidAmount || 0
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all registered users with search/role filters
// @route   GET /api/admin/users
// @access  Private (admin)
export const getAllUsers = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { role, isActive, search } = req.query;

    const filter = {};
    if (role) filter.role = role;
    if (isActive !== undefined && isActive !== '') filter.isActive = isActive === 'true';
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }

    const [items, total] = await Promise.all([
      User.find(filter)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      User.countDocuments(filter)
    ]);

    res.json({
      success: true,
      message: 'Users retrieved successfully',
      data: formatPaginatedResponse(items, total, page, limit)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Activate or suspend a user account
// @route   PATCH /api/admin/users/:id/status
// @access  Private (admin)
export const toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    if (user._id.equals(req.user._id)) {
      res.status(400);
      throw new Error('Administrators cannot suspend their own account');
    }

    if (user.role === 'admin') {
      res.status(400);
      throw new Error('Cannot deactivate another administrator account');
    }

    user.isActive = req.body.isActive !== undefined ? Boolean(req.body.isActive) : !user.isActive;
    await user.save();

    res.json({
      success: true,
      message: `User account ${user.isActive ? 'activated' : 'suspended'} successfully`,
      data: user
    });
  } catch (error) {
    next(error);
  }
};
