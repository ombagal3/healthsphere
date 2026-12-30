import { Employee } from '../models/Employee.js';
import { HealthRecord } from '../models/HealthRecord.js';
import { Document } from '../models/Document.js';
import { HealthCheckup } from '../models/HealthCheckup.js';
import { MedicalVisit } from '../models/MedicalVisit.js';
import { Medicine } from '../models/Medicine.js';
import { Equipment } from '../models/Equipment.js';
import { WasteRecord } from '../models/WasteRecord.js';
import { sanitizeClinicalRecord } from '../middleware/rbac.js';
import { ROLE_PERMISSIONS, PERMISSIONS } from '../config/roles.js';

export const globalSearch = async (req, res, next) => {
  try {
    const { q = '' } = req.query;
    const query = q.trim();

    if (!query || query.length < 2) {
      return res.status(200).json({
        success: true,
        results: {
          employees: [],
          healthRecords: [],
          documents: [],
          checkups: [],
          visits: [],
          medicines: [],
          equipment: [],
          waste: [],
        },
      });
    }

    const userPermissions = ROLE_PERMISSIONS[req.user.role] || [];
    const hasPerm = (perm) => req.user.role === 'super_admin' || userPermissions.includes(perm);

    const regex = new RegExp(query, 'i');
    const promises = [];

    // 1. Employees
    if (hasPerm(PERMISSIONS.EMPLOYEES_VIEW)) {
      promises.push(
        Employee.find({
          isArchived: false,
          $or: [{ firstName: regex }, { lastName: regex }, { employeeId: regex }, { department: regex }, { designation: regex }],
        })
          .limit(5)
          .select('firstName lastName employeeId department designation workLocation')
          .then((res) => ({ key: 'employees', data: res }))
      );
    } else {
      promises.push(Promise.resolve({ key: 'employees', data: [] }));
    }

    // 2. Health Records
    if (hasPerm(PERMISSIONS.HEALTH_RECORDS_VIEW)) {
      promises.push(
        HealthRecord.find({
          $or: [
            { recordNumber: regex },
            { employeeCode: regex },
            { clinicianName: regex },
            { recordType: regex },
            { fitnessStatus: regex },
          ],
        })
          .limit(5)
          .populate('employeeId', 'firstName lastName')
          .select('recordNumber employeeCode recordType examinationDate clinicianName fitnessStatus clinicalObservations diagnosis employeeId')
          .then((res) => ({
            key: 'healthRecords',
            data: res.map((r) => sanitizeClinicalRecord(r, req.user.role)),
          }))
      );
    } else {
      promises.push(Promise.resolve({ key: 'healthRecords', data: [] }));
    }

    // 2. Documents
    if (hasPerm(PERMISSIONS.DOCS_VIEW)) {
      promises.push(
        Document.find({
          isDeleted: false,
          $or: [{ title: regex }, { originalName: regex }, { category: regex }, { tags: regex }],
        })
          .limit(5)
          .select('title category currentVersion size mimeType updatedAt originalName')
          .then((res) => ({ key: 'documents', data: res }))
      );
    } else {
      promises.push(Promise.resolve({ key: 'documents', data: [] }));
    }

    // 3. Health Checkups
    if (hasPerm(PERMISSIONS.CHECKUPS_VIEW)) {
      promises.push(
        HealthCheckup.find({
          $or: [{ checkupNumber: regex }, { employeeName: regex }, { employeeCode: regex }, { checkupType: regex }],
        })
          .limit(5)
          .select('checkupNumber employeeName employeeCode scheduledDate status checkupType healthCenter')
          .then((res) => ({ key: 'checkups', data: res }))
      );
    } else {
      promises.push(Promise.resolve({ key: 'checkups', data: [] }));
    }

    // 4. Medical Visits
    if (hasPerm(PERMISSIONS.VISITS_VIEW)) {
      promises.push(
        MedicalVisit.find({
          $or: [{ visitNumber: regex }, { employeeName: regex }, { employeeCode: regex }, { visitType: regex }],
        })
          .limit(5)
          .select('visitNumber employeeName employeeCode visitDate visitType clinicianName diagnosis clinicalNotes')
          .then((res) => ({
            key: 'visits',
            data: res.map((v) => sanitizeClinicalRecord(v, req.user.role)),
          }))
      );
    } else {
      promises.push(Promise.resolve({ key: 'visits', data: [] }));
    }

    // 5. Medicines
    if (hasPerm(PERMISSIONS.INVENTORY_VIEW)) {
      promises.push(
        Medicine.find({
          $or: [{ name: regex }, { genericName: regex }, { medicineCode: regex }, { manufacturer: regex }],
        })
          .limit(5)
          .select('name genericName medicineCode currentStock minThreshold unit status category')
          .then((res) => ({ key: 'medicines', data: res }))
      );
    } else {
      promises.push(Promise.resolve({ key: 'medicines', data: [] }));
    }

    // 6. Equipment
    if (hasPerm(PERMISSIONS.EQUIPMENT_VIEW)) {
      promises.push(
        Equipment.find({
          $or: [{ name: regex }, { equipmentCode: regex }, { serialNumber: regex }, { manufacturer: regex }],
        })
          .limit(5)
          .select('name equipmentCode serialNumber assignedLocation status category')
          .then((res) => ({ key: 'equipment', data: res }))
      );
    } else {
      promises.push(Promise.resolve({ key: 'equipment', data: [] }));
    }

    // 7. Waste Records
    if (hasPerm(PERMISSIONS.WASTE_VIEW)) {
      promises.push(
        WasteRecord.find({
          $or: [{ wasteTrackingNumber: regex }, { category: regex }, { description: regex }, { sourceDepartment: regex }],
        })
          .limit(5)
          .select('wasteTrackingNumber category quantity unit sourceDepartment currentStatus generatedDate')
          .then((res) => ({ key: 'waste', data: res }))
      );
    } else {
      promises.push(Promise.resolve({ key: 'waste', data: [] }));
    }

    const settled = await Promise.all(promises);
    const results = {};
    for (const item of settled) {
      results[item.key] = item.data;
    }

    res.status(200).json({
      success: true,
      query,
      results,
    });
  } catch (err) {
    next(err);
  }
};
