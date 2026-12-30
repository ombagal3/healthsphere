import mongoose from 'mongoose';

export const WASTE_LIFECYCLE_STEPS = [
  'generated',
  'segregated',
  'stored',
  'ready_for_collection',
  'transferred',
  'disposed',
  'closed',
];

const wasteLifecycleEventSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: WASTE_LIFECYCLE_STEPS,
      required: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    userName: String,
    notes: String,
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const wasteRecordSchema = new mongoose.Schema(
  {
    wasteTrackingNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    category: {
      type: String,
      enum: [
        'yellow_infectious', // Anatomical, soiled, chemical
        'red_plastic',       // Tubing, bottles, syringes (without needle)
        'white_sharps',      // Needles, scalpels, blades
        'blue_glassware',    // Glass ampoules, vials
        'cytotoxic_hazardous', // Chemotherapy, cytotoxic drugs
      ],
      required: true,
      index: true,
    },
    description: {
      type: String,
      required: true,
    },
    sourceDepartment: {
      type: String,
      required: true,
      index: true,
    },
    generatedDate: {
      type: Date,
      default: Date.now,
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0.01,
    },
    unit: {
      type: String,
      enum: ['kg', 'liters', 'pieces', 'bags'],
      default: 'kg',
    },
    segregationStatus: {
      type: String,
      enum: ['properly_segregated', 'unsegregated', 'requires_recheck'],
      default: 'properly_segregated',
    },
    storageLocation: {
      type: String,
      default: 'Hazardous Waste Storage Bay 1',
    },
    responsibleStaffId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    responsibleStaffName: String,
    currentStatus: {
      type: String,
      enum: WASTE_LIFECYCLE_STEPS,
      default: 'generated',
      index: true,
    },
    transferDetails: {
      authorizedCollector: String,
      collectorLicenseNumber: String,
      vehicleNumber: String,
      transferDate: Date,
      manifestNumber: String,
    },
    disposalDetails: {
      method: {
        type: String,
        enum: ['incineration', 'autoclaving', 'deep_burial', 'shredding_recycling', 'secure_landfill'],
      },
      disposalDate: Date,
      facilityName: String,
      certificateDocumentUrl: String,
    },
    supportingDocuments: [
      {
        title: String,
        fileUrl: String,
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    lifecycleHistory: [wasteLifecycleEventSchema],
  },
  { timestamps: true }
);

export const WasteRecord = mongoose.model('WasteRecord', wasteRecordSchema);
