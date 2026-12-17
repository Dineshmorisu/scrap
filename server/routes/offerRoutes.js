import express from 'express';
import {
  getMyCompanyOffers,
  getOffersForRequest,
  createOrUpdateOffer,
  acceptOffer,
  withdrawOffer
} from '../controllers/offerController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/my', authorize('company'), getMyCompanyOffers);
router.get('/request/:requestId', authorize('user', 'admin'), getOffersForRequest);
router.post('/', authorize('company'), createOrUpdateOffer);
router.patch('/:id/accept', authorize('user'), acceptOffer);
router.patch('/:id/withdraw', authorize('company'), withdrawOffer);

export default router;
