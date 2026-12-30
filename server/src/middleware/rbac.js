import { ROLES, PERMISSIONS, ROLE_PERMISSIONS } from '../config/roles.js';

export const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    if (req.user.role === ROLES.SUPER_ADMIN) {
      return next();
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden. You need one of the following roles: [${allowedRoles.join(', ')}]`,
      });
    }

    next();
  };
};

export const requirePermission = (...requiredPermissions) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    // Super Admin has all permissions
    if (req.user.role === ROLES.SUPER_ADMIN) {
      return next();
    }

    const userPermissions = ROLE_PERMISSIONS[req.user.role] || [];
    const hasPermission = requiredPermissions.every((perm) => userPermissions.includes(perm));

    if (!hasPermission) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You lack sufficient permissions for this operation.',
      });
    }

    next();
  };
};

// Protect clinical fields: doctors and nurses can view clinical notes; others receive sanitized records
export const sanitizeClinicalRecord = (record, userRole) => {
  if (!record) return record;
  const isDoctorOrNurse = userRole === ROLES.DOCTOR || userRole === ROLES.NURSE || userRole === ROLES.SUPER_ADMIN;

  const doc = record.toObject ? record.toObject() : { ...record };

  if (!isDoctorOrNurse) {
    delete doc.clinicalObservations;
    delete doc.relevantMedicalHistory;
    delete doc.treatmentAndMedications;
    delete doc.diagnosis;
    delete doc.clinicalNotes;
    delete doc.treatmentGiven;
    doc._clinicalNotesRedacted = true;
  }

  return doc;
};
