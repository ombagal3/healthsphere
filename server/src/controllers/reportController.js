import { Employee } from '../models/Employee.js';
import { HealthCheckup } from '../models/HealthCheckup.js';
import { MedicalVisit } from '../models/MedicalVisit.js';
import { Medicine, MedicineBatch, InventoryTransaction } from '../models/Medicine.js';
import { Equipment, EquipmentMaintenance } from '../models/Equipment.js';
import { WasteRecord } from '../models/WasteRecord.js';
import { AuditLog } from '../models/AuditLog.js';
import { logAudit } from '../middleware/audit.js';
import { ROLES } from '../config/roles.js';

export const getCheckupComplianceReport = async (req, res, next) => {
  try {
    const { department, year = new Date().getFullYear() } = req.query;
    const match = {};
    if (department && department !== 'all') match.department = department;

    const [totalEmployees, checkups] = await Promise.all([
      Employee.find({ ...match, employmentStatus: 'active', isArchived: false }).select('department employeeId firstName lastName'),
      HealthCheckup.find(match),
    ]);

    // Group by department
    const deptMap = {};
    for (const emp of totalEmployees) {
      if (!deptMap[emp.department]) {
        deptMap[emp.department] = {
          department: emp.department,
          totalEmployees: 0,
          scheduled: 0,
          completed: 0,
          pending: 0,
          complianceRate: 0,
        };
      }
      deptMap[emp.department].totalEmployees++;
    }

    for (const chk of checkups) {
      if (deptMap[chk.department]) {
        if (chk.status === 'completed') deptMap[chk.department].completed++;
        else if (chk.status === 'scheduled' || chk.status === 'confirmed') deptMap[chk.department].pending++;
        deptMap[chk.department].scheduled++;
      }
    }

    const reportData = Object.values(deptMap).map((d) => ({
      ...d,
      complianceRate: d.totalEmployees > 0 ? Math.round((d.completed / d.totalEmployees) * 100) : 0,
    }));

    res.status(200).json({ success: true, data: reportData });
  } catch (err) {
    next(err);
  }
};

export const getMedicalVisitsReport = async (req, res, next) => {
  try {
    const { startDate, endDate, visitType } = req.query;
    const query = {};
    if (startDate || endDate) {
      query.visitDate = {};
      if (startDate) query.visitDate.$gte = new Date(startDate);
      if (endDate) query.visitDate.$lte = new Date(endDate);
    }
    if (visitType && visitType !== 'all') query.visitType = visitType;

    const visits = await MedicalVisit.find(query).sort({ visitDate: -1 });

    const isClinicalUser = [ROLES.DOCTOR, ROLES.NURSE, ROLES.SUPER_ADMIN].includes(req.user.role);

    const safeVisits = visits.map((v) => ({
      visitNumber: v.visitNumber,
      employeeCode: v.employeeCode,
      employeeName: v.employeeName,
      visitDate: v.visitDate,
      visitType: v.visitType,
      clinicianName: v.clinicianName,
      followUpStatus: v.followUpStatus,
      occupationalInjury: v.occupationalInjuryReported ? 'Yes' : 'No',
      diagnosis: isClinicalUser ? v.diagnosis : '[REDACTED]',
    }));

    res.status(200).json({ success: true, data: safeVisits });
  } catch (err) {
    next(err);
  }
};

export const getInventoryReport = async (req, res, next) => {
  try {
    const [medicines, batches] = await Promise.all([
      Medicine.find().sort({ name: 1 }),
      MedicineBatch.find().populate('medicineId', 'name genericName unit'),
    ]);

    const totalStockValuation = medicines.reduce((sum, m) => sum + m.currentStock * m.purchasePrice, 0);

    res.status(200).json({
      success: true,
      data: {
        medicines,
        batches,
        totalStockValuation: Math.round(totalStockValuation * 100) / 100,
        totalItemsCount: medicines.length,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getWasteReport = async (req, res, next) => {
  try {
    const { startDate, endDate, category } = req.query;
    const query = {};
    if (startDate || endDate) {
      query.generatedDate = {};
      if (startDate) query.generatedDate.$gte = new Date(startDate);
      if (endDate) query.generatedDate.$lte = new Date(endDate);
    }
    if (category && category !== 'all') query.category = category;

    const [records, byCategory, byDisposalMethod] = await Promise.all([
      WasteRecord.find(query).sort({ generatedDate: -1 }),
      WasteRecord.aggregate([
        { $match: query },
        { $group: { _id: '$category', totalKg: { $sum: '$quantity' }, count: { $sum: 1 } } },
      ]),
      WasteRecord.aggregate([
        { $match: { ...query, 'disposalDetails.method': { $exists: true, $ne: null } } },
        { $group: { _id: '$disposalDetails.method', count: { $sum: 1 }, totalKg: { $sum: '$quantity' } } },
      ]),
    ]);

    res.status(200).json({
      success: true,
      data: {
        records,
        byCategory,
        byDisposalMethod,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const exportReportCSV = async (req, res, next) => {
  try {
    const { reportType } = req.params;
    let csvContent = '';

    if (reportType === 'checkup-compliance') {
      const checkups = await HealthCheckup.find().sort({ scheduledDate: -1 });
      const headers = ['Checkup Number', 'Employee ID', 'Employee Name', 'Department', 'Type', 'Scheduled Date', 'Status', 'Outcome'];
      const rows = checkups.map((c) => [
        c.checkupNumber,
        c.employeeCode,
        `"${c.employeeName}"`,
        `"${c.department}"`,
        c.checkupType,
        c.scheduledDate ? c.scheduledDate.toISOString().split('T')[0] : '',
        c.status,
        `"${c.outcomeSummary}"`,
      ]);
      csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    } else if (reportType === 'inventory-stock') {
      const medicines = await Medicine.find().sort({ name: 1 });
      const headers = ['Code', 'Medicine Name', 'Generic Name', 'Category', 'Unit', 'Price', 'Current Stock', 'Min Threshold', 'Status', 'Location'];
      const rows = medicines.map((m) => [
        m.medicineCode,
        `"${m.name}"`,
        `"${m.genericName}"`,
        m.category,
        m.unit,
        m.purchasePrice,
        m.currentStock,
        m.minThreshold,
        m.status,
        `"${m.storageLocation}"`,
      ]);
      csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    } else if (reportType === 'medical-waste') {
      const waste = await WasteRecord.find().sort({ generatedDate: -1 });
      const headers = ['Tracking Number', 'Category', 'Quantity', 'Unit', 'Department', 'Generated Date', 'Status', 'Disposal Method'];
      const rows = waste.map((w) => [
        w.wasteTrackingNumber,
        w.category,
        w.quantity,
        w.unit,
        `"${w.sourceDepartment}"`,
        w.generatedDate ? w.generatedDate.toISOString().split('T')[0] : '',
        w.currentStatus,
        w.disposalDetails?.method || 'N/A',
      ]);
      csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    } else {
      return res.status(400).json({ success: false, message: 'Invalid report type for export.' });
    }

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'EXPORT_REPORT_CSV',
      resourceType: 'Report',
      details: { reportType },
      ipAddress: req.ip,
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="healthsphere-${reportType}.csv"`);
    res.status(200).send(csvContent);
  } catch (err) {
    next(err);
  }
};
