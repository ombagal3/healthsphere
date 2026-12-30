import express from 'express';
import {
  getFolders,
  createFolder,
  getDocuments,
  uploadDocuments,
  getDocumentDetails,
  downloadDocument,
  uploadNewVersion,
  restoreVersion,
  addComment,
  deleteDocument,
} from '../controllers/documentController.js';
import { authenticate } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { upload } from '../middleware/upload.js';
import { PERMISSIONS } from '../config/roles.js';

const router = express.Router();

router.use(authenticate);

// Folder routes
router.get('/folders', requirePermission(PERMISSIONS.DOCS_VIEW), getFolders);
router.post('/folders', requirePermission(PERMISSIONS.DOCS_MANAGE), createFolder);

// Document routes
router.get('/', requirePermission(PERMISSIONS.DOCS_VIEW), getDocuments);
router.post('/', requirePermission(PERMISSIONS.DOCS_UPLOAD), upload.array('files', 5), uploadDocuments);
router.get('/:id', requirePermission(PERMISSIONS.DOCS_VIEW), getDocumentDetails);
router.get('/:id/download', requirePermission(PERMISSIONS.DOCS_DOWNLOAD), downloadDocument);
router.post('/:id/versions', requirePermission(PERMISSIONS.DOCS_VERSION), upload.single('file'), uploadNewVersion);
router.post('/:id/restore-version/:versionNumber', requirePermission(PERMISSIONS.DOCS_VERSION), restoreVersion);
router.post('/:id/comments', requirePermission(PERMISSIONS.DOCS_VIEW), addComment);
router.delete('/:id', requirePermission(PERMISSIONS.DOCS_MANAGE), deleteDocument);

export default router;
