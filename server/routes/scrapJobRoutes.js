import express from 'express';
import {
  getScrapJobs,
  getScrapJobById,
  advanceJobStage
} from '../controllers/scrapJobController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getScrapJobs);
router.get('/:id', getScrapJobById);
router.patch('/:id/stage', authorize('company'), advanceJobStage);

export default router;
