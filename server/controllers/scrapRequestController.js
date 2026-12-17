import ScrapRequest from '../models/ScrapRequest.js';
import Vehicle from '../models/Vehicle.js';
import Offer from '../models/Offer.js';
import CompanyProfile from '../models/CompanyProfile.js';
import { getPagination, formatPaginatedResponse } from '../utils/pagination.js';
import { getActiveValuationRule, calculateVehicleValuation } from '../utils/valuationHelper.js';
import { createAndEmitNotification } from '../utils/notificationHelper.js';

// @desc    Get scrap requests (own for user, open marketplace for approved company, all for admin)
// @route   GET /api/scrap-requests
// @access  Private
export const getScrapRequests = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { search, status, city, vehicleType } = req.query;

    const filter = {};

    if (req.user.role === 'user') {
      filter.owner = req.user._id;
      if (status) filter.status = status;
    } else if (req.user.role === 'company') {
      const companyProfile = await CompanyProfile.findOne({ user: req.user._id });
      if (!companyProfile || companyProfile.approvalStatus !== 'approved') {
        res.status(403);
        throw new Error('Your company account must be approved by an administrator to access the marketplace');
      }
      filter.status = status === 'assigned' ? { $in: ['offer_accepted', 'in_progress', 'completed'] } : 'open';
      if (status === 'assigned') {
        filter.assignedCompany = req.user._id;
      }
    } else if (req.user.role === 'admin') {
      if (status) filter.status = status;
    }

    if (city) {
      filter.city = new RegExp(city.trim(), 'i');
    }

    if (search || vehicleType) {
      const vehicleMatch = {};
      if (vehicleType) vehicleMatch.vehicleType = vehicleType;
      if (search) {
        const regex = new RegExp(search.trim(), 'i');
        vehicleMatch.$or = [
          { registrationNumber: regex },
          { make: regex },
          { model: regex }
        ];
      }
      const matchingVehicles = await Vehicle.find(vehicleMatch).select('_id');
      const vehicleIds = matchingVehicles.map((v) => v._id);

      if (search && !vehicleType) {
        const regex = new RegExp(search.trim(), 'i');
        filter.$or = [{ city: regex }, { pickupAddress: regex }, { vehicle: { $in: vehicleIds } }];
      } else {
        filter.vehicle = { $in: vehicleIds };
      }
    }

    const [items, total] = await Promise.all([
      ScrapRequest.find(filter)
        .populate('vehicle')
        .populate('owner', 'name email phone')
        .populate('assignedCompanyProfile', 'companyName city licenseNumber')
        .populate('acceptedOffer')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      ScrapRequest.countDocuments(filter)
    ]);

    // Attach offer counts (and company's own offer when role === 'company')
    const requestIds = items.map((item) => item._id);
    const offers = await Offer.find({ scrapRequest: { $in: requestIds } });

    const enrichedItems = items.map((reqDoc) => {
      const obj = reqDoc.toObject();
      const reqOffers = offers.filter((o) => o.scrapRequest.equals(reqDoc._id));
      obj.offerCount = reqOffers.filter((o) => o.status !== 'withdrawn').length;
      if (req.user.role === 'company') {
        obj.myOffer = reqOffers.find((o) => o.company.equals(req.user._id)) || null;
      }
      return obj;
    });

    res.json({
      success: true,
      message: 'Scrap requests retrieved successfully',
      data: formatPaginatedResponse(enrichedItems, total, page, limit)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single scrap request details
// @route   GET /api/scrap-requests/:id
// @access  Private
export const getScrapRequestById = async (req, res, next) => {
  try {
    const scrapRequest = await ScrapRequest.findById(req.params.id)
      .populate('vehicle')
      .populate('owner', 'name email phone')
      .populate('assignedCompanyProfile', 'companyName city licenseNumber contactPhone')
      .populate('acceptedOffer');

    if (!scrapRequest) {
      res.status(404);
      throw new Error('Scrap request not found');
    }

    const isOwner = scrapRequest.owner._id.equals(req.user._id);
    const isAdmin = req.user.role === 'admin';
    let isAuthorizedCompany = false;

    if (req.user.role === 'company') {
      const companyProfile = await CompanyProfile.findOne({ user: req.user._id, approvalStatus: 'approved' });
      if (
        companyProfile &&
        (scrapRequest.status === 'open' || scrapRequest.assignedCompany?.equals(req.user._id))
      ) {
        isAuthorizedCompany = true;
      }
    }

    if (!isOwner && !isAdmin && !isAuthorizedCompany) {
      res.status(403);
      throw new Error('Not authorized to view this scrap request');
    }

    res.json({
      success: true,
      message: 'Scrap request retrieved successfully',
      data: scrapRequest
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new scrap request for an active vehicle
// @route   POST /api/scrap-requests
// @access  Private (user)
export const createScrapRequest = async (req, res, next) => {
  try {
    const { vehicleId, pickupAddress, city, pincode, preferredPickupDate, notes = '' } = req.body;

    if (!vehicleId) {
      res.status(400);
      throw new Error('Please select a vehicle');
    }

    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle) {
      res.status(404);
      throw new Error('Vehicle not found');
    }

    if (!vehicle.owner.equals(req.user._id)) {
      res.status(403);
      throw new Error('You can only create scrap requests for your own vehicles');
    }

    if (vehicle.status !== 'active') {
      res.status(400);
      throw new Error(`Vehicle is currently ${vehicle.status} and cannot be listed again`);
    }

    const activeRule = await getActiveValuationRule(vehicle.vehicleType);
    const valuationBreakdown = calculateVehicleValuation(vehicle, activeRule);

    const scrapRequest = await ScrapRequest.create({
      owner: req.user._id,
      vehicle: vehicle._id,
      pickupAddress,
      city,
      pincode,
      preferredPickupDate,
      notes,
      estimatedValue: valuationBreakdown.formulaValuation,
      valuationBreakdown,
      status: 'open'
    });

    vehicle.status = 'listed';
    await vehicle.save();

    const populated = await ScrapRequest.findById(scrapRequest._id).populate('vehicle');

    res.status(201).json({
      success: true,
      message: 'Scrap request created and published to marketplace',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel an open scrap request
// @route   PATCH /api/scrap-requests/:id/cancel
// @access  Private (user owner, admin)
export const cancelScrapRequest = async (req, res, next) => {
  try {
    const scrapRequest = await ScrapRequest.findById(req.params.id);
    if (!scrapRequest) {
      res.status(404);
      throw new Error('Scrap request not found');
    }

    if (!scrapRequest.owner.equals(req.user._id) && req.user.role !== 'admin') {
      res.status(403);
      throw new Error('Not authorized to cancel this scrap request');
    }

    if (scrapRequest.status !== 'open') {
      res.status(400);
      throw new Error('Only open scrap requests can be cancelled');
    }

    scrapRequest.status = 'cancelled';
    await scrapRequest.save();

    await Vehicle.findByIdAndUpdate(scrapRequest.vehicle, { status: 'active' });

    const pendingOffers = await Offer.find({ scrapRequest: scrapRequest._id, status: 'pending' });
    await Offer.updateMany({ scrapRequest: scrapRequest._id, status: 'pending' }, { status: 'rejected' });

    await Promise.all(
      pendingOffers.map((offer) =>
        createAndEmitNotification({
          recipient: offer.company,
          title: 'Scrap Request Cancelled',
          message: 'A vehicle owner cancelled an open scrap request you offered on.',
          type: 'offer',
          relatedId: scrapRequest._id,
          relatedModel: 'ScrapRequest'
        })
      )
    );

    res.json({
      success: true,
      message: 'Scrap request cancelled successfully',
      data: scrapRequest
    });
  } catch (error) {
    next(error);
  }
};
