import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    userEmail: String,
    userName: String,
    userRole: {
      type: String,
      index: true,
    },
    action: {
      type: String,
      required: true,
      index: true, // e.g. AUTH_LOGIN, VIEW_CLINICAL_RECORD, CREATE_RECORD, STOCK_ISSUE, WASTE_TRANSITION
    },
    resourceType: {
      type: String,
      required: true,
      index: true, // e.g. HealthRecord, Medicine, WasteRecord, Document, User
    },
    resourceId: String,
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    ipAddress: String,
    userAgent: String,
    status: {
      type: String,
      enum: ['SUCCESS', 'FAILURE', 'DENIED'],
      default: 'SUCCESS',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false }, // Immutable append-only audit trail
  }
);

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
