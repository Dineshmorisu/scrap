import express from 'express';
import {
  getVehicles,
  getVehicleById,
  createVehicle,
  updateVehicle,
  deleteVehicle,
  uploadVehicleDocument,
  deleteVehicleDocument
} from '../controllers/vehicleController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { uploadDocument } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', authorize('user', 'admin'), getVehicles);
router.post('/', authorize('user'), createVehicle);
router.get('/:id', getVehicleById);
router.put('/:id', authorize('user', 'admin'), updateVehicle);
router.delete('/:id', authorize('user', 'admin'), deleteVehicle);
router.post('/:id/documents', authorize('user'), uploadDocument.single('document'), uploadVehicleDocument);
router.delete('/:id/documents/:docId', authorize('user'), deleteVehicleDocument);

export default router;
