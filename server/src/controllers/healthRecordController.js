import { HealthRecord } from '../models/HealthRecord.js';
import { Employee } from '../models/Employee.js';
import { logAudit } from '../middleware/audit.js';
import { sanitizeClinicalRecord } from '../middleware/rbac.js';
import { ROLES } from '../config/roles.js';

export const getHealthRecords = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      employeeId,
      recordType,
      fitnessStatus,
      startDate,
      endDate,
      search = '',
    } = req.query;

    const query = { isArchived: false };

    // If regular employee, only show their own linked employee record
    if (req.user.role === ROLES.EMPLOYEE) {
      const emp = await Employee.findOne({ email: req.user.email });
      if (!emp) {
        return res.status(200).json({ success: true, data: [], pagination: { total: 0 } });
      }
      query.employeeId = emp._id;
    } else if (employeeId) {
      query.employeeId = employeeId;
    }

    if (recordType && recordType !== 'all') {
      query.recordType = recordType;
    }
    if (fitnessStatus && fitnessStatus !== 'all') {
      query.fitnessStatus = fitnessStatus;
    }
    if (startDate || endDate) {
      query.examinationDate = {};
      if (startDate) query.examinationDate.$gte = new Date(startDate);
      if (endDate) query.examinationDate.$lte = new Date(endDate);
    }
    if (search) {
      query.$or = [
        { recordNumber: { $regex: search, $options: 'i' } },
        { employeeCode: { $regex: search, $options: 'i' } },
        { clinicianName: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const [records, total] = await Promise.all([
      HealthRecord.find(query)
        .populate('employeeId', 'firstName lastName department workLocation')
        .sort({ examinationDate: -1 })
        .skip(skip)
        .limit(limitNum),
      HealthRecord.countDocuments(query),
    ]);

    // Sanitize records for non-clinical viewers (e.g. HR)
    const sanitized = records.map((r) => sanitizeClinicalRecord(r, req.user.role));

    res.status(200).json({
      success: true,
      data: sanitized,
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

export const getHealthRecordById = async (req, res, next) => {
  try {
    const record = await HealthRecord.findById(req.params.id).populate(
      'employeeId',
      'firstName lastName department workLocation email phone bloodGroup'
    );

    if (!record) {
      return res.status(404).json({ success: false, message: 'Health record not found.' });
    }

    // Ownership check for employee role
    if (req.user.role === ROLES.EMPLOYEE) {
      const emp = await Employee.findOne({ email: req.user.email });
      if (!emp || String(record.employeeId._id) !== String(emp._id)) {
        return res.status(403).json({ success: false, message: 'Access denied.' });
      }
    }

    // Record access history
    record.accessHistory.push({
      userId: req.user._id,
      userName: req.user.name,
      role: req.user.role,
      accessedAt: new Date(),
      action: 'VIEW',
    });
    await record.save();

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'VIEW_CLINICAL_RECORD',
      resourceType: 'HealthRecord',
      resourceId: record._id,
      details: { recordNumber: record.recordNumber, employeeCode: record.employeeCode },
      ipAddress: req.ip,
    });

    const sanitized = sanitizeClinicalRecord(record, req.user.role);

    res.status(200).json({
      success: true,
      data: sanitized,
    });
  } catch (err) {
    next(err);
  }
};

export const createHealthRecord = async (req, res, next) => {
  try {
    const {
      employeeId,
      recordType,
      examinationDate,
      vitals,
      clinicalObservations,
      relevantMedicalHistory,
      treatmentAndMedications,
      followUpRecommendations,
      fitnessStatus,
      permittedWorkRestrictions,
      nextRecommendedCheckupDate,
      attachments,
    } = req.body;

    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    const recordCount = await HealthRecord.countDocuments();
    const recordNumber = `HR-${new Date().getFullYear()}-${String(recordCount + 1).padStart(5, '0')}`;

    const record = await HealthRecord.create({
      recordNumber,
      employeeId: employee._id,
      employeeCode: employee.employeeId,
      recordType,
      examinationDate: examinationDate || new Date(),
      clinicianId: req.user._id,
      clinicianName: req.user.name,
      vitals,
      clinicalObservations,
      relevantMedicalHistory,
      treatmentAndMedications,
      followUpRecommendations,
      fitnessStatus: fitnessStatus || 'fit',
      permittedWorkRestrictions,
      nextRecommendedCheckupDate,
      attachments: attachments || [],
      accessHistory: [
        {
          userId: req.user._id,
          userName: req.user.name,
          role: req.user.role,
          accessedAt: new Date(),
          action: 'CREATE',
        },
      ],
    });

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'CREATE_HEALTH_RECORD',
      resourceType: 'HealthRecord',
      resourceId: record._id,
      details: { recordNumber, employeeCode: employee.employeeId },
      ipAddress: req.ip,
    });

    res.status(201).json({
      success: true,
      message: 'Health record created successfully.',
      data: record,
    });
  } catch (err) {
    next(err);
  }
};

export const updateHealthRecord = async (req, res, next) => {
  try {
    const record = await HealthRecord.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ success: false, message: 'Health record not found.' });
    }

    // Append access history
    record.accessHistory.push({
      userId: req.user._id,
      userName: req.user.name,
      role: req.user.role,
      accessedAt: new Date(),
      action: 'EDIT',
    });

    Object.assign(record, req.body);
    await record.save();

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'UPDATE_HEALTH_RECORD',
      resourceType: 'HealthRecord',
      resourceId: record._id,
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: 'Health record updated successfully.',
      data: record,
    });
  } catch (err) {
    next(err);
  }
};

export const archiveHealthRecord = async (req, res, next) => {
  try {
    const record = await HealthRecord.findByIdAndUpdate(req.params.id, { isArchived: true }, { new: true });
    if (!record) {
      return res.status(404).json({ success: false, message: 'Health record not found.' });
    }

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'ARCHIVE_HEALTH_RECORD',
      resourceType: 'HealthRecord',
      resourceId: record._id,
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: 'Health record archived successfully.',
    });
  } catch (err) {
    next(err);
  }
};
