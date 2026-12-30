import express from 'express';
import {
  getCheckupComplianceReport,
  getMedicalVisitsReport,
  getInventoryReport,
  getWasteReport,
  exportReportCSV,
} from '../controllers/reportController.js';
import { authenticate } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { PERMISSIONS } from '../config/roles.js';

const router = express.Router();

router.use(authenticate);

router.get('/checkup-compliance', requirePermission(PERMISSIONS.REPORTS_VIEW), getCheckupComplianceReport);
router.get('/medical-visits', requirePermission(PERMISSIONS.REPORTS_VIEW), getMedicalVisitsReport);
router.get('/inventory', requirePermission(PERMISSIONS.REPORTS_VIEW), getInventoryReport);
router.get('/waste', requirePermission(PERMISSIONS.REPORTS_VIEW), getWasteReport);
router.get('/export/:reportType', requirePermission(PERMISSIONS.REPORTS_EXPORT), exportReportCSV);

export default router;
