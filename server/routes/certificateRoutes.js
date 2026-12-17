import express from 'express';
import {
  getCertificates,
  getCertificateById
} from '../controllers/certificateController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getCertificates);
router.get('/:id', getCertificateById);

export default router;
