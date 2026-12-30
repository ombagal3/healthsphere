import express from 'express';
import {
  getWasteRecords,
  getWasteRecordById,
  createWasteRecord,
  transitionWasteStatus,
  getWasteStats,
} from '../controllers/wasteController.js';
import { authenticate } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { PERMISSIONS } from '../config/roles.js';

const router = express.Router();

router.use(authenticate);

router.get('/', requirePermission(PERMISSIONS.WASTE_VIEW), getWasteRecords);
router.get('/stats', requirePermission(PERMISSIONS.WASTE_VIEW), getWasteStats);
router.get('/:id', requirePermission(PERMISSIONS.WASTE_VIEW), getWasteRecordById);
router.post('/', requirePermission(PERMISSIONS.WASTE_MANAGE), createWasteRecord);
router.post('/:id/transition', requirePermission(PERMISSIONS.WASTE_MANAGE), transitionWasteStatus);

export default router;
