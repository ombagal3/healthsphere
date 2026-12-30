import mongoose from 'mongoose';

const accessLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    userName: String,
    role: String,
    accessedAt: { type: Date, default: Date.now },
    action: { type: String, default: 'VIEW' },
  },
  { _id: false }
);

const healthRecordSchema = new mongoose.Schema(
  {
    recordNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
      index: true,
    },
    employeeCode: {
      type: String,
      required: true,
      index: true,
    },
    recordType: {
      type: String,
      enum: [
        'pre_employment',
        'annual_checkup',
        'periodic',
        'audiometry',
        'spirometry',
        'ergonomic',
        'special_consultation',
        'executive',
      ],
      required: true,
      index: true,
    },
    examinationDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    clinicianId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    clinicianName: {
      type: String,
      required: true,
    },
    vitals: {
      bloodPressure: String, // e.g. 120/80
      pulseRate: Number,     // bpm
      temperature: Number,   // Fahrenheit or Celsius
      weight: Number,        // kg
      height: Number,        // cm
      bmi: Number,
      bloodSugarFasting: Number,
      spO2: Number,
      visionLeft: String,
      visionRight: String,
      hearingAssessment: String,
      spirometryFVC: String,
    },
    // CONFIDENTIAL: accessible only by Doctor & Nurse
    clinicalObservations: {
      type: String,
      default: '',
    },
    relevantMedicalHistory: {
      type: String,
      default: '',
    },
    treatmentAndMedications: {
      type: String,
      default: '',
    },
    followUpRecommendations: {
      type: String,
      default: '',
    },
    // NON-CLINICAL outcome (can be viewed in aggregate or by authorized compliance)
    fitnessStatus: {
      type: String,
      enum: ['fit', 'fit_with_restrictions', 'temporarily_unfit', 'permanently_unfit', 'pending_investigation'],
      default: 'fit',
      index: true,
    },
    permittedWorkRestrictions: {
      type: String,
      default: '',
    },
    nextRecommendedCheckupDate: Date,
    attachments: [
      {
        fileName: String,
        fileUrl: String,
        mimeType: String,
        fileSize: Number,
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
    accessHistory: [accessLogSchema],
  },
  { timestamps: true }
);

export const HealthRecord = mongoose.model('HealthRecord', healthRecordSchema);
