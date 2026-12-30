import { Equipment, EquipmentMaintenance, EquipmentAllocation } from '../models/Equipment.js';
import { Employee } from '../models/Employee.js';
import { logAudit } from '../middleware/audit.js';

export const getEquipmentList = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      category,
      status,
      assignedLocation,
      search = '',
    } = req.query;

    const query = {};

    if (category && category !== 'all') query.category = category;
    if (status && status !== 'all') query.status = status;
    if (assignedLocation && assignedLocation !== 'all') query.assignedLocation = assignedLocation;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { equipmentCode: { $regex: search, $options: 'i' } },
        { serialNumber: { $regex: search, $options: 'i' } },
        { manufacturer: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const [equipment, total] = await Promise.all([
      Equipment.find(query).sort({ nextMaintenanceDate: 1 }).skip(skip).limit(limitNum),
      Equipment.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: equipment,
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

export const getEquipmentById = async (req, res, next) => {
  try {
    const equipment = await Equipment.findById(req.params.id);
    if (!equipment) {
      return res.status(404).json({ success: false, message: 'Equipment not found.' });
    }

    const [maintenanceHistory, allocations] = await Promise.all([
      EquipmentMaintenance.find({ equipmentId: equipment._id }).sort({ performedDate: -1 }),
      EquipmentAllocation.find({ equipmentId: equipment._id }).sort({ allocatedDate: -1 }),
    ]);

    res.status(200).json({
      success: true,
      equipment,
      maintenanceHistory,
      allocations,
    });
  } catch (err) {
    next(err);
  }
};

export const createEquipment = async (req, res, next) => {
  try {
    const {
      equipmentCode,
      name,
      category,
      manufacturer,
      model,
      serialNumber,
      purchaseDate,
      purchaseCost,
      supplier,
      assignedLocation,
      maintenanceSchedule,
      lastMaintenanceDate,
      nextMaintenanceDate,
      calibrationDueDate,
      warrantyExpiryDate,
    } = req.body;

    const existing = await Equipment.findOne({
      $or: [{ equipmentCode: equipmentCode.toUpperCase() }, { serialNumber }],
    });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Equipment code or serial number already exists.' });
    }

    const equipment = await Equipment.create({
      equipmentCode: equipmentCode.toUpperCase(),
      name,
      category,
      manufacturer,
      model,
      serialNumber,
      purchaseDate,
      purchaseCost: purchaseCost || 0,
      supplier,
      assignedLocation: assignedLocation || 'Main Clinic',
      status: 'available',
      maintenanceSchedule: maintenanceSchedule || 'biannual',
      lastMaintenanceDate,
      nextMaintenanceDate,
      calibrationDueDate,
      warrantyExpiryDate,
    });

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'CREATE_EQUIPMENT',
      resourceType: 'Equipment',
      resourceId: equipment._id,
      details: { code: equipment.equipmentCode, name: equipment.name },
      ipAddress: req.ip,
    });

    res.status(201).json({
      success: true,
      message: 'Equipment added successfully.',
      data: equipment,
    });
  } catch (err) {
    next(err);
  }
};

export const updateEquipment = async (req, res, next) => {
  try {
    const equipment = await Equipment.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    if (!equipment) {
      return res.status(404).json({ success: false, message: 'Equipment not found.' });
    }

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'UPDATE_EQUIPMENT',
      resourceType: 'Equipment',
      resourceId: equipment._id,
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: 'Equipment updated successfully.',
      data: equipment,
    });
  } catch (err) {
    next(err);
  }
};

export const recordMaintenance = async (req, res, next) => {
  try {
    const {
      maintenanceType,
      performedDate,
      performedBy,
      serviceProvider,
      findings,
      partsReplaced,
      cost,
      nextDueDate,
      status,
    } = req.body;

    const equipment = await Equipment.findById(req.params.id);
    if (!equipment) {
      return res.status(404).json({ success: false, message: 'Equipment not found.' });
    }

    const count = await EquipmentMaintenance.countDocuments();
    const maintenanceNumber = `MNT-${new Date().getFullYear()}-${String(count + 1).padStart(5, '0')}`;

    const maintenance = await EquipmentMaintenance.create({
      maintenanceNumber,
      equipmentId: equipment._id,
      maintenanceType,
      performedDate: performedDate || new Date(),
      performedBy: performedBy || req.user.name,
      serviceProvider,
      findings,
      partsReplaced,
      cost: cost || 0,
      nextDueDate,
      status: status || 'completed',
    });

    // Update equipment maintenance dates
    equipment.lastMaintenanceDate = performedDate || new Date();
    if (nextDueDate) {
      equipment.nextMaintenanceDate = nextDueDate;
    }
    if (maintenanceType === 'calibration' && nextDueDate) {
      equipment.calibrationDueDate = nextDueDate;
    }
    if (status === 'completed' && equipment.status === 'under_maintenance') {
      equipment.status = 'available';
    }
    await equipment.save();

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'RECORD_EQUIPMENT_MAINTENANCE',
      resourceType: 'Equipment',
      resourceId: equipment._id,
      details: { maintenanceNumber, type: maintenanceType },
      ipAddress: req.ip,
    });

    res.status(201).json({
      success: true,
      message: 'Maintenance record saved.',
      maintenance,
      equipment,
    });
  } catch (err) {
    next(err);
  }
};

export const allocateEquipment = async (req, res, next) => {
  try {
    const { employeeId, department, purpose, returnDate } = req.body;
    const equipment = await Equipment.findById(req.params.id);

    if (!equipment) {
      return res.status(404).json({ success: false, message: 'Equipment not found.' });
    }

    let employeeName = '';
    if (employeeId) {
      const emp = await Employee.findById(employeeId);
      if (emp) employeeName = `${emp.firstName} ${emp.lastName}`;
    }

    const allocation = await EquipmentAllocation.create({
      equipmentId: equipment._id,
      employeeId: employeeId || null,
      employeeName,
      department: department || equipment.assignedLocation,
      purpose,
      returnDate,
      status: 'active',
    });

    equipment.status = 'in_use';
    await equipment.save();

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'ALLOCATE_EQUIPMENT',
      resourceType: 'Equipment',
      resourceId: equipment._id,
      details: { employeeName, department },
      ipAddress: req.ip,
    });

    res.status(201).json({
      success: true,
      message: 'Equipment allocated successfully.',
      allocation,
      equipment,
    });
  } catch (err) {
    next(err);
  }
};

export const returnEquipment = async (req, res, next) => {
  try {
    const { allocationId } = req.body;
    const equipment = await Equipment.findById(req.params.id);
    if (!equipment) {
      return res.status(404).json({ success: false, message: 'Equipment not found.' });
    }

    if (allocationId) {
      await EquipmentAllocation.findByIdAndUpdate(allocationId, { status: 'returned', returnDate: new Date() });
    } else {
      await EquipmentAllocation.updateMany(
        { equipmentId: equipment._id, status: 'active' },
        { status: 'returned', returnDate: new Date() }
      );
    }

    equipment.status = 'available';
    await equipment.save();

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'RETURN_EQUIPMENT',
      resourceType: 'Equipment',
      resourceId: equipment._id,
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: 'Equipment marked as returned and available.',
      equipment,
    });
  } catch (err) {
    next(err);
  }
};
