import { Medicine, MedicineBatch, InventoryTransaction } from '../models/Medicine.js';
import { Organization } from '../models/Organization.js';
import { Employee } from '../models/Employee.js';
import { logAudit } from '../middleware/audit.js';

export const getMedicines = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      category,
      status,
      search = '',
      sortBy = 'name',
      order = 'asc',
    } = req.query;

    const query = {};

    if (category && category !== 'all') query.category = category;
    if (status && status !== 'all') query.status = status;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { genericName: { $regex: search, $options: 'i' } },
        { medicineCode: { $regex: search, $options: 'i' } },
        { manufacturer: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;
    const sortOrder = order === 'asc' ? 1 : -1;

    const [medicines, total] = await Promise.all([
      Medicine.find(query)
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(limitNum),
      Medicine.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: medicines,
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

export const getMedicineById = async (req, res, next) => {
  try {
    const medicine = await Medicine.findById(req.params.id);
    if (!medicine) {
      return res.status(404).json({ success: false, message: 'Medicine not found.' });
    }

    const [batches, transactions] = await Promise.all([
      MedicineBatch.find({ medicineId: medicine._id }).sort({ expiryDate: 1 }),
      InventoryTransaction.find({ medicineId: medicine._id }).sort({ createdAt: -1 }).limit(20),
    ]);

    res.status(200).json({
      success: true,
      medicine,
      batches,
      transactions,
    });
  } catch (err) {
    next(err);
  }
};

export const createMedicine = async (req, res, next) => {
  try {
    const {
      medicineCode,
      name,
      genericName,
      category,
      manufacturer,
      supplier,
      unit,
      purchasePrice,
      storageLocation,
      minThreshold,
    } = req.body;

    const existing = await Medicine.findOne({ medicineCode: medicineCode.toUpperCase() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Medicine code already exists.' });
    }

    const medicine = await Medicine.create({
      medicineCode: medicineCode.toUpperCase(),
      name,
      genericName,
      category,
      manufacturer,
      supplier,
      unit: unit || 'tablets',
      purchasePrice: purchasePrice || 0,
      storageLocation: storageLocation || 'Main Pharmacy Cabinet',
      minThreshold: minThreshold || 20,
      currentStock: 0,
      status: 'out_of_stock',
    });

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'CREATE_MEDICINE',
      resourceType: 'Medicine',
      resourceId: medicine._id,
      details: { code: medicine.medicineCode, name: medicine.name },
      ipAddress: req.ip,
    });

    res.status(201).json({
      success: true,
      message: 'Medicine added successfully.',
      data: medicine,
    });
  } catch (err) {
    next(err);
  }
};

export const updateMedicine = async (req, res, next) => {
  try {
    const medicine = await Medicine.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    if (!medicine) {
      return res.status(404).json({ success: false, message: 'Medicine not found.' });
    }

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'UPDATE_MEDICINE',
      resourceType: 'Medicine',
      resourceId: medicine._id,
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: 'Medicine updated successfully.',
      data: medicine,
    });
  } catch (err) {
    next(err);
  }
};

export const addBatch = async (req, res, next) => {
  try {
    const {
      medicineId,
      batchNumber,
      manufacturingDate,
      expiryDate,
      quantityReceived,
      unitCost,
      supplierName,
    } = req.body;

    const medicine = await Medicine.findById(medicineId);
    if (!medicine) {
      return res.status(404).json({ success: false, message: 'Medicine not found.' });
    }

    const qty = parseInt(quantityReceived, 10);
    if (isNaN(qty) || qty <= 0) {
      return res.status(400).json({ success: false, message: 'Quantity received must be a positive integer.' });
    }

    const batch = await MedicineBatch.create({
      batchNumber: batchNumber.toUpperCase(),
      medicineId: medicine._id,
      manufacturingDate,
      expiryDate,
      quantityReceived: qty,
      availableQuantity: qty,
      unitCost: unitCost || medicine.purchasePrice,
      supplierName: supplierName || medicine.supplier,
      status: 'active',
    });

    // Update medicine stock
    medicine.currentStock += qty;
    if (medicine.currentStock > medicine.minThreshold) {
      medicine.status = 'in_stock';
    } else {
      medicine.status = 'low_stock';
    }
    await medicine.save();

    // Log transaction
    const transCount = await InventoryTransaction.countDocuments();
    const transaction = await InventoryTransaction.create({
      transactionNumber: `TX-${new Date().getFullYear()}-${String(transCount + 1).padStart(5, '0')}`,
      medicineId: medicine._id,
      medicineName: medicine.name,
      batchNumber: batch.batchNumber,
      transactionType: 'receipt',
      quantity: qty,
      remainingStock: medicine.currentStock,
      reason: `Stock Receipt: New Batch ${batch.batchNumber}`,
      performedBy: req.user._id,
      performedByName: req.user.name,
      referenceNumber: `PO-${Date.now().toString().slice(-6)}`,
    });

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'STOCK_RECEIPT',
      resourceType: 'Medicine',
      resourceId: medicine._id,
      details: { batchNumber: batch.batchNumber, quantity: qty, newStock: medicine.currentStock },
      ipAddress: req.ip,
    });

    res.status(201).json({
      success: true,
      message: `Batch ${batch.batchNumber} added with ${qty} ${medicine.unit}.`,
      batch,
      transaction,
      medicine,
    });
  } catch (err) {
    next(err);
  }
};

export const transactStock = async (req, res, next) => {
  try {
    const {
      medicineId,
      batchNumber,
      transactionType,
      quantity,
      reason,
      recipientEmployeeId,
      referenceNumber,
    } = req.body;

    const medicine = await Medicine.findById(medicineId);
    if (!medicine) {
      return res.status(404).json({ success: false, message: 'Medicine not found.' });
    }

    const qty = parseInt(quantity, 10);
    if (isNaN(qty) || qty <= 0) {
      return res.status(400).json({ success: false, message: 'Quantity must be a positive integer.' });
    }

    let recipientName = '';
    if (recipientEmployeeId) {
      const emp = await Employee.findById(recipientEmployeeId);
      if (emp) recipientName = `${emp.firstName} ${emp.lastName}`;
    }

    if (transactionType === 'issue' || transactionType === 'disposal') {
      if (medicine.currentStock < qty) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock! Requested: ${qty}, Available: ${medicine.currentStock}`,
        });
      }

      // Check batch if specified
      if (batchNumber) {
        const batch = await MedicineBatch.findOne({ medicineId: medicine._id, batchNumber });
        if (batch) {
          if (batch.status === 'expired' && transactionType === 'issue') {
            return res.status(400).json({
              success: false,
              message: 'Forbidden: Cannot issue expired medicines to patients/employees.',
            });
          }
          if (batch.availableQuantity < qty) {
            return res.status(400).json({
              success: false,
              message: `Insufficient stock in batch ${batchNumber}. Available: ${batch.availableQuantity}`,
            });
          }
          batch.availableQuantity -= qty;
          if (batch.availableQuantity === 0) batch.status = 'depleted';
          await batch.save();
        }
      }

      medicine.currentStock -= qty;
    } else if (transactionType === 'return' || transactionType === 'receipt') {
      medicine.currentStock += qty;
      if (batchNumber) {
        const batch = await MedicineBatch.findOne({ medicineId: medicine._id, batchNumber });
        if (batch) {
          batch.availableQuantity += qty;
          if (batch.status === 'depleted') batch.status = 'active';
          await batch.save();
        }
      }
    } else if (transactionType === 'adjustment') {
      // Reason is strictly required
      if (!reason) {
        return res.status(400).json({ success: false, message: 'Reason is required for inventory adjustment.' });
      }
      // Quantity can be delta or new absolute handled via reason
      medicine.currentStock = Math.max(0, medicine.currentStock + qty);
    }

    // Update status
    if (medicine.currentStock === 0) medicine.status = 'out_of_stock';
    else if (medicine.currentStock <= medicine.minThreshold) medicine.status = 'low_stock';
    else medicine.status = 'in_stock';
    await medicine.save();

    const transCount = await InventoryTransaction.countDocuments();
    const transaction = await InventoryTransaction.create({
      transactionNumber: `TX-${new Date().getFullYear()}-${String(transCount + 1).padStart(5, '0')}`,
      medicineId: medicine._id,
      medicineName: medicine.name,
      batchNumber: batchNumber || 'GENERAL',
      transactionType,
      quantity: qty,
      remainingStock: medicine.currentStock,
      reason: reason || `${transactionType.toUpperCase()} of ${qty} items`,
      recipientEmployeeId: recipientEmployeeId || null,
      recipientName,
      performedBy: req.user._id,
      performedByName: req.user.name,
      referenceNumber: referenceNumber || 'MANUAL-ENTRY',
    });

    await logAudit({
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: `INVENTORY_${transactionType.toUpperCase()}`,
      resourceType: 'Medicine',
      resourceId: medicine._id,
      details: { type: transactionType, quantity: qty, newStock: medicine.currentStock, reason },
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: `Stock ${transactionType} processed. Current balance: ${medicine.currentStock} ${medicine.unit}.`,
      transaction,
      medicine,
    });
  } catch (err) {
    next(err);
  }
};

export const getInventoryTransactions = async (req, res, next) => {
  try {
    const { page = 1, limit = 15, transactionType } = req.query;
    const query = {};
    if (transactionType && transactionType !== 'all') query.transactionType = transactionType;

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const [transactions, total] = await Promise.all([
      InventoryTransaction.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      InventoryTransaction.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: transactions,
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

export const getInventoryAlerts = async (req, res, next) => {
  try {
    const org = await Organization.findOne();
    const nearExpiryDays = org?.settings?.medicineThresholds?.nearExpiryDays || 60;
    const now = new Date();
    const expiryThresholdDate = new Date(Date.now() + nearExpiryDays * 24 * 60 * 60 * 1000);

    const [lowStock, outOfStock, expiringBatches, expiredBatches] = await Promise.all([
      Medicine.find({ status: 'low_stock' }),
      Medicine.find({ status: 'out_of_stock' }),
      MedicineBatch.find({
        availableQuantity: { $gt: 0 },
        expiryDate: { $gt: now, $lte: expiryThresholdDate },
      }).populate('medicineId', 'name genericName unit medicineCode storageLocation'),
      MedicineBatch.find({
        availableQuantity: { $gt: 0 },
        expiryDate: { $lte: now },
      }).populate('medicineId', 'name genericName unit medicineCode storageLocation'),
    ]);

    res.status(200).json({
      success: true,
      summary: {
        lowStockCount: lowStock.length,
        outOfStockCount: outOfStock.length,
        expiringCount: expiringBatches.length,
        expiredCount: expiredBatches.length,
      },
      lowStock,
      outOfStock,
      expiringBatches,
      expiredBatches,
    });
  } catch (err) {
    next(err);
  }
};
