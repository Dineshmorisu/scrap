import express from 'express';
import {
  getMyCompanyProfile,
  upsertMyCompanyProfile,
  uploadCompanyDocument,
  getAllCompanies,
  reviewCompanyApproval
} from '../controllers/companyController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { uploadDocument } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/me', authorize('company'), getMyCompanyProfile);
router.put('/me', authorize('company'), upsertMyCompanyProfile);
router.post('/me/documents', authorize('company'), uploadDocument.single('document'), uploadCompanyDocument);

router.get('/', authorize('admin'), getAllCompanies);
router.patch('/:id/approval', authorize('admin'), reviewCompanyApproval);

export default router;
