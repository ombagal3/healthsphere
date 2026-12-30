import mongoose from 'mongoose';

// Equipment Maintenance Schema
const equipmentMaintenanceSchema = new mongoose.Schema(
  {
    maintenanceNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    equipmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Equipment',
      required: true,
      index: true,
    },
    maintenanceType: {
      type: String,
      enum: ['preventive', 'corrective', 'calibration', 'safety_inspection'],
      required: true,
      index: true,
    },
    performedDate: {
      type: Date,
      default: Date.now,
    },
    performedBy: String,
    serviceProvider: String,
    findings: {
      type: String,
      required: true,
    },
    partsReplaced: String,
    cost: {
      type: Number,
      default: 0,
    },
    nextDueDate: Date,
    reportFileUrl: String,
    status: {
      type: String,
      enum: ['scheduled', 'in_progress', 'completed', 'cancelled'],
      default: 'completed',
    },
  },
  { timestamps: true }
);

export const EquipmentMaintenance = mongoose.model('EquipmentMaintenance', equipmentMaintenanceSchema);

// Equipment Allocation Schema
const equipmentAllocationSchema = new mongoose.Schema(
  {
    equipmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Equipment',
      required: true,
      index: true,
    },
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
    },
    employeeName: String,
    department: String,
    allocatedDate: {
      type: Date,
      default: Date.now,
    },
    returnDate: Date,
    status: {
      type: String,
      enum: ['active', 'returned'],
      default: 'active',
    },
    purpose: String,
  },
  { timestamps: true }
);

export const EquipmentAllocation = mongoose.model('EquipmentAllocation', equipmentAllocationSchema);

// Main Equipment Schema
const equipmentSchema = new mongoose.Schema(
  {
    equipmentCode: {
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
    category: {
      type: String,
      enum: [
        'diagnostic',
        'emergency_rescue',
        'monitoring',
        'therapeutic',
        'sterilization',
        'laboratory',
        'general',
      ],
      required: true,
      index: true,
    },
    manufacturer: {
      type: String,
      required: true,
    },
    model: String,
    serialNumber: {
      type: String,
      required: true,
      unique: true,
    },
    purchaseDate: Date,
    purchaseCost: Number,
    supplier: String,
    assignedLocation: {
      type: String,
      default: 'Main Clinic',
    },
    status: {
      type: String,
      enum: ['available', 'in_use', 'under_maintenance', 'out_of_service', 'retired'],
      default: 'available',
      index: true,
    },
    maintenanceSchedule: {
      type: String,
      enum: ['monthly', 'quarterly', 'biannual', 'annual', 'as_needed'],
      default: 'biannual',
    },
    lastMaintenanceDate: Date,
    nextMaintenanceDate: {
      type: Date,
      index: true,
    },
    calibrationDueDate: {
      type: Date,
      index: true,
    },
    warrantyExpiryDate: Date,
    certificates: [
      {
        title: String,
        fileUrl: String,
        issuedDate: Date,
        expiryDate: Date,
      },
    ],
  },
  { timestamps: true }
);

export const Equipment = mongoose.model('Equipment', equipmentSchema);
