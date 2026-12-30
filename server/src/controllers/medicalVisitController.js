import { MedicalVisit } from '../models/MedicalVisit.js';
import { Employee } from '../models/Employee.js';
import { Medicine, MedicineBatch, InventoryTransaction } from '../models/Medicine.js';
import { logAudit } from '../middleware/audit.js';
import { sanitizeClinicalRecord } from '../middleware/rbac.js';
import { ROLES } from '../config/roles.js';

export const getMedicalVisits = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      employeeId,
      visitType,
      followUpStatus,
      startDate,
      endDate,
      search = '',
    } = req.query;

    const query = {};

    // If employee role, restrict to own visits
    if (req.user.role === ROLES.EMPLOYEE) {
      const emp = await Employee.findOne({ email: req.user.email });
      if (!emp) return res.status(200).json({ success: true, data: [], pagination: { total: 0 } });
      query.employeeId = emp._id;
    } else if (employeeId) {
      query.employeeId = employeeId;
    }

    if (visitType && visitType !== 'all') {
      query.visitType = visitType;
    }
    if (followUpStatus && followUpStatus !== 'all') {
      query.followUpStatus = followUpStatus;
    }
    if (startDate || endDate) {
      query.visitDate = {};
      if (startDate) query.visitDate.$gte = new Date(startDate);
      if (endDate) query.visitDate.$lte = new Date(endDate);
    }
    if (search) {
      query.$or = [
        { visitNumber: { $regex: search, $options: 'i' } },
        { employeeName: { $regex: search, $options: 'i' } },
        { employeeCode: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const [visits, total] = await Promise.all([
      MedicalVisit.find(query)
        .populate('employeeId', 'department workLocation designation')
        .sort({ visitDate: -1 })
        .skip(skip)
        .limit(limitNum),
      MedicalVisit.countDocuments(query),
    ]);

    const sanitized = visits.map((v) => sanitizeClinicalRecord(v, req.user.role));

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

export const getMedicalVisitById = async (req, res, next) => {
  try {
    const visit = await MedicalVisit.findById(req.params.id).populate(
      'employeeId',
      'firstName lastName employeeId department workLocation phone bloodGroup'
    );

    if (!visit) {
      return res.status(404).json({ success: false, message: 'Medical visit not found.' });
    }

    const sanitized = sanitizeClinicalRecord(visit, req.user.role);

    res.status(200).json({
      success: true,
      data: sanitized,
    });
  } catch (err) {
    next(err);
  }
};

export const createMedicalVisit = async (req, res, next) => {
  try {
    const {
      employeeId,
      visitDate,
      visitType,
      symptoms,
      vitals,
      diagnosis,
      clinicalNotes,
      treatmentGiven,
      prescribedMedicines = [],
      followUpRequired,
      nextVisitDate,
      occupationalInjuryReported,
      injuryDetails,
      attachments,
    } = req.body;

    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    const count = await MedicalVisit.countDocuments();
    const visitNumber = `MV-${new Date().getFullYear()}-${String(count + 1).padStart(5, '0')}`;

    const visit = await MedicalVisit.create({
      visitNumber,
      employeeId: employee._id,
      employeeCode: employee.employeeId,
      employeeName: `${employee.firstName} ${employee.lastName}`,
      clinicianId: req.user._id,
      clinicianName: req.user.name,
      visitDate: visitDate || new Date(),
      visitType: visitType || 'routine',
      symptoms,
      vitals,
      diagnosis,
      clinicalNotes,
      treatmentGiven,
      prescribedMedicines,
      followUpRequired: !!followUpRequired,
      nextVisitDate,
      followUpStatus: followUpRequired ? 'pending' : 'not_required',
      occupationalInjuryReported: !!occupationalInjuryReported,
      injuryDetails,
      attachments: attachments || [],
    });

    // If medicines were dispensed, auto-deduct stock and log inventory transactions!
    if (prescribedMedicines && prescribedMedicines.length > 0) {
      for (const medItem of prescribedMedicines) {
        if (medItem.medicineId && medItem.quantityDispensed > 0) {
          const med = await Medicine.findById(medItem.medicineId);
          if (med && med.currentStock >= medItem.quantityDispensed) {
            med.currentStock -= medItem.quantityDispensed;
            if (med.currentStock === 0) med.status = 'out_of_stock';
            else if (med.currentStock <= med.minThreshold) med.status = 'low_stock';
            await med.save();

            const transCount = await InventoryTransaction.countDocuments();
            await InventoryTransaction.create({
              transactionNumber: `TX-${new Date().getFullYear()}-${String(transCount + 1).padStart(5, '0')}`,
              medicineId: med._id,
              medicineName: med.name,
              batchNumber: 'VISIT-DISPENSE',
              transactionType: 'issue',
              quantity: medItem.quantityDispensed,
              remainingStock: med.currentStock,
              reason: `Dispensed in Medical Visit ${visitNumber}`,
              recipientEmployeeId: employee._id,
              recipientName: `${employee.firstName} ${employee.lastName}`,
              performedBy: req.user._id,
              performedByName: req.user.name,
              referenceNumber: visitNumber,
            });
          }
        }
      }
    }

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'CREATE_MEDICAL_VISIT',
      resourceType: 'MedicalVisit',
      resourceId: visit._id,
      details: { visitNumber, employeeCode: employee.employeeId },
      ipAddress: req.ip,
    });

    res.status(201).json({
      success: true,
      message: 'Medical visit recorded successfully.',
      data: visit,
    });
  } catch (err) {
    next(err);
  }
};

export const updateMedicalVisit = async (req, res, next) => {
  try {
    const visit = await MedicalVisit.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    if (!visit) {
      return res.status(404).json({ success: false, message: 'Medical visit not found.' });
    }

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'UPDATE_MEDICAL_VISIT',
      resourceType: 'MedicalVisit',
      resourceId: visit._id,
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: 'Medical visit updated successfully.',
      data: visit,
    });
  } catch (err) {
    next(err);
  }
};
