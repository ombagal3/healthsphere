import express from 'express';
import {
  getEquipmentList,
  getEquipmentById,
  createEquipment,
  updateEquipment,
  recordMaintenance,
  allocateEquipment,
  returnEquipment,
} from '../controllers/equipmentController.js';
import { authenticate } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { PERMISSIONS } from '../config/roles.js';

const router = express.Router();

router.use(authenticate);

router.get('/', requirePermission(PERMISSIONS.EQUIPMENT_VIEW), getEquipmentList);
router.get('/:id', requirePermission(PERMISSIONS.EQUIPMENT_VIEW), getEquipmentById);
router.post('/', requirePermission(PERMISSIONS.EQUIPMENT_MANAGE), createEquipment);
router.put('/:id', requirePermission(PERMISSIONS.EQUIPMENT_MANAGE), updateEquipment);
router.post('/:id/maintenance', requirePermission(PERMISSIONS.EQUIPMENT_MAINTAIN), recordMaintenance);
router.post('/:id/allocate', requirePermission(PERMISSIONS.EQUIPMENT_MANAGE), allocateEquipment);
router.post('/:id/return', requirePermission(PERMISSIONS.EQUIPMENT_MANAGE), returnEquipment);

export default router;
