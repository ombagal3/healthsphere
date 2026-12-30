import mongoose from 'mongoose';

// Nested Folder Schema
const documentFolderSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    parentFolder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DocumentFolder',
      default: null,
      index: true,
    },
    path: {
      type: String,
      default: '/',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    allowedRoles: {
      type: [String],
      default: [], // empty = all authorized users
    },
    isSystem: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

export const DocumentFolder = mongoose.model('DocumentFolder', documentFolderSchema);

// Document Version Schema
const documentVersionSchema = new mongoose.Schema(
  {
    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Document',
      required: true,
      index: true,
    },
    versionNumber: {
      type: Number,
      required: true,
    },
    storageKey: {
      type: String,
      required: true,
    },
    originalName: {
      type: String,
      required: true,
    },
    mimeType: String,
    size: Number,
    fileHash: String,
    editedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    editorName: String,
    changeSummary: String,
  },
  { timestamps: true }
);

export const DocumentVersion = mongoose.model('DocumentVersion', documentVersionSchema);

// Document Comment Schema
const documentCommentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    userName: { type: String, required: true },
    text: { type: String, required: true },
  },
  { timestamps: true }
);

// Main Document Schema
const documentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    originalName: {
      type: String,
      required: true,
    },
    storageKey: {
      type: String,
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    size: {
      type: Number,
      required: true,
    },
    fileHash: String,
    folderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DocumentFolder',
      default: null,
      index: true,
    },
    category: {
      type: String,
      enum: [
        'medical_report',
        'health_checkup_report',
        'policy',
        'safety_document',
        'equipment_certificate',
        'medicine_invoice',
        'waste_manifest',
        'general',
      ],
      default: 'general',
      index: true,
    },
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      default: null,
      index: true,
    },
    tags: [String],
    currentVersion: {
      type: Number,
      default: 1,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    ownerName: String,
    status: {
      type: String,
      enum: ['draft', 'in_review', 'approved', 'archived'],
      default: 'approved',
      index: true,
    },
    isConfidential: {
      type: Boolean,
      default: false,
      index: true,
    },
    allowedRoles: {
      type: [String],
      default: [], // empty = all authorized users
    },
    comments: [documentCommentSchema],
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

export const Document = mongoose.model('Document', documentSchema);
