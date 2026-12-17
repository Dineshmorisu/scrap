import express from 'express';
import {
  getValuationRules,
  upsertValuationRule,
  calculateValuationPreview
} from '../controllers/valuationController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/rules', getValuationRules);
router.put('/rules/:vehicleType', authorize('admin'), upsertValuationRule);
router.post('/calculate', calculateValuationPreview);

export default router;
