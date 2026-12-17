import crypto from 'crypto';
import ScrapJob, { SCRAP_JOB_STAGES } from '../models/ScrapJob.js';
import ScrapRequest from '../models/ScrapRequest.js';
import Vehicle from '../models/Vehicle.js';
import Certificate from '../models/Certificate.js';
import { getPagination, formatPaginatedResponse } from '../utils/pagination.js';
import { createAndEmitNotification } from '../utils/notificationHelper.js';
import { emitToUser } from '../utils/socket.js';

const STAGE_LABELS = {
  document_verification: 'Document Verification',
  pickup_scheduled: 'Pickup Scheduled',
  vehicle_inspection: 'Vehicle Inspection',
  depollution: 'Depollution',
  dismantling: 'Dismantling',
  certificate_generated: 'Certificate Generated'
};

// @desc    Get scrapping jobs (filtered by role)
// @route   GET /api/jobs
// @access  Private
export const getScrapJobs = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { stage, search } = req.query;

    const filter = {};
    if (req.user.role === 'user') filter.owner = req.user._id;
    if (req.user.role === 'company') filter.company = req.user._id;
    if (stage) filter.currentStage = stage;

    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      const matchingVehicles = await Vehicle.find({
        $or: [{ registrationNumber: regex }, { make: regex }, { model: regex }]
      }).select('_id');
      filter.vehicle = { $in: matchingVehicles.map((v) => v._id) };
    }

    const [items, total] = await Promise.all([
      ScrapJob.find(filter)
        .populate('vehicle')
        .populate('owner', 'name email phone')
        .populate('companyProfile', 'companyName city licenseNumber contactPhone')
        .populate('offer', 'offeredAmount pickupWindow')
        .populate('scrapRequest', 'pickupAddress city pincode preferredPickupDate')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit),
      ScrapJob.countDocuments(filter)
    ]);

    const jobIds = items.map((j) => j._id);
    const certificates = await Certificate.find({ scrapJob: { $in: jobIds } }).select(
      '_id certificateNumber scrapJob status'
    );

    const enriched = items.map((jobDoc) => {
      const obj = jobDoc.toObject();
      obj.certificate = certificates.find((c) => c.scrapJob.equals(jobDoc._id)) || null;
      return obj;
    });

    res.json({
      success: true,
      message: 'Scrapping jobs retrieved successfully',
      data: formatPaginatedResponse(enriched, total, page, limit)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single scrapping job details
// @route   GET /api/jobs/:id
// @access  Private
export const getScrapJobById = async (req, res, next) => {
  try {
    const job = await ScrapJob.findById(req.params.id)
      .populate('vehicle')
      .populate('owner', 'name email phone address')
      .populate('companyProfile', 'companyName city licenseNumber registrationNumber contactPhone address')
      .populate('offer', 'offeredAmount pickupWindow remarks')
      .populate('scrapRequest', 'pickupAddress city pincode preferredPickupDate valuationBreakdown');

    if (!job) {
      res.status(404);
      throw new Error('Scrapping job not found');
    }

    const isOwner = job.owner._id.equals(req.user._id);
    const isCompany = job.company.equals(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isCompany && !isAdmin) {
      res.status(403);
      throw new Error('Not authorized to view this scrapping job');
    }

    const certificate = await Certificate.findOne({ scrapJob: job._id });

    res.json({
      success: true,
      message: 'Scrapping job retrieved successfully',
      data: {
        ...job.toObject(),
        certificate
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Advance scrapping job to the next sequential stage (auto-generates CoD on final stage)
// @route   PATCH /api/jobs/:id/stage
// @access  Private (company - assigned only)
export const advanceJobStage = async (req, res, next) => {
  try {
    const { nextStage, notes = '', scheduledPickupDate, inspectionDetails = {} } = req.body;

    const job = await ScrapJob.findById(req.params.id)
      .populate('vehicle')
      .populate('companyProfile')
      .populate('offer');

    if (!job) {
      res.status(404);
      throw new Error('Scrapping job not found');
    }

    if (!job.company.equals(req.user._id)) {
      res.status(403);
      throw new Error('Only the assigned scrapping company can update this job');
    }

    const currentIndex = SCRAP_JOB_STAGES.indexOf(job.currentStage);
    const targetIndex = SCRAP_JOB_STAGES.indexOf(nextStage);

    if (targetIndex === -1) {
      res.status(400);
      throw new Error('Invalid scrapping stage');
    }

    if (targetIndex !== currentIndex + 1) {
      const expectedNext = SCRAP_JOB_STAGES[currentIndex + 1];
      res.status(400);
      throw new Error(
        expectedNext
          ? `Stages must progress sequentially. Next stage is "${STAGE_LABELS[expectedNext]}"`
          : 'This scrapping job has already completed all stages'
      );
    }

    job.currentStage = nextStage;
    if (nextStage === 'pickup_scheduled' && scheduledPickupDate) {
      job.scheduledPickupDate = scheduledPickupDate;
    }

    job.stageHistory.push({
      stage: nextStage,
      notes,
      inspectionDetails: {
        odometerReading: inspectionDetails.odometerReading ?? null,
        chassisVerified: Boolean(inspectionDetails.chassisVerified),
        batteryRemoved: Boolean(inspectionDetails.batteryRemoved),
        fluidsDrained: Boolean(inspectionDetails.fluidsDrained),
        salvageWeightKg: inspectionDetails.salvageWeightKg ?? null,
        remarks: inspectionDetails.remarks || ''
      },
      updatedBy: req.user._id
    });

    let certificate = null;

    if (nextStage === 'certificate_generated') {
      job.completedAt = new Date();
      await ScrapRequest.findByIdAndUpdate(job.scrapRequest, { status: 'completed' });
      await Vehicle.findByIdAndUpdate(job.vehicle._id, { status: 'scrapped' });

      // Generate verifiable Certificate of Deposit (CoD)
      const year = new Date().getFullYear();
      const randCode = crypto.randomBytes(3).toString('hex').toUpperCase();
      const certificateNumber = `COD-${year}-${randCode}`;
      const verificationHash = crypto
        .createHash('sha256')
        .update(`${certificateNumber}:${job._id}:${job.vehicle.chassisNumber}:${Date.now()}`)
        .digest('hex')
        .slice(0, 20)
        .toUpperCase();

      certificate = await Certificate.create({
        certificateNumber,
        verificationHash,
        scrapJob: job._id,
        scrapRequest: job.scrapRequest,
        vehicle: job.vehicle._id,
        owner: job.owner,
        company: job.company,
        companyProfile: job.companyProfile._id,
        scrapValueAgreed: job.offer.offeredAmount,
        vehicleSnapshot: {
          registrationNumber: job.vehicle.registrationNumber,
          make: job.vehicle.make,
          model: job.vehicle.model,
          year: job.vehicle.year,
          vehicleType: job.vehicle.vehicleType,
          fuelType: job.vehicle.fuelType,
          chassisNumber: job.vehicle.chassisNumber,
          engineNumber: job.vehicle.engineNumber,
          weightKg: job.vehicle.weightKg
        },
        companySnapshot: {
          companyName: job.companyProfile.companyName,
          registrationNumber: job.companyProfile.registrationNumber,
          licenseNumber: job.companyProfile.licenseNumber,
          city: job.companyProfile.city
        },
        status: 'issued'
      });

      await createAndEmitNotification({
        recipient: job.owner,
        title: 'Certificate of Deposit Issued!',
        message: `Scrapping completed for ${job.vehicle.registrationNumber}. Certificate ${certificate.certificateNumber} is ready.`,
        type: 'certificate',
        relatedId: certificate._id,
        relatedModel: 'Certificate'
      });

      emitToUser(job.owner, 'certificate:issued', {
        scrapJobId: job._id,
        certificate
      });
    } else {
      await ScrapRequest.findByIdAndUpdate(job.scrapRequest, { status: 'in_progress' });

      await createAndEmitNotification({
        recipient: job.owner,
        title: `Job Update: ${STAGE_LABELS[nextStage]}`,
        message: `${job.vehicle.registrationNumber} moved to "${STAGE_LABELS[nextStage]}".`,
        type: 'job_update',
        relatedId: job._id,
        relatedModel: 'ScrapJob'
      });
    }

    await job.save();

    const updatedJob = await ScrapJob.findById(job._id)
      .populate('vehicle')
      .populate('owner', 'name email phone')
      .populate('companyProfile', 'companyName city licenseNumber contactPhone')
      .populate('offer', 'offeredAmount pickupWindow');

    const payload = {
      ...updatedJob.toObject(),
      certificate: certificate || (await Certificate.findOne({ scrapJob: job._id }))
    };

    emitToUser(job.owner, 'job:stageUpdated', payload);
    emitToUser(job.company, 'job:stageUpdated', payload);

    res.json({
      success: true,
      message: `Job advanced to ${STAGE_LABELS[nextStage]}`,
      data: payload
    });
  } catch (error) {
    next(error);
  }
};
