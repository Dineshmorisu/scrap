import Offer from '../models/Offer.js';
import ScrapRequest from '../models/ScrapRequest.js';
import ScrapJob from '../models/ScrapJob.js';
import Vehicle from '../models/Vehicle.js';
import CompanyProfile from '../models/CompanyProfile.js';
import { getPagination, formatPaginatedResponse } from '../utils/pagination.js';
import { createAndEmitNotification } from '../utils/notificationHelper.js';
import { emitToUser } from '../utils/socket.js';

// @desc    Get offers submitted by the logged-in company
// @route   GET /api/offers/my
// @access  Private (company)
export const getMyCompanyOffers = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { status } = req.query;

    const filter = { company: req.user._id };
    if (status) filter.status = status;

    const [items, total] = await Promise.all([
      Offer.find(filter)
        .populate({
          path: 'scrapRequest',
          populate: [
            { path: 'vehicle', select: 'registrationNumber make model year vehicleType fuelType weightKg condition' },
            { path: 'owner', select: 'name email phone' }
          ]
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Offer.countDocuments(filter)
    ]);

    res.json({
      success: true,
      message: 'Company offers retrieved successfully',
      data: formatPaginatedResponse(items, total, page, limit)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all offers for a specific scrap request
// @route   GET /api/offers/request/:requestId
// @access  Private (request owner, admin)
export const getOffersForRequest = async (req, res, next) => {
  try {
    const scrapRequest = await ScrapRequest.findById(req.params.requestId);
    if (!scrapRequest) {
      res.status(404);
      throw new Error('Scrap request not found');
    }

    if (!scrapRequest.owner.equals(req.user._id) && req.user.role !== 'admin') {
      res.status(403);
      throw new Error('Not authorized to view offers for this request');
    }

    const offers = await Offer.find({ scrapRequest: scrapRequest._id })
      .populate('company', 'name email phone')
      .populate('companyProfile', 'companyName city licenseNumber registrationNumber contactPhone')
      .sort({ offeredAmount: -1, createdAt: -1 });

    res.json({
      success: true,
      message: 'Offers retrieved successfully',
      data: offers
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Submit or update an offer on an open scrap request
// @route   POST /api/offers
// @access  Private (company - approved only)
export const createOrUpdateOffer = async (req, res, next) => {
  try {
    const { scrapRequestId, offeredAmount, pickupWindow, validUntil, remarks = '' } = req.body;

    const companyProfile = await CompanyProfile.findOne({ user: req.user._id });
    if (!companyProfile || companyProfile.approvalStatus !== 'approved') {
      res.status(403);
      throw new Error('Only approved scrapping companies can submit offers');
    }

    const scrapRequest = await ScrapRequest.findById(scrapRequestId).populate('vehicle');
    if (!scrapRequest) {
      res.status(404);
      throw new Error('Scrap request not found');
    }

    if (scrapRequest.status !== 'open') {
      res.status(400);
      throw new Error('This scrap request is no longer accepting offers');
    }

    const numericAmount = Number(offeredAmount);
    if (!numericAmount || numericAmount <= 0) {
      res.status(400);
      throw new Error('Offered amount must be a positive number');
    }

    const minAllowed = scrapRequest.valuationBreakdown?.minAllowedOffer;
    const maxAllowed = scrapRequest.valuationBreakdown?.maxAllowedOffer;
    if (minAllowed && maxAllowed && (numericAmount < minAllowed || numericAmount > maxAllowed)) {
      res.status(400);
      throw new Error(
        `Offer must be within shared valuation bounds (₹${minAllowed.toLocaleString()} – ₹${maxAllowed.toLocaleString()})`
      );
    }

    const formulaBaseAmount = scrapRequest.estimatedValue;
    const bonusOrAdjustment = numericAmount - formulaBaseAmount;

    let offer = await Offer.findOne({
      scrapRequest: scrapRequest._id,
      company: req.user._id
    });

    let isUpdate = false;
    if (offer) {
      if (['accepted', 'rejected'].includes(offer.status)) {
        res.status(400);
        throw new Error(`Cannot modify an offer that has already been ${offer.status}`);
      }
      isUpdate = true;
      offer.formulaBaseAmount = formulaBaseAmount;
      offer.bonusOrAdjustment = bonusOrAdjustment;
      offer.offeredAmount = numericAmount;
      offer.pickupWindow = pickupWindow;
      offer.validUntil = validUntil;
      offer.remarks = remarks;
      offer.status = 'pending';
      await offer.save();
    } else {
      offer = await Offer.create({
        scrapRequest: scrapRequest._id,
        company: req.user._id,
        companyProfile: companyProfile._id,
        formulaBaseAmount,
        bonusOrAdjustment,
        offeredAmount: numericAmount,
        pickupWindow,
        validUntil,
        remarks,
        status: 'pending'
      });
    }

    const populated = await Offer.findById(offer._id).populate(
      'companyProfile',
      'companyName city licenseNumber'
    );

    await createAndEmitNotification({
      recipient: scrapRequest.owner,
      title: isUpdate ? 'Offer Updated' : 'New Scrap Offer Received',
      message: `${companyProfile.companyName} offered ₹${numericAmount.toLocaleString()} for your ${scrapRequest.vehicle.make} ${scrapRequest.vehicle.model}.`,
      type: 'offer',
      relatedId: scrapRequest._id,
      relatedModel: 'ScrapRequest'
    });

    emitToUser(scrapRequest.owner, 'offer:received', {
      scrapRequestId: scrapRequest._id,
      offer: populated
    });

    res.status(isUpdate ? 200 : 201).json({
      success: true,
      message: isUpdate ? 'Offer updated successfully' : 'Offer submitted successfully',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Client accepts an offer (rejects others, initializes ScrapJob)
// @route   PATCH /api/offers/:id/accept
// @access  Private (user - scrap request owner)
export const acceptOffer = async (req, res, next) => {
  try {
    const offer = await Offer.findById(req.params.id).populate('companyProfile');
    if (!offer) {
      res.status(404);
      throw new Error('Offer not found');
    }

    const scrapRequest = await ScrapRequest.findById(offer.scrapRequest).populate('vehicle');
    if (!scrapRequest) {
      res.status(404);
      throw new Error('Associated scrap request not found');
    }

    if (!scrapRequest.owner.equals(req.user._id)) {
      res.status(403);
      throw new Error('Only the vehicle owner can accept an offer');
    }

    if (scrapRequest.status !== 'open' || offer.status !== 'pending') {
      res.status(400);
      throw new Error('Only pending offers on open requests can be accepted');
    }

    offer.status = 'accepted';
    await offer.save();

    // Reject competing pending offers
    const competingOffers = await Offer.find({
      scrapRequest: scrapRequest._id,
      _id: { $ne: offer._id },
      status: 'pending'
    });

    await Offer.updateMany(
      { scrapRequest: scrapRequest._id, _id: { $ne: offer._id }, status: 'pending' },
      { status: 'rejected' }
    );

    scrapRequest.status = 'offer_accepted';
    scrapRequest.acceptedOffer = offer._id;
    scrapRequest.assignedCompany = offer.company;
    scrapRequest.assignedCompanyProfile = offer.companyProfile._id;
    await scrapRequest.save();

    await Vehicle.findByIdAndUpdate(scrapRequest.vehicle._id, { status: 'in_scrapping' });

    // Create the Scrapping Job starting at Stage 1
    const scrapJob = await ScrapJob.create({
      scrapRequest: scrapRequest._id,
      offer: offer._id,
      vehicle: scrapRequest.vehicle._id,
      owner: scrapRequest.owner,
      company: offer.company,
      companyProfile: offer.companyProfile._id,
      currentStage: 'document_verification',
      scheduledPickupDate: scrapRequest.preferredPickupDate,
      stageHistory: [
        {
          stage: 'document_verification',
          notes: `Offer of ₹${offer.offeredAmount.toLocaleString()} accepted. Job initiated at Document Verification stage.`,
          updatedBy: req.user._id
        }
      ]
    });

    await createAndEmitNotification({
      recipient: offer.company,
      title: 'Offer Accepted!',
      message: `Your offer of ₹${offer.offeredAmount.toLocaleString()} for ${scrapRequest.vehicle.registrationNumber} was accepted!`,
      type: 'offer',
      relatedId: scrapJob._id,
      relatedModel: 'ScrapJob'
    });

    emitToUser(offer.company, 'offer:accepted', { scrapJobId: scrapJob._id, offerId: offer._id });

    await Promise.all(
      competingOffers.map((other) =>
        createAndEmitNotification({
          recipient: other.company,
          title: 'Offer Not Selected',
          message: `The owner selected another offer for ${scrapRequest.vehicle.registrationNumber}.`,
          type: 'offer',
          relatedId: scrapRequest._id,
          relatedModel: 'ScrapRequest'
        })
      )
    );

    res.json({
      success: true,
      message: 'Offer accepted and scrapping job created',
      data: {
        offer,
        scrapJob
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Company withdraws a pending offer
// @route   PATCH /api/offers/:id/withdraw
// @access  Private (company - offer owner)
export const withdrawOffer = async (req, res, next) => {
  try {
    const offer = await Offer.findById(req.params.id);
    if (!offer) {
      res.status(404);
      throw new Error('Offer not found');
    }

    if (!offer.company.equals(req.user._id)) {
      res.status(403);
      throw new Error('Not authorized to withdraw this offer');
    }

    if (offer.status !== 'pending') {
      res.status(400);
      throw new Error('Only pending offers can be withdrawn');
    }

    offer.status = 'withdrawn';
    await offer.save();

    res.json({
      success: true,
      message: 'Offer withdrawn successfully',
      data: offer
    });
  } catch (error) {
    next(error);
  }
};
