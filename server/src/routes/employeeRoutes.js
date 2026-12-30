import express from 'express';
import {
  getEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  archiveEmployee,
  exportEmployeesCSV,
  importEmployeesCSV,
} from '../controllers/employeeController.js';
import { authenticate } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { PERMISSIONS } from '../config/roles.js';

const router = express.Router();

router.use(authenticate);

router.get('/', requirePermission(PERMISSIONS.EMPLOYEES_VIEW), getEmployees);
router.get('/export', requirePermission(PERMISSIONS.EMPLOYEES_EXPORT), exportEmployeesCSV);
router.post('/import', requirePermission(PERMISSIONS.EMPLOYEES_MANAGE), importEmployeesCSV);
router.get('/:id', requirePermission(PERMISSIONS.EMPLOYEES_VIEW), getEmployeeById);
router.post('/', requirePermission(PERMISSIONS.EMPLOYEES_MANAGE), createEmployee);
router.put('/:id', requirePermission(PERMISSIONS.EMPLOYEES_MANAGE), updateEmployee);
router.delete('/:id', requirePermission(PERMISSIONS.EMPLOYEES_MANAGE), archiveEmployee);

export default router;
