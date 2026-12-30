import cron from 'node-cron';
import { HealthCheckup } from '../models/HealthCheckup.js';
import { MedicalVisit } from '../models/MedicalVisit.js';
import { Medicine, MedicineBatch } from '../models/Medicine.js';
import { Equipment } from '../models/Equipment.js';
import { WasteRecord } from '../models/WasteRecord.js';
import { Notification } from '../models/Notification.js';
import { ROLES } from '../config/roles.js';

export const initScheduledJobs = () => {
  console.log('[Jobs] Initializing HealthSphere automated background monitor jobs...');

  // Run every morning at 08:00 AM (or every hour in development)
  cron.schedule('0 8 * * *', async () => {
    try {
      await runHealthCheckupReminders();
      await runMedicineExpiryChecks();
      await runEquipmentMaintenanceChecks();
      await runWastePendingChecks();
    } catch (err) {
      console.error('[Jobs] Error during scheduled job execution:', err.message);
    }
  });

  // Run initial lightweight check 5 seconds after server boot
  setTimeout(async () => {
    try {
      await runHealthCheckupReminders();
      await runMedicineExpiryChecks();
    } catch (err) {
      console.warn('[Jobs] Startup check notice:', err.message);
    }
  }, 5000);
};

export const runHealthCheckupReminders = async () => {
  const now = new Date();
  const threeDaysOut = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);

  // 1. Upcoming checkups
  const upcoming = await HealthCheckup.find({
    status: { $in: ['scheduled', 'confirmed'] },
    scheduledDate: { $gte: now, $lte: threeDaysOut },
    reminderSent: false,
  });

  for (const chk of upcoming) {
    await Notification.create({
      targetRole: ROLES.DOCTOR,
      title: 'Upcoming Health Checkup',
      message: `Checkup scheduled for ${chk.employeeName} (${chk.employeeCode}) on ${chk.scheduledDate.toLocaleDateString()} at ${chk.healthCenter}.`,
      category: 'checkup',
      priority: 'medium',
      link: '/checkups',
      metadata: { checkupId: chk._id },
    });
    chk.reminderSent = true;
    await chk.save();
  }

  // 2. Overdue checkups
  const overdue = await HealthCheckup.find({
    status: { $in: ['scheduled', 'confirmed'] },
    scheduledDate: { $lt: now },
  });

  if (overdue.length > 0) {
    const existingNotif = await Notification.findOne({
      title: 'Overdue Health Checkups Alert',
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    });

    if (!existingNotif) {
      await Notification.create({
        targetRole: ROLES.HR,
        title: 'Overdue Health Checkups Alert',
        message: `There are ${overdue.length} overdue employee occupational health checkups that require rescheduling.`,
        category: 'checkup',
        priority: 'high',
        link: '/checkups',
      });
    }
  }
};

export const runMedicineExpiryChecks = async () => {
  const now = new Date();
  const sixtyDays = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);

  const expiringBatches = await MedicineBatch.find({
    availableQuantity: { $gt: 0 },
    expiryDate: { $gt: now, $lte: sixtyDays },
  }).populate('medicineId', 'name unit');

  if (expiringBatches.length > 0) {
    const existing = await Notification.findOne({
      title: 'Medicines Near Expiry Alert',
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    });

    if (!existing) {
      await Notification.create({
        targetRole: ROLES.INVENTORY_MANAGER,
        title: 'Medicines Near Expiry Alert',
        message: `${expiringBatches.length} medicine batch(es) will expire within the next 60 days. Please review inventory batches.`,
        category: 'inventory',
        priority: 'high',
        link: '/medicines',
      });
    }
  }

  // Check low stock
  const lowStock = await Medicine.find({ status: { $in: ['low_stock', 'out_of_stock'] } });
  if (lowStock.length > 0) {
    const existing = await Notification.findOne({
      title: 'Low Stock Pharmacy Alert',
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    });

    if (!existing) {
      await Notification.create({
        targetRole: ROLES.INVENTORY_MANAGER,
        title: 'Low Stock Pharmacy Alert',
        message: `${lowStock.length} medicine item(s) are below safety threshold or completely out of stock.`,
        category: 'inventory',
        priority: 'urgent',
        link: '/medicines',
      });
    }
  }
};

export const runEquipmentMaintenanceChecks = async () => {
  const now = new Date();
  const thirtyDays = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  const dueEquipment = await Equipment.find({
    $or: [
      { nextMaintenanceDate: { $lte: thirtyDays } },
      { calibrationDueDate: { $lte: thirtyDays } },
    ],
  });

  if (dueEquipment.length > 0) {
    const existing = await Notification.findOne({
      title: 'Medical Equipment Maintenance Due',
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    });

    if (!existing) {
      await Notification.create({
        targetRole: ROLES.INVENTORY_MANAGER,
        title: 'Medical Equipment Maintenance Due',
        message: `${dueEquipment.length} medical device(s) have preventive maintenance or calibration due soon.`,
        category: 'equipment',
        priority: 'medium',
        link: '/equipment',
      });
    }
  }
};

export const runWastePendingChecks = async () => {
  const pending = await WasteRecord.countDocuments({
    currentStatus: { $in: ['generated', 'segregated', 'stored', 'ready_for_collection'] },
  });

  if (pending > 0) {
    const existing = await Notification.findOne({
      title: 'Biomedical Waste Pending Handover',
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    });

    if (!existing) {
      await Notification.create({
        targetRole: ROLES.WASTE_STAFF,
        title: 'Biomedical Waste Pending Handover',
        message: `${pending} biomedical waste container(s) are awaiting transfer to authorized disposal operators.`,
        category: 'waste',
        priority: 'medium',
        link: '/waste-management',
      });
    }
  }
};
