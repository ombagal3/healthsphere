import { WasteRecord, WASTE_LIFECYCLE_STEPS } from '../models/WasteRecord.js';
import { logAudit } from '../middleware/audit.js';

export const getWasteRecords = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      category,
      currentStatus,
      sourceDepartment,
      search = '',
    } = req.query;

    const query = {};

    if (category && category !== 'all') query.category = category;
    if (currentStatus && currentStatus !== 'all') query.currentStatus = currentStatus;
    if (sourceDepartment && sourceDepartment !== 'all') query.sourceDepartment = sourceDepartment;
    if (search) {
      query.$or = [
        { wasteTrackingNumber: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { sourceDepartment: { $regex: search, $options: 'i' } },
        { responsibleStaffName: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const [records, total] = await Promise.all([
      WasteRecord.find(query).sort({ generatedDate: -1 }).skip(skip).limit(limitNum),
      WasteRecord.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: records,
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

export const getWasteRecordById = async (req, res, next) => {
  try {
    const record = await WasteRecord.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ success: false, message: 'Waste record not found.' });
    }
    res.status(200).json({ success: true, data: record });
  } catch (err) {
    next(err);
  }
};

export const createWasteRecord = async (req, res, next) => {
  try {
    const {
      category,
      description,
      sourceDepartment,
      generatedDate,
      quantity,
      unit,
      segregationStatus,
      storageLocation,
    } = req.body;

    const count = await WasteRecord.countDocuments();
    const wasteTrackingNumber = `BMW-${new Date().getFullYear()}-${String(count + 1).padStart(5, '0')}`;

    const record = await WasteRecord.create({
      wasteTrackingNumber,
      category,
      description,
      sourceDepartment,
      generatedDate: generatedDate || new Date(),
      quantity,
      unit: unit || 'kg',
      segregationStatus: segregationStatus || 'properly_segregated',
      storageLocation: storageLocation || 'Hazardous Waste Storage Bay 1',
      responsibleStaffId: req.user._id,
      responsibleStaffName: req.user.name,
      currentStatus: 'generated',
      lifecycleHistory: [
        {
          status: 'generated',
          updatedBy: req.user._id,
          userName: req.user.name,
          notes: 'Biomedical waste generated and logged',
          timestamp: new Date(),
        },
      ],
    });

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'GENERATE_WASTE_RECORD',
      resourceType: 'WasteRecord',
      resourceId: record._id,
      details: { trackingNumber: wasteTrackingNumber, category, quantity },
      ipAddress: req.ip,
    });

    res.status(201).json({
      success: true,
      message: 'Waste record registered successfully.',
      data: record,
    });
  } catch (err) {
    next(err);
  }
};

export const transitionWasteStatus = async (req, res, next) => {
  try {
    const { targetStatus, notes, transferDetails, disposalDetails } = req.body;
    const record = await WasteRecord.findById(req.params.id);

    if (!record) {
      return res.status(404).json({ success: false, message: 'Waste record not found.' });
    }

    const currentIndex = WASTE_LIFECYCLE_STEPS.indexOf(record.currentStatus);
    const targetIndex = WASTE_LIFECYCLE_STEPS.indexOf(targetStatus);

    if (targetIndex === -1) {
      return res.status(400).json({ success: false, message: `Invalid status: ${targetStatus}` });
    }

    // Enforce sequential transition: only the next immediate step or current is permitted
    if (targetIndex !== currentIndex + 1) {
      return res.status(400).json({
        success: false,
        message: `Forbidden: Cannot skip lifecycle steps! Current: "${record.currentStatus}", Next required: "${WASTE_LIFECYCLE_STEPS[currentIndex + 1]}".`,
      });
    }

    // Step-specific validations
    if (targetStatus === 'transferred') {
      if (!transferDetails || !transferDetails.authorizedCollector || !transferDetails.manifestNumber) {
        return res.status(400).json({
          success: false,
          message: 'Authorized collector and manifest number are required for transferring waste.',
        });
      }
      record.transferDetails = {
        ...record.transferDetails,
        ...transferDetails,
        transferDate: new Date(),
      };
    }

    if (targetStatus === 'disposed') {
      if (!disposalDetails || !disposalDetails.method || !disposalDetails.facilityName) {
        return res.status(400).json({
          success: false,
          message: 'Disposal method and facility name are required for finalizing disposal.',
        });
      }
      record.disposalDetails = {
        ...record.disposalDetails,
        ...disposalDetails,
        disposalDate: new Date(),
      };
    }

    record.currentStatus = targetStatus;
    record.lifecycleHistory.push({
      status: targetStatus,
      updatedBy: req.user._id,
      userName: req.user.name,
      notes: notes || `Moved to ${targetStatus}`,
      timestamp: new Date(),
    });

    await record.save();

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'TRANSITION_WASTE_LIFECYCLE',
      resourceType: 'WasteRecord',
      resourceId: record._id,
      details: { trackingNumber: record.wasteTrackingNumber, toStatus: targetStatus },
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: `Waste lifecycle transitioned to "${targetStatus}".`,
      data: record,
    });
  } catch (err) {
    next(err);
  }
};

export const getWasteStats = async (req, res, next) => {
  try {
    const [byCategory, byStatus, totalKg] = await Promise.all([
      WasteRecord.aggregate([
        { $group: { _id: '$category', totalQuantity: { $sum: '$quantity' }, count: { $sum: 1 } } },
      ]),
      WasteRecord.aggregate([
        { $group: { _id: '$currentStatus', count: { $sum: 1 }, totalQuantity: { $sum: '$quantity' } } },
      ]),
      WasteRecord.aggregate([
        { $group: { _id: null, total: { $sum: '$quantity' } } },
      ]),
    ]);

    res.status(200).json({
      success: true,
      data: {
        byCategory,
        byStatus,
        totalQuantity: totalKg[0]?.total || 0,
      },
    });
  } catch (err) {
    next(err);
  }
};
