import express from 'express';
import {
  checkClaimEligibility,
  getClaims,
  createClaim,
  reviewClaim,
  processMockClaimPayout
} from '../controllers/claimController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/eligibility/:certificateId', authorize('user', 'admin'), checkClaimEligibility);
router.get('/', authorize('user', 'admin'), getClaims);
router.post('/', authorize('user'), createClaim);
router.patch('/:id/review', authorize('admin'), reviewClaim);
router.patch('/:id/pay', authorize('admin'), processMockClaimPayout);

export default router;
