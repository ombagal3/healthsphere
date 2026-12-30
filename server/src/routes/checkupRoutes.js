import express from 'express';
import {
  getCheckups,
  createCheckup,
  updateCheckupStatus,
  getFitnessAssessments,
  createFitnessAssessment,
} from '../controllers/checkupController.js';
import { authenticate } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { PERMISSIONS } from '../config/roles.js';

const router = express.Router();

router.use(authenticate);

router.get('/', requirePermission(PERMISSIONS.CHECKUPS_VIEW), getCheckups);
router.post('/', requirePermission(PERMISSIONS.CHECKUPS_MANAGE), createCheckup);
router.put('/:id', requirePermission(PERMISSIONS.CHECKUPS_MANAGE), updateCheckupStatus);

// Work Fitness Assessment routes
router.get('/fitness/all', requirePermission(PERMISSIONS.CHECKUPS_VIEW), getFitnessAssessments);
router.post('/fitness/assess', requirePermission(PERMISSIONS.FITNESS_ASSESS), createFitnessAssessment);

export default router;
