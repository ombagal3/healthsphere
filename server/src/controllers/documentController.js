import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { Document, DocumentFolder, DocumentVersion } from '../models/Document.js';
import { logAudit } from '../middleware/audit.js';
import { getFilePath } from '../middleware/upload.js';
import { ROLES } from '../config/roles.js';

// Calculate SHA-256 file hash
const getFileHash = (filePath) => {
  if (!fs.existsSync(filePath)) return '';
  const buffer = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(buffer).digest('hex');
};

// Folders
export const getFolders = async (req, res, next) => {
  try {
    const folders = await DocumentFolder.find().sort({ name: 1 });
    res.status(200).json({ success: true, data: folders });
  } catch (err) {
    next(err);
  }
};

export const createFolder = async (req, res, next) => {
  try {
    const { name, parentFolderId, allowedRoles } = req.body;
    let path = `/${name}`;

    if (parentFolderId) {
      const parent = await DocumentFolder.findById(parentFolderId);
      if (parent) {
        path = `${parent.path}/${name}`;
      }
    }

    const folder = await DocumentFolder.create({
      name,
      parentFolder: parentFolderId || null,
      path,
      createdBy: req.user._id,
      allowedRoles: allowedRoles || [],
    });

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'CREATE_DOCUMENT_FOLDER',
      resourceType: 'DocumentFolder',
      resourceId: folder._id,
      details: { folderName: name, path },
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, message: 'Folder created.', data: folder });
  } catch (err) {
    next(err);
  }
};

// Documents
export const getDocuments = async (req, res, next) => {
  try {
    const {
      folderId,
      category,
      employeeId,
      status,
      search = '',
      page = 1,
      limit = 12,
    } = req.query;

    const query = { isDeleted: false };

    if (folderId && folderId !== 'all') {
      query.folderId = folderId === 'root' ? null : folderId;
    }
    if (category && category !== 'all') {
      query.category = category;
    }
    if (employeeId) {
      query.employeeId = employeeId;
    }
    if (status && status !== 'all') {
      query.status = status;
    }
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { originalName: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } },
      ];
    }

    // Role-based confidentiality filtering
    if (req.user.role !== ROLES.SUPER_ADMIN && req.user.role !== ROLES.DOCTOR) {
      query.$or = [
        ...(query.$or || []),
        { isConfidential: false },
        { ownerId: req.user._id },
        { allowedRoles: req.user.role },
      ];
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const [documents, total] = await Promise.all([
      Document.find(query)
        .populate('folderId', 'name path')
        .populate('employeeId', 'firstName lastName employeeId')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Document.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: documents,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const uploadDocuments = async (req, res, next) => {
  try {
    const files = req.files || (req.file ? [req.file] : []);
    if (!files || files.length === 0) {
      return res.status(400).json({ success: false, message: 'Please attach at least one file to upload.' });
    }

    const {
      title,
      folderId,
      category = 'general',
      employeeId,
      tags = '',
      isConfidential = false,
      status = 'approved',
    } = req.body;

    const parsedTags = typeof tags === 'string' ? tags.split(',').map((t) => t.trim()).filter(Boolean) : tags;

    const createdDocs = [];

    for (const file of files) {
      const fullPath = getFilePath(file.filename);
      const hash = getFileHash(fullPath);

      const doc = await Document.create({
        title: title || file.originalname,
        originalName: file.originalname,
        storageKey: file.filename,
        mimeType: file.mimetype,
        size: file.size,
        fileHash: hash,
        folderId: folderId && folderId !== 'null' ? folderId : null,
        category,
        employeeId: employeeId && employeeId !== 'null' ? employeeId : null,
        tags: parsedTags,
        currentVersion: 1,
        ownerId: req.user._id,
        ownerName: req.user.name,
        status,
        isConfidential: isConfidential === 'true' || isConfidential === true,
      });

      // Create initial version 1 record
      await DocumentVersion.create({
        documentId: doc._id,
        versionNumber: 1,
        storageKey: file.filename,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        fileHash: hash,
        editedBy: req.user._id,
        editorName: req.user.name,
        changeSummary: 'Initial document upload',
      });

      await logAudit({
        userId: req.user._id,
        userEmail: req.user.email,
        userName: req.user.name,
        userRole: req.user.role,
        action: 'UPLOAD_DOCUMENT',
        resourceType: 'Document',
        resourceId: doc._id,
        details: { title: doc.title, filename: file.originalname, size: file.size },
        ipAddress: req.ip,
      });

      createdDocs.push(doc);
    }

    res.status(201).json({
      success: true,
      message: `Uploaded ${createdDocs.length} document(s) successfully.`,
      data: createdDocs,
    });
  } catch (err) {
    next(err);
  }
};

export const getDocumentDetails = async (req, res, next) => {
  try {
    const doc = await Document.findById(req.params.id)
      .populate('folderId', 'name path')
      .populate('employeeId', 'firstName lastName employeeId department');

    if (!doc || doc.isDeleted) {
      return res.status(404).json({ success: false, message: 'Document not found.' });
    }

    const versions = await DocumentVersion.find({ documentId: doc._id }).sort({ versionNumber: -1 });

    res.status(200).json({
      success: true,
      document: doc,
      versions,
    });
  } catch (err) {
    next(err);
  }
};

export const downloadDocument = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { version } = req.query;

    const doc = await Document.findById(id);
    if (!doc || doc.isDeleted) {
      return res.status(404).json({ success: false, message: 'Document not found.' });
    }

    // Role check for confidential documents
    if (doc.isConfidential && req.user.role !== ROLES.SUPER_ADMIN && req.user.role !== ROLES.DOCTOR) {
      if (String(doc.ownerId) !== String(req.user._id) && !doc.allowedRoles.includes(req.user.role)) {
        return res.status(403).json({ success: false, message: 'You do not have permission to download this confidential document.' });
      }
    }

    let storageKey = doc.storageKey;
    let fileName = doc.originalName;
    let mimeType = doc.mimeType;

    if (version) {
      const v = await DocumentVersion.findOne({ documentId: doc._id, versionNumber: parseInt(version, 10) });
      if (v) {
        storageKey = v.storageKey;
        fileName = v.originalName;
        mimeType = v.mimeType;
      }
    }

    const filePath = getFilePath(storageKey);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: 'File not found on storage server.' });
    }

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'DOWNLOAD_DOCUMENT',
      resourceType: 'Document',
      resourceId: doc._id,
      details: { title: doc.title, version: version || doc.currentVersion },
      ipAddress: req.ip,
    });

    res.setHeader('Content-Type', mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
    const stream = fs.createReadStream(filePath);
    stream.pipe(res);
  } catch (err) {
    next(err);
  }
};

export const uploadNewVersion = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please provide the replacement file.' });
    }

    const doc = await Document.findById(req.params.id);
    if (!doc || doc.isDeleted) {
      return res.status(404).json({ success: false, message: 'Document not found.' });
    }

    const fullPath = getFilePath(req.file.filename);
    const hash = getFileHash(fullPath);
    const newVersionNumber = doc.currentVersion + 1;

    // Create version record
    const versionRecord = await DocumentVersion.create({
      documentId: doc._id,
      versionNumber: newVersionNumber,
      storageKey: req.file.filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      fileHash: hash,
      editedBy: req.user._id,
      editorName: req.user.name,
      changeSummary: req.body.changeSummary || `Version ${newVersionNumber} uploaded`,
    });

    // Update document head
    doc.storageKey = req.file.filename;
    doc.originalName = req.file.originalname;
    doc.mimeType = req.file.mimetype;
    doc.size = req.file.size;
    doc.fileHash = hash;
    doc.currentVersion = newVersionNumber;
    await doc.save();

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'CREATE_DOCUMENT_VERSION',
      resourceType: 'Document',
      resourceId: doc._id,
      details: { versionNumber: newVersionNumber, summary: versionRecord.changeSummary },
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: `Version ${newVersionNumber} created successfully.`,
      document: doc,
      version: versionRecord,
    });
  } catch (err) {
    next(err);
  }
};

export const restoreVersion = async (req, res, next) => {
  try {
    const { id, versionNumber } = req.params;
    const doc = await Document.findById(id);
    if (!doc || doc.isDeleted) {
      return res.status(404).json({ success: false, message: 'Document not found.' });
    }

    const targetVersion = await DocumentVersion.findOne({
      documentId: doc._id,
      versionNumber: parseInt(versionNumber, 10),
    });

    if (!targetVersion) {
      return res.status(404).json({ success: false, message: 'Target version not found.' });
    }

    const newVersionNumber = doc.currentVersion + 1;

    await DocumentVersion.create({
      documentId: doc._id,
      versionNumber: newVersionNumber,
      storageKey: targetVersion.storageKey,
      originalName: targetVersion.originalName,
      mimeType: targetVersion.mimeType,
      size: targetVersion.size,
      fileHash: targetVersion.fileHash,
      editedBy: req.user._id,
      editorName: req.user.name,
      changeSummary: `Restored from Version ${targetVersion.versionNumber}`,
    });

    doc.storageKey = targetVersion.storageKey;
    doc.originalName = targetVersion.originalName;
    doc.mimeType = targetVersion.mimeType;
    doc.size = targetVersion.size;
    doc.fileHash = targetVersion.fileHash;
    doc.currentVersion = newVersionNumber;
    await doc.save();

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'RESTORE_DOCUMENT_VERSION',
      resourceType: 'Document',
      resourceId: doc._id,
      details: { restoredFrom: targetVersion.versionNumber, newVersion: newVersionNumber },
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: `Restored Version ${targetVersion.versionNumber} as new Version ${newVersionNumber}.`,
      document: doc,
    });
  } catch (err) {
    next(err);
  }
};

export const addComment = async (req, res, next) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ success: false, message: 'Comment text is required.' });

    const doc = await Document.findById(req.params.id);
    if (!doc || doc.isDeleted) {
      return res.status(404).json({ success: false, message: 'Document not found.' });
    }

    doc.comments.push({
      userId: req.user._id,
      userName: req.user.name,
      text,
    });
    await doc.save();

    res.status(200).json({
      success: true,
      message: 'Comment added.',
      comments: doc.comments,
    });
  } catch (err) {
    next(err);
  }
};

export const deleteDocument = async (req, res, next) => {
  try {
    const doc = await Document.findByIdAndUpdate(req.params.id, { isDeleted: true }, { new: true });
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Document not found.' });
    }

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'DELETE_DOCUMENT',
      resourceType: 'Document',
      resourceId: doc._id,
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: 'Document deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
};
