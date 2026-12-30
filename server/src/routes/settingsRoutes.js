import express from 'express';
import {
  getSettings,
  updateSettings,
  getDepartments,
  createDepartment,
  getUsers,
  createUser,
  updateUserStatus,
  updateUserRole,
} from '../controllers/settingsController.js';
import { authenticate } from '../middleware/auth.js';
import { requireRole, requirePermission } from '../middleware/rbac.js';
import { ROLES, PERMISSIONS } from '../config/roles.js';

const router = express.Router();

router.use(authenticate);

router.get('/', requirePermission(PERMISSIONS.SETTINGS_VIEW), getSettings);
router.put('/', requireRole(ROLES.SUPER_ADMIN), updateSettings);

router.get('/departments', getDepartments);
router.post('/departments', requireRole(ROLES.SUPER_ADMIN), createDepartment);

// User administration
router.get('/users', requirePermission(PERMISSIONS.USERS_VIEW), getUsers);
router.post('/users', requirePermission(PERMISSIONS.USERS_MANAGE), createUser);
router.put('/users/:id/status', requirePermission(PERMISSIONS.USERS_MANAGE), updateUserStatus);
router.put('/users/:id/role', requirePermission(PERMISSIONS.USERS_MANAGE), updateUserRole);

export default router;
