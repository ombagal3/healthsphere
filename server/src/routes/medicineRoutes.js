import express from 'express';
import {
  getMedicines,
  getMedicineById,
  createMedicine,
  updateMedicine,
  addBatch,
  transactStock,
  getInventoryTransactions,
  getInventoryAlerts,
} from '../controllers/medicineController.js';
import { authenticate } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { PERMISSIONS } from '../config/roles.js';

const router = express.Router();

router.use(authenticate);

router.get('/', requirePermission(PERMISSIONS.INVENTORY_VIEW), getMedicines);
router.get('/alerts', requirePermission(PERMISSIONS.INVENTORY_VIEW), getInventoryAlerts);
router.get('/transactions', requirePermission(PERMISSIONS.INVENTORY_VIEW), getInventoryTransactions);
router.get('/:id', requirePermission(PERMISSIONS.INVENTORY_VIEW), getMedicineById);

router.post('/', requirePermission(PERMISSIONS.INVENTORY_MANAGE), createMedicine);
router.put('/:id', requirePermission(PERMISSIONS.INVENTORY_MANAGE), updateMedicine);
router.post('/batches', requirePermission(PERMISSIONS.INVENTORY_MANAGE), addBatch);
router.post('/transact', requirePermission(PERMISSIONS.INVENTORY_TRANSACT), transactStock);

export default router;
