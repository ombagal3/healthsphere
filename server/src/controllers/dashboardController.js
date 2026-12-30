import { Employee } from '../models/Employee.js';
import { HealthRecord } from '../models/HealthRecord.js';
import { MedicalVisit } from '../models/MedicalVisit.js';
import { HealthCheckup } from '../models/HealthCheckup.js';
import { Medicine, MedicineBatch } from '../models/Medicine.js';
import { Equipment } from '../models/Equipment.js';
import { WasteRecord } from '../models/WasteRecord.js';
import { Document } from '../models/Document.js';
import { AuditLog } from '../models/AuditLog.js';
import { Notification } from '../models/Notification.js';
import { sanitizeClinicalRecord } from '../middleware/rbac.js';
import { ROLES } from '../config/roles.js';

export const getDashboardStats = async (req, res, next) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    // Expiry threshold: 60 days
    const nearExpiryDate = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);

    // Parallel DB queries
    const [
      totalEmployees,
      activeEmployees,
      totalHealthRecords,
      checkupsDue,
      overdueCheckups,
      visitsThisMonth,
      lowStockMeds,
      expiringBatches,
      totalEquipment,
      pendingWasteTasks,
      upcomingCheckups,
      recentDocs,
      rawRecentVisits,
      recentActivity,
      wasteByCategory,
      wasteByStatus,
      checkupStatusCounts,
    ] = await Promise.all([
      Employee.countDocuments({ isArchived: false }),
      Employee.countDocuments({ employmentStatus: 'active', isArchived: false }),
      HealthRecord.countDocuments({ isArchived: false }),
      HealthCheckup.countDocuments({ status: { $in: ['scheduled', 'confirmed'] }, scheduledDate: { $gte: now } }),
      HealthCheckup.countDocuments({ status: { $in: ['scheduled', 'confirmed'] }, scheduledDate: { $lt: now } }),
      MedicalVisit.countDocuments({ visitDate: { $gte: startOfMonth, $lte: endOfMonth } }),
      Medicine.countDocuments({ status: { $in: ['low_stock', 'out_of_stock'] } }),
      MedicineBatch.countDocuments({ availableQuantity: { $gt: 0 }, expiryDate: { $gt: now, $lte: nearExpiryDate } }),
      Equipment.countDocuments(),
      WasteRecord.countDocuments({ currentStatus: { $in: ['generated', 'segregated', 'stored', 'ready_for_collection'] } }),

      // Widgets
      HealthCheckup.find({ status: { $in: ['scheduled', 'confirmed'] } })
        .sort({ scheduledDate: 1 })
        .limit(5)
        .select('checkupNumber employeeName department checkupType scheduledDate timeSlot healthCenter status'),

      Document.find({ isDeleted: false })
        .sort({ updatedAt: -1 })
        .limit(5)
        .select('title category currentVersion updatedAt originalName size mimeType'),

      MedicalVisit.find()
        .sort({ visitDate: -1 })
        .limit(5)
        .select('visitNumber employeeName employeeCode visitType visitDate symptoms clinicianName followUpStatus diagnosis clinicalNotes'),

      AuditLog.find()
        .sort({ createdAt: -1 })
        .limit(6)
        .select('userName userRole action resourceType createdAt status details'),

      // Charts data
      WasteRecord.aggregate([
        { $group: { _id: '$category', totalQuantity: { $sum: '$quantity' }, count: { $sum: 1 } } },
      ]),

      WasteRecord.aggregate([
        { $group: { _id: '$currentStatus', count: { $sum: 1 } } },
      ]),

      HealthCheckup.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    // Role-based redaction: only doctors & nurses see clinical observations in visits
    const isClinicalUser = [ROLES.DOCTOR, ROLES.NURSE, ROLES.SUPER_ADMIN].includes(req.user.role);
    const recentVisits = isClinicalUser
      ? rawRecentVisits
      : rawRecentVisits.map((v) => sanitizeClinicalRecord(v, req.user.role));

    // Dynamic Monthly Visit Trend (last 6 months from database)
    const monthlyVisitsAgg = await MedicalVisit.aggregate([
      {
        $group: {
          _id: {
            year: { $year: '$visitDate' },
            month: { $month: '$visitDate' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 6 },
    ]);

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyVisitsChart = monthlyVisitsAgg.map((item) => ({
      month: `${monthNames[item._id.month - 1]} ${item._id.year}`,
      visits: item.count,
    }));

    // If less than 3 months of data, generate month slots dynamically from visits
    if (monthlyVisitsChart.length === 0) {
      monthlyVisitsChart.push({ month: monthNames[now.getMonth()], visits: visitsThisMonth });
    }

    // Medicine stock breakdown for charts
    const medicineStockChart = await Medicine.find()
      .sort({ currentStock: 1 })
      .limit(6)
      .select('name currentStock minThreshold unit');

    res.status(200).json({
      success: true,
      kpis: {
        totalEmployees,
        activeEmployees,
        totalHealthRecords,
        checkupsDue,
        overdueCheckups,
        visitsThisMonth,
        lowStockMedicines: lowStockMeds,
        medicinesNearExpiry: expiringBatches,
        totalEquipment,
        pendingWasteDisposals: pendingWasteTasks,
      },
      charts: {
        monthlyVisits: monthlyVisitsChart,
        checkupStatusBreakdown: checkupStatusCounts.map((c) => ({ status: c._id, count: c.count })),
        wasteByCategory: wasteByCategory.map((w) => ({ category: w._id, quantity: w.totalQuantity, count: w.count })),
        wasteByStatus: wasteByStatus.map((w) => ({ status: w._id, count: w.count })),
        medicineStockLevels: medicineStockChart.map((m) => ({
          name: m.name,
          currentStock: m.currentStock,
          minThreshold: m.minThreshold,
        })),
      },
      widgets: {
        upcomingCheckups,
        recentDocuments: recentDocs,
        recentVisits,
        recentActivity,
      },
    });
  } catch (err) {
    next(err);
  }
};
