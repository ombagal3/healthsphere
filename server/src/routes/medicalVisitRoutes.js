import express from 'express';
import {
  getMedicalVisits,
  getMedicalVisitById,
  createMedicalVisit,
  updateMedicalVisit,
} from '../controllers/medicalVisitController.js';
import { authenticate } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { PERMISSIONS } from '../config/roles.js';

const router = express.Router();

router.use(authenticate);

router.get('/', requirePermission(PERMISSIONS.VISITS_VIEW), getMedicalVisits);
router.get('/:id', requirePermission(PERMISSIONS.VISITS_VIEW), getMedicalVisitById);
router.post('/', requirePermission(PERMISSIONS.VISITS_MANAGE), createMedicalVisit);
router.put('/:id', requirePermission(PERMISSIONS.VISITS_MANAGE), updateMedicalVisit);

export default router;
