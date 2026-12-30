import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import morgan from 'morgan';
import { config } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';

// Route imports
import authRoutes from './routes/authRoutes.js';
import employeeRoutes from './routes/employeeRoutes.js';
import healthRecordRoutes from './routes/healthRecordRoutes.js';
import medicalVisitRoutes from './routes/medicalVisitRoutes.js';
import checkupRoutes from './routes/checkupRoutes.js';
import documentRoutes from './routes/documentRoutes.js';
import medicineRoutes from './routes/medicineRoutes.js';
import equipmentRoutes from './routes/equipmentRoutes.js';
import wasteRoutes from './routes/wasteRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import auditRoutes from './routes/auditRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import searchRoutes from './routes/searchRoutes.js';

const app = express();

// Security middleware
app.use(
  helmet({
    contentSecurityPolicy: false, // Allow inline resources for development
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// CORS setup
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow localhost, clientUrl, or undefined origin (curl / Postman)
      callback(null, true);
    },
    credentials: true,
  })
);

// Parsers
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));
app.use(cookieParser(config.cookieSecret));

if (config.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}

// System health check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'online',
    timestamp: new Date().toISOString(),
    service: 'HealthSphere Backend API',
    version: '1.0.0',
    environment: config.nodeEnv,
  });
});

// Mount modular API routes
app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/health-records', healthRecordRoutes);
app.use('/api/medical-visits', medicalVisitRoutes);
app.use('/api/checkups', checkupRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/medicines', medicineRoutes);
app.use('/api/equipment', equipmentRoutes);
app.use('/api/waste-records', wasteRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/audit-logs', auditRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/search', searchRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint '${req.originalUrl}' not found.`,
  });
});

// Centralized error handler
app.use(errorHandler);

export default app;
