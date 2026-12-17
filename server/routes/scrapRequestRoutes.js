import express from 'express';
import {
  getScrapRequests,
  getScrapRequestById,
  createScrapRequest,
  cancelScrapRequest
} from '../controllers/scrapRequestController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getScrapRequests);
router.post('/', authorize('user'), createScrapRequest);
router.get('/:id', getScrapRequestById);
router.patch('/:id/cancel', authorize('user', 'admin'), cancelScrapRequest);

export default router;
