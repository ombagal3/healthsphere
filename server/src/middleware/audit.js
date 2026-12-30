import { AuditLog } from '../models/AuditLog.js';

export const logAudit = async ({
  userId,
  userEmail,
  userName,
  userRole,
  action,
  resourceType,
  resourceId,
  details = {},
  ipAddress = '',
  userAgent = '',
  status = 'SUCCESS',
}) => {
  try {
    await AuditLog.create({
      userId,
      userEmail,
      userName,
      userRole,
      action,
      resourceType,
      resourceId: resourceId ? String(resourceId) : undefined,
      details,
      ipAddress,
      userAgent,
      status,
    });
  } catch (err) {
    console.error('[AuditLog] Failed to record audit log:', err.message);
  }
};
