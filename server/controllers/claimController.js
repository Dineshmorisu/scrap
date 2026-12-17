import crypto from 'crypto';
import Claim from '../models/Claim.js';
import Certificate from '../models/Certificate.js';
import { getPagination, formatPaginatedResponse } from '../utils/pagination.js';
import { getActiveValuationRule } from '../utils/valuationHelper.js';
import { createAndEmitNotification, notifyAdmins } from '../utils/notificationHelper.js';
import { emitToUser } from '../utils/socket.js';

/**
 * Shared eligibility & payout calculation helper for a certificate.
 */
const computeEligibility = async (certificate) => {
  const existingClaims = await Claim.find({
    certificate: certificate._id,
    status: { $ne: 'rejected' }
  });

  const claimedTypes = new Set(existingClaims.map((c) => c.claimType));
  const hasCombined = claimedTypes.has('combined');
  const hasScrapPayout = hasCombined || claimedTypes.has('scrap_payout');
  const hasRoadTaxRebate = hasCombined || claimedTypes.has('road_tax_rebate');

  const rule = await getActiveValuationRule(certificate.vehicleSnapshot?.vehicleType || 'other');
  const roadTaxRebatePercent = rule.roadTaxRebatePercent ?? 15;
  const scrapPayoutAmount = Math.round(certificate.scrapValueAgreed || 0);
  const roadTaxRebateAmount = Math.round((scrapPayoutAmount * roadTaxRebatePercent) / 100);

  const isRevoked = certificate.status === 'revoked';

  const canClaimScrapPayout = !isRevoked && !hasScrapPayout;
  const canClaimRoadTaxRebate = !isRevoked && !hasRoadTaxRebate;
  const canClaimCombined = !isRevoked && !hasScrapPayout && !hasRoadTaxRebate;

  const reasons = [];
  if (isRevoked) reasons.push('Certificate has been revoked');
  if (hasScrapPayout) reasons.push('Scrap-value payout has already been claimed');
  if (hasRoadTaxRebate) reasons.push('Road-tax rebate has already been claimed');

  return {
    eligible: canClaimScrapPayout || canClaimRoadTaxRebate,
    canClaimScrapPayout,
    canClaimRoadTaxRebate,
    canClaimCombined,
    scrapPayoutAmount,
    roadTaxRebateAmount,
    combinedAmount: scrapPayoutAmount + roadTaxRebateAmount,
    roadTaxRebatePercent,
    reasons,
    existingClaims
  };
};

// @desc    Check claim eligibility for a Certificate of Deposit
// @route   GET /api/claims/eligibility/:certificateId
// @access  Private (user owner, admin)
export const checkClaimEligibility = async (req, res, next) => {
  try {
    const certificate = await Certificate.findById(req.params.certificateId);
    if (!certificate) {
      res.status(404);
      throw new Error('Certificate of Deposit not found');
    }

    if (!certificate.owner.equals(req.user._id) && req.user.role !== 'admin') {
      res.status(403);
      throw new Error('Not authorized to check eligibility for this certificate');
    }

    const eligibility = await computeEligibility(certificate);

    res.json({
      success: true,
      message: 'Claim eligibility evaluated successfully',
      data: {
        certificate,
        ...eligibility
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get claims (own for user, all for admin)
// @route   GET /api/claims
// @access  Private (user, admin)
export const getClaims = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { status, claimType, search } = req.query;

    const filter = {};
    if (req.user.role !== 'admin') filter.owner = req.user._id;
    if (status) filter.status = status;
    if (claimType) filter.claimType = claimType;
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ claimNumber: regex }, { transactionId: regex }];
    }

    const [items, total] = await Promise.all([
      Claim.find(filter)
        .populate('owner', 'name email phone')
        .populate('certificate', 'certificateNumber scrapValueAgreed vehicleSnapshot issuedAt')
        .populate('vehicle', 'registrationNumber make model year')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Claim.countDocuments(filter)
    ]);

    res.json({
      success: true,
      message: 'Claims retrieved successfully',
      data: formatPaginatedResponse(items, total, page, limit)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Submit a scrap-value payout or road-tax rebate claim
// @route   POST /api/claims
// @access  Private (user)
export const createClaim = async (req, res, next) => {
  try {
    const { certificateId, claimType, bankDetails, remarks = '' } = req.body;

    if (!['scrap_payout', 'road_tax_rebate', 'combined'].includes(claimType)) {
      res.status(400);
      throw new Error('Invalid claim type');
    }

    const certificate = await Certificate.findById(certificateId);
    if (!certificate) {
      res.status(404);
      throw new Error('Certificate of Deposit not found');
    }

    if (!certificate.owner.equals(req.user._id)) {
      res.status(403);
      throw new Error('You can only submit claims for your own certificates');
    }

    const eligibility = await computeEligibility(certificate);
    if (
      (claimType === 'scrap_payout' && !eligibility.canClaimScrapPayout) ||
      (claimType === 'road_tax_rebate' && !eligibility.canClaimRoadTaxRebate) ||
      (claimType === 'combined' && !eligibility.canClaimCombined)
    ) {
      res.status(400);
      throw new Error(`Not eligible for ${claimType.replace('_', ' ')}: ${eligibility.reasons.join('; ')}`);
    }

    const scrapPayoutAmount =
      claimType === 'scrap_payout' || claimType === 'combined' ? eligibility.scrapPayoutAmount : 0;
    const roadTaxRebateAmount =
      claimType === 'road_tax_rebate' || claimType === 'combined' ? eligibility.roadTaxRebateAmount : 0;
    const totalClaimAmount = scrapPayoutAmount + roadTaxRebateAmount;

    const year = new Date().getFullYear();
    const claimNumber = `CLM-${year}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const claim = await Claim.create({
      claimNumber,
      owner: req.user._id,
      certificate: certificate._id,
      scrapJob: certificate.scrapJob,
      vehicle: certificate.vehicle,
      claimType,
      scrapPayoutAmount,
      roadTaxRebateAmount,
      totalClaimAmount,
      bankDetails,
      remarks,
      status: 'submitted'
    });

    // Mark certificate claimed if both benefits or combined claim have now been filed
    const postEligibility = await computeEligibility(certificate);
    if (!postEligibility.eligible) {
      certificate.status = 'claimed';
      await certificate.save();
    }

    await notifyAdmins({
      title: 'New Claim Submitted',
      message: `${req.user.name} submitted claim ${claim.claimNumber} for ₹${totalClaimAmount.toLocaleString()}.`,
      type: 'claim',
      relatedId: claim._id,
      relatedModel: 'Claim'
    });

    const populated = await Claim.findById(claim._id)
      .populate('certificate', 'certificateNumber vehicleSnapshot')
      .populate('vehicle', 'registrationNumber make model');

    res.status(201).json({
      success: true,
      message: 'Claim submitted successfully',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin reviews a claim (under_review / approved / rejected)
// @route   PATCH /api/claims/:id/review
// @access  Private (admin)
export const reviewClaim = async (req, res, next) => {
  try {
    const { status, adminNotes = '' } = req.body;
    if (!['under_review', 'approved', 'rejected'].includes(status)) {
      res.status(400);
      throw new Error('Status must be under_review, approved, or rejected');
    }

    const claim = await Claim.findById(req.params.id);
    if (!claim) {
      res.status(404);
      throw new Error('Claim not found');
    }

    if (claim.status === 'paid') {
      res.status(400);
      throw new Error('Cannot change status of an already paid claim');
    }

    if (status === 'rejected' && !adminNotes.trim()) {
      res.status(400);
      throw new Error('Please provide admin notes explaining the rejection');
    }

    claim.status = status;
    claim.adminNotes = adminNotes;
    claim.reviewedBy = req.user._id;
    claim.reviewedAt = new Date();
    await claim.save();

    await createAndEmitNotification({
      recipient: claim.owner,
      title: `Claim ${status.replace('_', ' ').toUpperCase()}`,
      message: `Your claim ${claim.claimNumber} is now ${status.replace('_', ' ')}.${adminNotes ? ` Note: ${adminNotes}` : ''}`,
      type: 'claim',
      relatedId: claim._id,
      relatedModel: 'Claim'
    });

    const populated = await Claim.findById(claim._id)
      .populate('owner', 'name email phone')
      .populate('certificate', 'certificateNumber vehicleSnapshot');

    res.json({
      success: true,
      message: `Claim marked as ${status}`,
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mock payout processor: marks approved claim as paid and generates transaction ID
// @route   PATCH /api/claims/:id/pay
// @access  Private (admin)
export const processMockClaimPayout = async (req, res, next) => {
  try {
    const claim = await Claim.findById(req.params.id);
    if (!claim) {
      res.status(404);
      throw new Error('Claim not found');
    }

    if (claim.status === 'paid') {
      res.status(400);
      throw new Error('This claim has already been paid');
    }

    if (claim.status !== 'approved') {
      res.status(400);
      throw new Error('Only approved claims can be processed for payout');
    }

    const transactionId = `TXN-SCRAPX-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    claim.status = 'paid';
    claim.transactionId = transactionId;
    claim.paidAt = new Date();
    claim.reviewedBy = req.user._id;
    await claim.save();

    await createAndEmitNotification({
      recipient: claim.owner,
      title: 'Claim Payout Processed!',
      message: `₹${claim.totalClaimAmount.toLocaleString()} credited for claim ${claim.claimNumber}. Ref: ${transactionId}`,
      type: 'claim',
      relatedId: claim._id,
      relatedModel: 'Claim'
    });

    emitToUser(claim.owner, 'claim:paid', claim);

    const populated = await Claim.findById(claim._id)
      .populate('owner', 'name email phone')
      .populate('certificate', 'certificateNumber vehicleSnapshot');

    res.json({
      success: true,
      message: `Mock payout completed (${transactionId})`,
      data: populated
    });
  } catch (error) {
    next(error);
  }
};
