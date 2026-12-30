import mongoose from 'mongoose';

// Medicine Batch Schema
const medicineBatchSchema = new mongoose.Schema(
  {
    batchNumber: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    medicineId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Medicine',
      required: true,
      index: true,
    },
    manufacturingDate: Date,
    expiryDate: {
      type: Date,
      required: true,
      index: true,
    },
    quantityReceived: {
      type: Number,
      required: true,
      min: 0,
    },
    availableQuantity: {
      type: Number,
      required: true,
      min: 0,
    },
    unitCost: {
      type: Number,
      default: 0,
    },
    supplierName: String,
    status: {
      type: String,
      enum: ['active', 'near_expiry', 'expired', 'depleted'],
      default: 'active',
      index: true,
    },
  },
  { timestamps: true }
);

export const MedicineBatch = mongoose.model('MedicineBatch', medicineBatchSchema);

// Inventory Transaction Schema
const inventoryTransactionSchema = new mongoose.Schema(
  {
    transactionNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    medicineId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Medicine',
      required: true,
      index: true,
    },
    medicineName: String,
    batchNumber: {
      type: String,
      required: true,
    },
    transactionType: {
      type: String,
      enum: ['receipt', 'issue', 'return', 'adjustment', 'disposal'],
      required: true,
      index: true,
    },
    quantity: {
      type: Number,
      required: true,
    },
    remainingStock: {
      type: Number,
      required: true,
    },
    reason: {
      type: String,
      required: true,
    },
    recipientEmployeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
    },
    recipientName: String,
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    performedByName: String,
    referenceNumber: String,
  },
  { timestamps: true }
);

export const InventoryTransaction = mongoose.model('InventoryTransaction', inventoryTransactionSchema);

// Main Medicine Schema
const medicineSchema = new mongoose.Schema(
  {
    medicineCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    genericName: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: [
        'analgesic',
        'antibiotic',
        'antiseptic',
        'cardiovascular',
        'first_aid',
        'respiratory',
        'gastrointestinal',
        'dermatological',
        'other',
      ],
      required: true,
      index: true,
    },
    manufacturer: {
      type: String,
      required: true,
    },
    supplier: String,
    unit: {
      type: String,
      enum: ['tablets', 'bottles', 'strips', 'injections', 'tubes', 'boxes', 'ampoules'],
      default: 'tablets',
    },
    purchasePrice: {
      type: Number,
      default: 0,
    },
    storageLocation: {
      type: String,
      default: 'Cabinet A-1',
    },
    minThreshold: {
      type: Number,
      default: 20,
    },
    currentStock: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['in_stock', 'low_stock', 'out_of_stock', 'expired'],
      default: 'in_stock',
      index: true,
    },
  },
  { timestamps: true }
);

export const Medicine = mongoose.model('Medicine', medicineSchema);
