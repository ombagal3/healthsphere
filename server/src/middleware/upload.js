import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { config } from '../config/env.js';

// Ensure private upload directory exists
const uploadDir = path.resolve(config.storagePath);
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Prohibited dangerous extensions
const FORBIDDEN_EXTENSIONS = [
  '.exe', '.bat', '.cmd', '.sh', '.php', '.pl', '.cgi', '.py', '.js', '.vbs', '.msi', '.com', '.jar'
];

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generate secure random storage key
    const randomKey = crypto.randomBytes(16).toString('hex');
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${randomKey}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (FORBIDDEN_EXTENSIONS.includes(ext)) {
    return cb(new Error('Executable or script files are strictly prohibited for security reasons.'), false);
  }
  cb(null, true);
};

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 30 * 1024 * 1024, // 30 MB maximum per file
    files: 5,                   // Max 5 files per upload
  },
});

export const getFilePath = (storageKey) => {
  // Prevent directory traversal
  const safeKey = path.basename(storageKey);
  return path.join(uploadDir, safeKey);
};
