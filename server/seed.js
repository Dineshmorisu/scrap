import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './models/User.js';
import CompanyProfile from './models/CompanyProfile.js';
import ValuationRule from './models/ValuationRule.js';
import Vehicle from './models/Vehicle.js';
import ScrapRequest from './models/ScrapRequest.js';
import Offer from './models/Offer.js';
import ScrapJob from './models/ScrapJob.js';
import Certificate from './models/Certificate.js';
import Claim from './models/Claim.js';
import Notification from './models/Notification.js';
import { calculateVehicleValuation } from './utils/valuationHelper.js';

const seedDatabase = async () => {
  try {
    await connectDB();

    console.log('Clearing existing Scrap X collections...');
    await Promise.all([
      Notification.deleteMany({}),
      Claim.deleteMany({}),
      Certificate.deleteMany({}),
      ScrapJob.deleteMany({}),
      Offer.deleteMany({}),
      ScrapRequest.deleteMany({}),
      Vehicle.deleteMany({}),
      ValuationRule.deleteMany({}),
      CompanyProfile.deleteMany({}),
      User.deleteMany({})
    ]);

    console.log('Seeding users...');
    const admin = await User.create({
      name: 'Vikram Sharma (Admin)',
      email: 'admin@scrapx.com',
      password: 'Password@123',
      role: 'admin',
      phone: '+91 98000 00001',
      address: 'Scrap X Regulatory HQ, Bengaluru'
    });

    const client1 = await User.create({
      name: 'Arjun Nair',
      email: 'client@scrapx.com',
      password: 'Password@123',
      role: 'user',
      phone: '+91 98450 11223',
      address: '42 Indiranagar 100ft Rd, Bengaluru'
    });

    const client2 = await User.create({
      name: 'Priya Menon',
      email: 'priya@scrapx.com',
      password: 'Password@123',
      role: 'user',
      phone: '+91 98401 44556',
      address: '18 Adyar Main Road, Chennai'
    });

    const companyUser1 = await User.create({
      name: 'Rajesh Verma',
      email: 'company@scrapx.com',
      password: 'Password@123',
      role: 'company',
      phone: '+91 99001 77889',
      address: 'Plot 14, Peenya Industrial Estate, Bengaluru'
    });

    const companyUser2 = await User.create({
      name: 'Suresh Iyer',
      email: 'ecosteel@scrapx.com',
      password: 'Password@123',
      role: 'company',
      phone: '+91 99002 66778',
      address: 'Guindy Industrial Estate, Chennai'
    });

    const companyUser3 = await User.create({
      name: 'Meera Deshmukh',
      email: 'pendingcompany@scrapx.com',
      password: 'Password@123',
      role: 'company',
      phone: '+91 99003 55443',
      address: 'Chakan MIDC Phase II, Pune'
    });

    console.log('Seeding company profiles...');
    const company1 = await CompanyProfile.create({
      user: companyUser1._id,
      companyName: 'GreenMelt Auto Recyclers Pvt Ltd',
      registrationNumber: 'CIN-KA-2021-88412',
      licenseNumber: 'RVSF-KA-BLR-019',
      address: 'Plot 14, Peenya Industrial Estate, Bengaluru',
      city: 'Bengaluru',
      contactPhone: '+91 99001 77889',
      serviceAreas: ['Bengaluru', 'Mysuru', 'Tumakuru'],
      approvalStatus: 'approved',
      reviewedBy: admin._id,
      reviewedAt: new Date()
    });

    const company2 = await CompanyProfile.create({
      user: companyUser2._id,
      companyName: 'EcoSteel Vehicle Dismantlers',
      registrationNumber: 'CIN-TN-2020-54109',
      licenseNumber: 'RVSF-TN-CHN-007',
      address: 'Guindy Industrial Estate, Chennai',
      city: 'Chennai',
      contactPhone: '+91 99002 66778',
      serviceAreas: ['Chennai', 'Bengaluru', 'Coimbatore'],
      approvalStatus: 'approved',
      reviewedBy: admin._id,
      reviewedAt: new Date()
    });

    const company3 = await CompanyProfile.create({
      user: companyUser3._id,
      companyName: 'NovaScrap Mobility Recyclers',
      registrationNumber: 'CIN-MH-2025-11904',
      licenseNumber: 'RVSF-MH-PUN-042',
      address: 'Chakan MIDC Phase II, Pune',
      city: 'Pune',
      contactPhone: '+91 99003 55443',
      serviceAreas: ['Pune', 'Mumbai'],
      approvalStatus: 'pending'
    });

    console.log('Seeding shared valuation rules...');
    const ruleConfigs = [
      { vehicleType: 'two_wheeler', baseScrapRatePerKg: 32, roadTaxRebatePercent: 10 },
      { vehicleType: 'hatchback', baseScrapRatePerKg: 36, roadTaxRebatePercent: 15 },
      { vehicleType: 'sedan', baseScrapRatePerKg: 38, roadTaxRebatePercent: 15 },
      { vehicleType: 'suv', baseScrapRatePerKg: 40, roadTaxRebatePercent: 18 },
      { vehicleType: 'commercial', baseScrapRatePerKg: 42, roadTaxRebatePercent: 20 },
      { vehicleType: 'other', baseScrapRatePerKg: 34, roadTaxRebatePercent: 12 }
    ];

    const rulesByType = {};
    for (const cfg of ruleConfigs) {
      const rule = await ValuationRule.create({
        vehicleType: cfg.vehicleType,
        baseScrapRatePerKg: cfg.baseScrapRatePerKg,
        conditionMultipliers: {
          running: 1.15,
          non_running: 1.0,
          accident_damaged: 0.85,
          rusted_scrap: 0.72
        },
        fuelMultipliers: {
          petrol: 1.0,
          diesel: 1.06,
          cng: 1.02,
          electric: 1.14,
          hybrid: 1.08
        },
        ageDepreciationPerYear: 0.015,
        maxAgeDepreciation: 0.3,
        roadTaxRebatePercent: cfg.roadTaxRebatePercent,
        minOfferVariancePercent: -15,
        maxOfferVariancePercent: 35,
        isActive: true,
        updatedBy: admin._id
      });
      rulesByType[cfg.vehicleType] = rule;
    }

    console.log('Seeding vehicles...');
    const v1 = await Vehicle.create({
      owner: client1._id,
      registrationNumber: 'KA03MN4521',
      make: 'Maruti Suzuki',
      model: 'Swift VXi',
      year: 2010,
      vehicleType: 'hatchback',
      fuelType: 'petrol',
      chassisNumber: 'MA3EJKD1S00192837',
      engineNumber: 'K12MN1049281',
      weightKg: 960,
      mileageKm: 118500,
      condition: 'running',
      status: 'listed'
    });

    const v2 = await Vehicle.create({
      owner: client1._id,
      registrationNumber: 'KA05JK8890',
      make: 'Honda',
      model: 'City i-VTEC',
      year: 2009,
      vehicleType: 'sedan',
      fuelType: 'petrol',
      chassisNumber: 'MAKGM25209N104821',
      engineNumber: 'L15A7982104',
      weightKg: 1140,
      mileageKm: 142000,
      condition: 'non_running',
      status: 'in_scrapping'
    });

    const v3 = await Vehicle.create({
      owner: client1._id,
      registrationNumber: 'MH12DE3314',
      make: 'Tata',
      model: 'Safari Dicor',
      year: 2008,
      vehicleType: 'suv',
      fuelType: 'diesel',
      chassisNumber: 'MAT4030188N002193',
      engineNumber: '22LDICOR08192',
      weightKg: 1860,
      mileageKm: 195000,
      condition: 'accident_damaged',
      status: 'scrapped'
    });

    const v4 = await Vehicle.create({
      owner: client1._id,
      registrationNumber: 'KA01XY9012',
      make: 'Bajaj',
      model: 'Pulsar 150',
      year: 2011,
      vehicleType: 'two_wheeler',
      fuelType: 'petrol',
      chassisNumber: 'MD2DHDHZZUCA11290',
      engineNumber: 'DHGBUA49102',
      weightKg: 145,
      mileageKm: 78000,
      condition: 'rusted_scrap',
      status: 'active'
    });

    const v5 = await Vehicle.create({
      owner: client2._id,
      registrationNumber: 'TN09GH7712',
      make: 'Hyundai',
      model: 'i20 CRDi',
      year: 2010,
      vehicleType: 'hatchback',
      fuelType: 'diesel',
      chassisNumber: 'MALBB51RLAM182734',
      engineNumber: 'D4FC192837',
      weightKg: 1050,
      mileageKm: 151000,
      condition: 'non_running',
      status: 'listed'
    });

    const v6 = await Vehicle.create({
      owner: client2._id,
      registrationNumber: 'TN07CD2201',
      make: 'Mahindra',
      model: 'Scorpio VLX',
      year: 2007,
      vehicleType: 'suv',
      fuelType: 'diesel',
      chassisNumber: 'MA1TA2FDK72009182',
      engineNumber: 'NEF2600812',
      weightKg: 1790,
      mileageKm: 210000,
      condition: 'rusted_scrap',
      status: 'scrapped'
    });

    console.log('Seeding scrap requests & offers...');
    const val1 = calculateVehicleValuation(v1, rulesByType[v1.vehicleType]);
    const sr1 = await ScrapRequest.create({
      owner: client1._id,
      vehicle: v1._id,
      pickupAddress: '42 Indiranagar 100ft Rd',
      city: 'Bengaluru',
      pincode: '560038',
      preferredPickupDate: new Date(Date.now() + 3 * 86400000),
      notes: 'Original RC book and owner ID proof available for verification.',
      estimatedValue: val1.formulaValuation,
      valuationBreakdown: val1,
      status: 'open'
    });

    const offer1a = await Offer.create({
      scrapRequest: sr1._id,
      company: companyUser1._id,
      companyProfile: company1._id,
      formulaBaseAmount: val1.formulaValuation,
      bonusOrAdjustment: 2200,
      offeredAmount: val1.formulaValuation + 2200,
      pickupWindow: 'Within 24 hours (Free flatbed towing)',
      validUntil: new Date(Date.now() + 7 * 86400000),
      remarks: 'Good running engine parts; bonus offered above base metal weight.',
      status: 'pending'
    });

    const offer1b = await Offer.create({
      scrapRequest: sr1._id,
      company: companyUser2._id,
      companyProfile: company2._id,
      formulaBaseAmount: val1.formulaValuation,
      bonusOrAdjustment: 1200,
      offeredAmount: val1.formulaValuation + 1200,
      pickupWindow: 'Within 48 hours',
      validUntil: new Date(Date.now() + 6 * 86400000),
      remarks: 'Standard RVSF pickup with instant digital CoD processing.',
      status: 'pending'
    });

    // Open request from Priya for marketplace browsing
    const val5 = calculateVehicleValuation(v5, rulesByType[v5.vehicleType]);
    const sr5 = await ScrapRequest.create({
      owner: client2._id,
      vehicle: v5._id,
      pickupAddress: '18 Adyar Main Road',
      city: 'Chennai',
      pincode: '600020',
      preferredPickupDate: new Date(Date.now() + 4 * 86400000),
      notes: 'Battery discharged; needs towing truck.',
      estimatedValue: val5.formulaValuation,
      valuationBreakdown: val5,
      status: 'open'
    });

    // In-progress job for Arjun (Honda City)
    const val2 = calculateVehicleValuation(v2, rulesByType[v2.vehicleType]);
    const sr2 = await ScrapRequest.create({
      owner: client1._id,
      vehicle: v2._id,
      pickupAddress: '42 Indiranagar 100ft Rd',
      city: 'Bengaluru',
      pincode: '560038',
      preferredPickupDate: new Date(Date.now() - 2 * 86400000),
      notes: 'Vehicle parked in basement; tow hook accessible.',
      estimatedValue: val2.formulaValuation,
      valuationBreakdown: val2,
      status: 'in_progress'
    });

    const offer2 = await Offer.create({
      scrapRequest: sr2._id,
      company: companyUser1._id,
      companyProfile: company1._id,
      formulaBaseAmount: val2.formulaValuation,
      bonusOrAdjustment: 1500,
      offeredAmount: val2.formulaValuation + 1500,
      pickupWindow: 'Scheduled morning slot (9 AM - 12 PM)',
      validUntil: new Date(Date.now() + 5 * 86400000),
      remarks: 'Includes chassis verification and RTO deregistration guidance.',
      status: 'accepted'
    });

    sr2.acceptedOffer = offer2._id;
    sr2.assignedCompany = companyUser1._id;
    sr2.assignedCompanyProfile = company1._id;
    await sr2.save();

    const job2 = await ScrapJob.create({
      scrapRequest: sr2._id,
      offer: offer2._id,
      vehicle: v2._id,
      owner: client1._id,
      company: companyUser1._id,
      companyProfile: company1._id,
      currentStage: 'vehicle_inspection',
      scheduledPickupDate: new Date(Date.now() - 1 * 86400000),
      stageHistory: [
        {
          stage: 'document_verification',
          notes: 'RC book and owner KYC verified successfully.',
          updatedBy: companyUser1._id,
          updatedAt: new Date(Date.now() - 2 * 86400000)
        },
        {
          stage: 'pickup_scheduled',
          notes: 'Flatbed recovery truck assigned; vehicle picked up from Indiranagar.',
          updatedBy: companyUser1._id,
          updatedAt: new Date(Date.now() - 1 * 86400000)
        },
        {
          stage: 'vehicle_inspection',
          notes: 'Chassis and engine numbers physically verified at Peenya yard.',
          inspectionDetails: {
            odometerReading: 142105,
            chassisVerified: true,
            batteryRemoved: false,
            fluidsDrained: false,
            remarks: 'Ready for depollution bay.'
          },
          updatedBy: companyUser1._id,
          updatedAt: new Date(Date.now() - 6 * 3600000)
        }
      ]
    });

    // Completed job + Certificate (eligible for claim!) for Arjun (Tata Safari)
    const val3 = calculateVehicleValuation(v3, rulesByType[v3.vehicleType]);
    const sr3 = await ScrapRequest.create({
      owner: client1._id,
      vehicle: v3._id,
      pickupAddress: '42 Indiranagar 100ft Rd',
      city: 'Bengaluru',
      pincode: '560038',
      preferredPickupDate: new Date(Date.now() - 10 * 86400000),
      notes: 'Accident-damaged SUV ready for full scrapping.',
      estimatedValue: val3.formulaValuation,
      valuationBreakdown: val3,
      status: 'completed'
    });

    const offer3 = await Offer.create({
      scrapRequest: sr3._id,
      company: companyUser2._id,
      companyProfile: company2._id,
      formulaBaseAmount: val3.formulaValuation,
      bonusOrAdjustment: 2500,
      offeredAmount: val3.formulaValuation + 2500,
      pickupWindow: 'Next-day crane pickup',
      validUntil: new Date(Date.now() - 5 * 86400000),
      remarks: 'Heavy SUV steel recovery bonus included.',
      status: 'accepted'
    });

    sr3.acceptedOffer = offer3._id;
    sr3.assignedCompany = companyUser2._id;
    sr3.assignedCompanyProfile = company2._id;
    await sr3.save();

    const job3 = await ScrapJob.create({
      scrapRequest: sr3._id,
      offer: offer3._id,
      vehicle: v3._id,
      owner: client1._id,
      company: companyUser2._id,
      companyProfile: company2._id,
      currentStage: 'certificate_generated',
      scheduledPickupDate: new Date(Date.now() - 9 * 86400000),
      completedAt: new Date(Date.now() - 3 * 86400000),
      stageHistory: [
        { stage: 'document_verification', notes: 'RC & insurance copy cleared.', updatedBy: companyUser2._id, updatedAt: new Date(Date.now() - 9 * 86400000) },
        { stage: 'pickup_scheduled', notes: 'Vehicle loaded on recovery carrier.', updatedBy: companyUser2._id, updatedAt: new Date(Date.now() - 8 * 86400000) },
        { stage: 'vehicle_inspection', notes: 'Chassis stamped & verified.', inspectionDetails: { odometerReading: 195120, chassisVerified: true }, updatedBy: companyUser2._id, updatedAt: new Date(Date.now() - 7 * 86400000) },
        { stage: 'depollution', notes: 'Fuel, coolant, engine oil, and lead-acid battery safely extracted.', inspectionDetails: { chassisVerified: true, batteryRemoved: true, fluidsDrained: true }, updatedBy: companyUser2._id, updatedAt: new Date(Date.now() - 5 * 86400000) },
        { stage: 'dismantling', notes: 'Body shell crushed and ferrous metal weighed.', inspectionDetails: { chassisVerified: true, batteryRemoved: true, fluidsDrained: true, salvageWeightKg: 1740 }, updatedBy: companyUser2._id, updatedAt: new Date(Date.now() - 4 * 86400000) },
        { stage: 'certificate_generated', notes: 'Certificate of Deposit digitally signed and issued.', updatedBy: companyUser2._id, updatedAt: new Date(Date.now() - 3 * 86400000) }
      ]
    });

    const cert3 = await Certificate.create({
      certificateNumber: 'COD-2026-8410A2',
      verificationHash: '9F4C22A1B8E744D0192A',
      scrapJob: job3._id,
      scrapRequest: sr3._id,
      vehicle: v3._id,
      owner: client1._id,
      company: companyUser2._id,
      companyProfile: company2._id,
      scrapValueAgreed: offer3.offeredAmount,
      vehicleSnapshot: {
        registrationNumber: v3.registrationNumber,
        make: v3.make,
        model: v3.model,
        year: v3.year,
        vehicleType: v3.vehicleType,
        fuelType: v3.fuelType,
        chassisNumber: v3.chassisNumber,
        engineNumber: v3.engineNumber,
        weightKg: v3.weightKg
      },
      companySnapshot: {
        companyName: company2.companyName,
        registrationNumber: company2.registrationNumber,
        licenseNumber: company2.licenseNumber,
        city: company2.city
      },
      issuedAt: new Date(Date.now() - 3 * 86400000),
      status: 'issued'
    });

    // Completed job + Claim for Priya (Mahindra Scorpio)
    const val6 = calculateVehicleValuation(v6, rulesByType[v6.vehicleType]);
    const sr6 = await ScrapRequest.create({
      owner: client2._id,
      vehicle: v6._id,
      pickupAddress: '18 Adyar Main Road',
      city: 'Chennai',
      pincode: '600020',
      preferredPickupDate: new Date(Date.now() - 12 * 86400000),
      estimatedValue: val6.formulaValuation,
      valuationBreakdown: val6,
      status: 'completed'
    });

    const offer6 = await Offer.create({
      scrapRequest: sr6._id,
      company: companyUser2._id,
      companyProfile: company2._id,
      formulaBaseAmount: val6.formulaValuation,
      bonusOrAdjustment: 1000,
      offeredAmount: val6.formulaValuation + 1000,
      pickupWindow: 'Same week pickup',
      validUntil: new Date(Date.now() - 7 * 86400000),
      remarks: 'Approved offer for TN07CD2201',
      status: 'accepted'
    });

    sr6.acceptedOffer = offer6._id;
    sr6.assignedCompany = companyUser2._id;
    sr6.assignedCompanyProfile = company2._id;
    await sr6.save();

    const job6 = await ScrapJob.create({
      scrapRequest: sr6._id,
      offer: offer6._id,
      vehicle: v6._id,
      owner: client2._id,
      company: companyUser2._id,
      companyProfile: company2._id,
      currentStage: 'certificate_generated',
      scheduledPickupDate: new Date(Date.now() - 11 * 86400000),
      completedAt: new Date(Date.now() - 6 * 86400000),
      stageHistory: [
        { stage: 'document_verification', notes: 'Verified docs.', updatedBy: companyUser2._id },
        { stage: 'pickup_scheduled', notes: 'Picked up from Adyar.', updatedBy: companyUser2._id },
        { stage: 'vehicle_inspection', notes: 'Inspection passed.', updatedBy: companyUser2._id },
        { stage: 'depollution', notes: 'Depollution completed.', updatedBy: companyUser2._id },
        { stage: 'dismantling', notes: 'Dismantled.', updatedBy: companyUser2._id },
        { stage: 'certificate_generated', notes: 'CoD issued.', updatedBy: companyUser2._id }
      ]
    });

    const cert6 = await Certificate.create({
      certificateNumber: 'COD-2026-5190F7',
      verificationHash: '7B1D90E3C2A861F4401E',
      scrapJob: job6._id,
      scrapRequest: sr6._id,
      vehicle: v6._id,
      owner: client2._id,
      company: companyUser2._id,
      companyProfile: company2._id,
      scrapValueAgreed: offer6.offeredAmount,
      vehicleSnapshot: {
        registrationNumber: v6.registrationNumber,
        make: v6.make,
        model: v6.model,
        year: v6.year,
        vehicleType: v6.vehicleType,
        fuelType: v6.fuelType,
        chassisNumber: v6.chassisNumber,
        engineNumber: v6.engineNumber,
        weightKg: v6.weightKg
      },
      companySnapshot: {
        companyName: company2.companyName,
        registrationNumber: company2.registrationNumber,
        licenseNumber: company2.licenseNumber,
        city: company2.city
      },
      issuedAt: new Date(Date.now() - 6 * 86400000),
      status: 'claimed'
    });

    const rebate6 = Math.round((offer6.offeredAmount * rulesByType.suv.roadTaxRebatePercent) / 100);
    await Claim.create({
      claimNumber: 'CLM-2026-4091AA',
      owner: client2._id,
      certificate: cert6._id,
      scrapJob: job6._id,
      vehicle: v6._id,
      claimType: 'combined',
      scrapPayoutAmount: offer6.offeredAmount,
      roadTaxRebateAmount: rebate6,
      totalClaimAmount: offer6.offeredAmount + rebate6,
      bankDetails: {
        accountHolderName: 'Priya Menon',
        accountNumber: '309188274510',
        ifscCode: 'HDFC0000412',
        bankName: 'HDFC Bank'
      },
      remarks: 'Requesting combined scrap payout and road tax rebate credit.',
      status: 'approved',
      adminNotes: 'Documents and CoD verified; ready for payout.',
      reviewedBy: admin._id,
      reviewedAt: new Date(Date.now() - 86400000)
    });

    console.log('Seeding notifications...');
    await Notification.create([
      {
        recipient: client1._id,
        title: '2 Competing Offers Received',
        message: `You have 2 offers on your ${v1.make} ${v1.model} (${v1.registrationNumber}). Compare and accept one!`,
        type: 'offer',
        relatedId: sr1._id,
        relatedModel: 'ScrapRequest'
      },
      {
        recipient: client1._id,
        title: 'Job Update: Vehicle Inspection',
        message: `${v2.registrationNumber} reached Vehicle Inspection at GreenMelt Auto Recyclers.`,
        type: 'job_update',
        relatedId: job2._id,
        relatedModel: 'ScrapJob'
      },
      {
        recipient: client1._id,
        title: 'Certificate of Deposit Ready',
        message: `Certificate ${cert3.certificateNumber} for ${v3.registrationNumber} is issued. You are eligible to submit a claim!`,
        type: 'certificate',
        relatedId: cert3._id,
        relatedModel: 'Certificate'
      },
      {
        recipient: companyUser1._id,
        title: 'Active Scrapping Job',
        message: `${v2.registrationNumber} is currently at Vehicle Inspection stage.`,
        type: 'job_update',
        relatedId: job2._id,
        relatedModel: 'ScrapJob'
      },
      {
        recipient: admin._id,
        title: 'Pending Company Verification',
        message: `${company3.companyName} (${company3.city}) awaits admin approval.`,
        type: 'company_approval',
        relatedId: company3._id,
        relatedModel: 'CompanyProfile'
      }
    ]);

    console.log('\n========================================');
    console.log('Scrap X seed completed successfully!');
    console.log('Admin:           admin@scrapx.com / Password@123');
    console.log('Client (User):   client@scrapx.com / Password@123');
    console.log('Client 2:        priya@scrapx.com / Password@123');
    console.log('Company (Appr):  company@scrapx.com / Password@123');
    console.log('Company 2(Appr): ecosteel@scrapx.com / Password@123');
    console.log('Company (Pend):  pendingcompany@scrapx.com / Password@123');
    console.log('========================================\n');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  }
};

seedDatabase();
