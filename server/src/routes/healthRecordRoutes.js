import express from 'express';
import {
  getHealthRecords,
  getHealthRecordById,
  createHealthRecord,
  updateHealthRecord,
  archiveHealthRecord,
} from '../controllers/healthRecordController.js';
import { authenticate } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { PERMISSIONS } from '../config/roles.js';

const router = express.Router();

router.use(authenticate);

router.get('/', requirePermission(PERMISSIONS.HEALTH_RECORDS_VIEW), getHealthRecords);
router.get('/:id', requirePermission(PERMISSIONS.HEALTH_RECORDS_VIEW), getHealthRecordById);
router.post('/', requirePermission(PERMISSIONS.HEALTH_RECORDS_CREATE), createHealthRecord);
router.put('/:id', requirePermission(PERMISSIONS.HEALTH_RECORDS_EDIT), updateHealthRecord);
router.delete('/:id', requirePermission(PERMISSIONS.HEALTH_RECORDS_ARCHIVE), archiveHealthRecord);

export default router;
